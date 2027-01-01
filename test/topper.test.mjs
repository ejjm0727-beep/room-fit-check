import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { bodyHTML, leftOf, ownOf } from '../src/receipt.js';
import { passLine, score, tally } from '../src/votes.js';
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

test('첫 화면·제품·두께·AI 페이지는 모두 제목·설명·공유 그림·대표 주소가 서로 다르다', () => {
  const map = page('sitemap.xml'), paths = [...map.matchAll(/<loc>(https:\/\/[^<]+)<\/loc>/g)].map((m) => m[1]), root = paths[0], seen = {};
  assert.equal(paths.length, new Set(paths).size); assert.ok(paths.length >= 1 + data.products.length + 9);
  for (const url of paths) {
    const h = page(url.slice(root.length) + 'index.html'), pick = (re) => h.match(re)?.[1];
    const m = { title: pick(/<title>(.+?)<\/title>/), desc: pick(/<meta name="description" content="(.+?)">/), ogTitle: pick(/property="og:title" content="(.+?)"/), ogDesc: pick(/property="og:description" content="(.+?)"/), image: pick(/property="og:image" content="(https:.+?)"/), canonical: pick(/rel="canonical" href="(.+?)"/) };
    assert.equal(m.canonical, url); assert.ok(existsSync(new URL(`../dist/${m.image.slice(root.length)}`, import.meta.url)), m.image);
    for (const [k, v] of Object.entries(m)) { assert.ok(v, `${url} ${k}`); (seen[k] ??= new Set()).add(v); }
  }
  for (const [k, s] of Object.entries(seen)) assert.equal(s.size, paths.length, k);
});
test('자료 출처 기록은 최신 주의 API 응답을 가리키고 화면에도 나온다', () => {
  const s = data.data_source, h = page('index.html').replaceAll('&amp;', '&');
  assert.equal(s.week, data.latestWeek); assert.ok(s.endpoint.startsWith('https://www.genrank.com/api/v2/questions/' + data.slug) && s.endpoint.endsWith('week=' + s.week)); assert.ok(!Number.isNaN(Date.parse(s.fetched_at))); assert.equal(s.raw_cache_path, `data/cache/${s.week}/questions/${data.slug}.json`);
  for (const v of [s.endpoint, s.week, s.fetched_at, s.raw_cache_path]) assert.ok(h.includes(v), v);
});
test('투표는 자료의 가운데값으로 세고, 눌림 가정과 무관하며, 모든 페이지에 같은 값이 나온다', () => {
  const judges = Object.entries(Object.groupBy(data.guides, (g) => g.ai)).filter(([, l]) => l.length >= 3).map(([name, l]) => { const c = l.map((g) => g.cm).sort((a, b) => a - b); return { slug: name, name, n: c.length, cm: c[(c.length - 1) >> 1] }; });
  for (const p of data.products) assert.ok(page(`products/${p.slug}/index.html`).includes(`AI 투표 ${score(p.max, judges)} |`), p.slug);
  const line = passLine(judges); assert.equal(tally(line, judges).result, '통과'); assert.notEqual(tally(line - 0.1, judges).result, '통과');
  assert.deepEqual([tally(8, [{ cm: 7 }, { cm: 9 }]).result, tally(8, [{ cm: 7 }]).result, passLine([])], ['동점', '통과', undefined]);
  const c = { bar: line, cms: data.guides.map((g) => g.cm), latest: data.latestWeek, weeks: data.weeks.length, answersUrl: data.url, up: '', judges, passes: 4 }, p = { short: 'x', min: 7, max: 7, ai: 'a', week: data.latestWeek, quote: 'q', count: 1 };
  const strip = (w, pose) => bodyHTML(p, c, w, pose).split('<dl')[0]; assert.equal(strip('light', 'back'), strip('heavy', 'side'));
  assert.ok(leftOf(7, 'light', 'back') > leftOf(7, 'heavy', 'side')); for (const cm of [5, 8, 13]) assert.ok(leftOf(cm, 'heavy', 'side') > 0);
  assert.equal(ownOf('cm-9').max, 9); for (const bad of ['cm-99', 'cm-', 'x', null, 'cm-9"><b>']) assert.equal(ownOf(bad), undefined);
});
