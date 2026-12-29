import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { addWeek } from '../scripts/auto.mjs';
import { thickness, products, floorGuides } from '../scripts/topper.mjs';
const data = JSON.parse(readFileSync(new URL('../data/topper.json', import.meta.url)));
test('두께는 읽고 가로·세로 크기는 두께로 읽지 않는다', () => {
  assert.deepEqual([thickness('두께 5~6cm').lo, thickness('두께 5~6cm').hi], [5, 6]);
  assert.equal(thickness('싱글 100cm X 200cm'), null);
  assert.equal(thickness('가로 20cm'), null);
});
test('이름에 바닥이 든 제품과 그 두께를 잇는다', () => {
  const [p] = products('- **예시 바닥 토퍼**: 약 10cm 두께예요.');
  assert.equal(p.floorNamed, true); assert.deepEqual(p.cm, [10, 10]);
});
test('바닥용 안내는 범위의 낮은 쪽을 읽고 침대용은 세지 않는다', () => {
  assert.equal(floorGuides('맨바닥용은 최소 8~10cm 이상이 좋아요.')[0].min, 8);
  assert.equal(floorGuides('침대 위에는 5cm 이상이 좋아요.').length, 0);
});
test('사람이 읽은 10주: 33편, 7·8·10cm에서 10·19·32편', () => {
  const read = data.guides.filter((g) => !g.auto), met = (t) => read.filter((g) => g.cm <= t).length;
  assert.deepEqual([read.length, met(7), met(8), met(10)], [33, 10, 19, 32]);
  assert.equal(new Set(data.guides.map((g) => g.week + g.ai)).size, data.guides.length);
});
test('제품은 모두 이름에 바닥이 있고 침대 표시는 이름과 맞는다', () => {
  for (const p of data.products) { assert.ok(p.name.includes('바닥')); assert.equal(p.bedToo, p.name.includes('침대')); assert.ok(p.seen.length); }
});
test('지어진 HTML에 답변·출처·원문 링크·제목이 들어 있다', () => {
  const h = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
  for (const g of data.guides) assert.ok(h.includes(g.quote.slice(0, 12)), g.quote);
  assert.ok((h.replace(/<[^>]+>/g, '').match(/출처: GenRank\.com/g) ?? []).length >= 4);
  assert.ok((h.match(/자체 분석, GenRank 공식 결과 아님/g) ?? []).length >= 4);
  const rows = h.match(/<li><button[\s\S]*?<\/li>/g);
  assert.equal(rows.length, data.guides.length + data.products.length);
  for (const r of rows) assert.ok(r.includes(`${data.url}#model-answers`));
  assert.ok(!/noindex/i.test(h)); assert.match(h, /<h1>맨바닥에 깔아도 돼\?<\/h1>/);
});

const page = (p) => readFileSync(new URL(`../dist/${p}`, import.meta.url), 'utf8');
test('제품·두께 페이지마다 제목·설명·공유 그림·본문이 있고 사이트맵에 들어 있다', () => {
  const paths = [...data.products.map((p) => `products/${p.slug}/`), ...[5, 6, 7, 8, 9, 10, 11, 12, 13].map((c) => `thickness/${c}cm/`)], titles = new Set();
  const map = existsSync(new URL('../dist/sitemap.xml', import.meta.url)) ? page('sitemap.xml') : null;
  for (const p of paths) {
    const h = page(p + 'index.html'); titles.add(h.match(/<title>(.+?)<\/title>/)[1]);
    assert.match(h, /<meta name="description" content=".{40,}">/); assert.match(h, /property="og:image" content="[^"]+\.png"/); assert.match(h, /<h1>/); assert.ok(h.includes(data.url));
    if (map) { assert.ok(map.includes(`/${p}</loc>`), p); assert.match(h, new RegExp(`rel="canonical" href="https?://[^"]+/${p}"`)); }
  }
  assert.equal(titles.size, paths.length); assert.equal(new Set(data.products.map((p) => p.slug)).size, data.products.length);
});
const answer = (model, response_text) => ({ model_id: model, response_text });
const fake = { week_start: '2099-01-04', responses: [
  answer('google/gemini-9', '맨바닥용은 최소 6~10cm 이상의 두께가 좋아요.\n- **예시 바닥 토퍼**: 약 9cm 두께예요.\n- **어떤 바닥 매트**: 약 15cm 두께예요.'),
  answer('serpapi/naver-ai-mode', `[1] [남의 바닥 토퍼 7cm 이상]\n- **${data.products[0].name}**: 접어서 보관해요.`),
] };
test('새 주를 더하면 자동 분류 표시가 붙고, 범위를 벗어난 두께와 출처 목록은 읽지 않는다', () => {
  const was = JSON.stringify(data), next = addWeek(data, fake);
  assert.equal(JSON.stringify(data), was); assert.equal(next.latestWeek, '2099-01-04'); assert.equal(next.totalAnswers, data.totalAnswers + 2);
  assert.deepEqual(next.guides[0], { week: '2099-01-04', ai: 'Gemini', cm: 6, quote: '맨바닥용은 최소 6~10cm 이상의 두께가 좋아요.', auto: true }); assert.equal(next.guides.length, data.guides.length + 1);
  const added = next.products.filter((p) => !data.products.some((x) => x.slug === p.slug));
  assert.deepEqual(added.map((p) => [p.name, p.min, p.max, p.auto]), [['예시 바닥 토퍼', 9, 9, true]]);
  assert.equal(next.products[0].seen[0].week, '2099-01-04'); assert.equal(addWeek(next, fake), next);
  assert.throws(() => addWeek(data, { week_start: '2099-01-11', responses: [] }), /답변이 없습니다/);
});
test('주간 갱신은 원본과 키를 저장소에 올리지 않는다', () => {
  const y = readFileSync(new URL('../.github/workflows/weekly.yml', import.meta.url), 'utf8'), ignore = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');
  assert.match(y, /cron: '17 1 \* \* 1'/); assert.match(y, /secrets\.GENRANK_API_KEY/); assert.match(ignore, /^data\/cache\/$/m); assert.doesNotMatch(y, /git add (-A|\.|data\/?\s)/);
});
