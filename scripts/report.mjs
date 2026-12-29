// 후보 보고서(docs/step0-report.md)를 만든다. 숫자는 모두 캐시에서 다시 센다.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { CONFIRM, HOLDOUT } from './config.mjs';
import { RULES, clean } from './rules.v2.mjs';

const week = '2026-12-27';
const dir = new URL(`../data/cache/${week}/`, import.meta.url);
const json = async (p) => JSON.parse(await readFile(new URL(p, dir), 'utf8'));
const { categories } = await json('index.json');
const [cheap, handoff] = RULES;
const { AMOUNT } = cheap.patterns;
const PRICE_WORD = /가성비|저렴|저가|(?<!비)싼|\d\s*만\s*원/;

async function load(keys) {
  const out = [];
  for (const slug of new Set(keys.flatMap((k) => categories[k]))) {
    const r = await json(`questions/${encodeURIComponent(slug)}.json`).catch((e) => {
      if (e.code !== 'ENOENT') throw e;
    });
    for (const a of r?.responses ?? [])
      if (a.status === 'ok' && a.response_text?.trim())
        out.push({ id: slug + a.model_id, slug, q: r.question.text, model: r.models.find((m) => m.model_id === a.model_id).name, t: clean(a.response_text) });
  }
  return out;
}
const h = (x) => createHash('sha256').update('report' + x).digest('hex');
const pick = (l, n) => [...l].sort((a, b) => h(a.id).localeCompare(h(b.id))).slice(0, n);
const pct = (n, d) => `${n}/${d} (${((100 * n) / d).toFixed(1)}%)`;
const around = (t, re) => {
  const i = re ? t.search(re) : -1;
  return (i < 0 ? t.slice(0, 80) : t.slice(Math.max(0, i - 40), i + 45)).replace(/[\s|*#]+/g, ' ').trim();
};
const row = (label, a, re) =>
  `| ${label} | ${a.model} | [${a.q}](https://www.genrank.com/ko-kr/q/${encodeURIComponent(a.slug)}) | ${around(a.t, re)} |\n`;
const head = '\n| 판정 | AI | 질문(원문 링크) | 판정한 자리 |\n|---|---|---|---|\n';

const confirm = await load(CONFIRM);
const unseen = [...(await load(HOLDOUT)), ...confirm];
const asked = confirm.filter((a) => PRICE_WORD.test(a.q));
const plain = confirm.filter((a) => !PRICE_WORD.test(a.q));
const noNumber = asked.filter((a) => !/\d\s*만\s*원/.test(a.q));
const priced = (l) => l.filter((a) => AMOUNT.test(a.t));
const unpriced = (l) => l.filter((a) => !AMOUNT.test(a.t));

let md = `# STEP 0 발견 후보\n\n측정 주: 2026-53주(${week} 시작) · 출처: [GenRank.com](https://www.genrank.com/ko-kr) · 자체 분석, GenRank 공식 결과 아님 · 품질·판매 순위 아님\n`;
md += `\n## A. 질문에 값을 묻는 말이 있으면 답에 금액이 적힌다\n\n- 값을 물은 질문: ${pct(priced(asked).length, asked.length)}\n- 묻지 않은 질문: ${pct(priced(plain).length, plain.length)}\n- 질문에 금액이 이미 적힌 3개를 뺀 경우: ${pct(priced(noNumber).length, noNumber.length)}\n- 질문 판정: \`${PRICE_WORD}\`\n- 답변 판정: \`${AMOUNT}\`\n- 서로 다른 질문을 견준 관찰이다. 같은 질문에서 낱말만 바꾼 실험이 아니다.\n${head}`;
for (const a of pick(priced(asked), 3)) md += row('값 물음, 금액 있음', a, AMOUNT);
for (const a of pick(unpriced(asked), 2)) md += row('값 물음, 금액 없음', a);
for (const a of pick(priced(plain), 2)) md += row('묻지 않음, 금액 있음', a, AMOUNT);
for (const a of pick(unpriced(plain), 3)) md += row('묻지 않음, 금액 없음', a);
for (const [n, rule] of [['B', handoff], ['C', cheap]]) {
  const hit = unseen.filter((a) => rule.hit(a.t));
  const base = unseen.filter((a) => rule.base(a.t));
  md += `\n## ${n}. ${rule.title}\n\n- 전체 답변 가운데: ${pct(hit.length, unseen.length)}\n`;
  if (base.length !== unseen.length) md += `- ${rule.baseTitle} 가운데: ${pct(hit.length, base.length)}\n`;
  md += `- 기준: ${rule.criterion}\n`;
  for (const [k, v] of Object.entries(rule.patterns)) md += `- ${k}: \`${v}\`\n`;
  md += head;
  for (const a of pick(hit, 5)) md += row('해당', a, rule.evidence);
  for (const a of pick(base.filter((a) => !rule.hit(a.t)), 5)) md += row('비해당', a, n === 'C' ? AMOUNT : undefined);
}
await writeFile(new URL('../docs/step0-report.md', import.meta.url), md);
console.log(md);
