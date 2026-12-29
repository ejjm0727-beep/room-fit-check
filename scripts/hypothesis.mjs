// 가설: 질문에 값을 묻는 말이 있으면 답변에 금액이 적힌 비율이 더 높다.
// HOLDOUT을 읽다가 찾았으므로 CONFIRM에서만 확인한다. CONFIRM을 수집하기 전에 고정했다.
// 서로 다른 질문을 견주는 관찰이다. 같은 질문에서 낱말만 바꾼 실험이 아니다.
import { readFile } from 'node:fs/promises';
import * as config from './config.mjs';
import { RULES, clean } from './rules.v2.mjs';

const PRICE_WORD = /가성비|저렴|저가|(?<!비)싼|\d\s*만\s*원/;
const { AMOUNT } = RULES[0].patterns;
const [set = 'CONFIRM', week = '2026-12-27'] = process.argv.slice(2);
const dir = new URL(`../data/cache/${week}/`, import.meta.url);
const json = async (p) => JSON.parse(await readFile(new URL(p, dir), 'utf8'));
const { categories } = await json('index.json');
const rows = [];
for (const key of config[set])
  for (const slug of categories[key]) {
    let r;
    try {
      r = await json(`questions/${encodeURIComponent(slug)}.json`);
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
      console.log(`측정 결과가 없어 제외한 질문: ${slug}`);
      continue;
    }
    for (const a of r.responses)
      if (a.status === 'ok' && a.response_text?.trim())
        rows.push({ key, slug, q: r.question.text, model: a.model_id, asked: PRICE_WORD.test(r.question.text), priced: AMOUNT.test(clean(a.response_text)) });
  }
const rate = (l) => `${l.filter((x) => x.priced).length}/${l.length} (${((100 * l.filter((x) => x.priced).length) / l.length || 0).toFixed(1)}%)`;
const line = (name, l) => console.log(`${name} | 값을 물음 ${rate(l.filter((x) => x.asked))} | 묻지 않음 ${rate(l.filter((x) => !x.asked))}`);
line(`전체 ${set}`, rows);
const both = config[set].filter((k) => [true, false].every((v) => rows.some((x) => x.key === k && x.asked === v)));
line(`두 종류 질문이 모두 있는 카테고리 ${both.length}개`, rows.filter((x) => both.includes(x.key)));
let wins = 0;
for (const k of both) {
  const l = rows.filter((x) => x.key === k);
  const p = (v) => { const s = l.filter((x) => x.asked === v); return s.filter((x) => x.priced).length / s.length; };
  if (p(true) > p(false)) wins++;
  line(`  ${k}`, l);
}
console.log(`값을 물은 쪽이 더 높은 카테고리 ${wins}/${both.length}`);
for (const m of new Set(rows.map((x) => x.model))) line(`  ${m}`, rows.filter((x) => x.model === m));
for (const s of new Set(rows.filter((x) => x.asked).map((x) => x.slug))) {
  const l = rows.filter((x) => x.slug === s);
  console.log(`  [값을 물은 질문] ${l[0].q} ${rate(l)}`);
}
