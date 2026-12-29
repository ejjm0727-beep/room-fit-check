import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
test('화면 숫자: 33편, 7·8·10cm에서 10·19·32편', () => {
  const met = (t) => data.guides.filter((g) => g.cm <= t).length;
  assert.deepEqual([data.guides.length, met(7), met(8), met(10)], [33, 10, 19, 32]);
  assert.equal(new Set(data.guides.map((g) => g.week + g.ai)).size, 33);
});
test('제품은 모두 이름에 바닥이 있고 침대 표시는 이름과 맞는다', () => {
  for (const p of data.products) { assert.ok(p.name.includes('바닥')); assert.equal(p.bedToo, p.name.includes('침대')); assert.ok(p.seen.length); }
});
test('지어진 HTML에 답변·출처·원문 링크·제목이 들어 있다', () => {
  const h = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
  for (const g of data.guides) assert.ok(h.includes(g.quote.slice(0, 12)), g.quote);
  assert.ok((h.match(/출처: GenRank\.com/g) ?? []).length >= 4);
  assert.ok((h.match(/자체 분석, GenRank 공식 결과 아님/g) ?? []).length >= 4);
  const rows = h.match(/<li><button[\s\S]*?<\/li>/g);
  assert.equal(rows.length, data.guides.length + data.products.length);
  for (const r of rows) assert.ok(r.includes(`${data.url}#model-answers`));
  assert.ok(!/noindex/i.test(h)); assert.match(h, /<h1>맨바닥에 깔아도 돼\?<\/h1>/);
});
