import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { CONFIRM, EXPLORE, HOLDOUT } from './config.mjs';

// 사용법: node scripts/analyze.mjs [explore|holdout|confirm] [v1|v2] [측정 주]
const [set = 'explore', version = 'v1', weekArg] = process.argv.slice(2);
const rulesFile = version === 'v1' ? './rules.mjs' : './rules.v2.mjs';
const { RULES, clean, TOPICS, handedOff } = await import(rulesFile);
const keys = { explore: EXPLORE, holdout: HOLDOUT, confirm: CONFIRM }[set];

const cache = new URL('../data/cache/', import.meta.url);
const week = weekArg ?? (await readdir(cache)).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).sort().at(-1);
const dir = new URL(`${week}/`, cache);
const json = async (p) => JSON.parse(await readFile(new URL(p, dir), 'utf8'));
const sha = (s) => createHash('sha256').update(s).digest('hex');

const all = (await json('index.json')).categories;
const categories = Object.fromEntries(keys.map((k) => [k, all[k]]));
const slugs = [...new Set(Object.values(categories).flat())];
const answers = [];
const excluded = { empty: 0, failed: 0, blank: 0 };
const missing = [];
for (const slug of slugs) {
  let r;
  try {
    r = await json(`questions/${encodeURIComponent(slug)}.json`);
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    missing.push(slug);
    continue;
  }
  const name = Object.fromEntries(r.models.map((m) => [m.model_id, m.name]));
  for (const a of r.responses) {
    if (a.week_start !== week) continue;
    if (a.status !== 'ok') { excluded[a.status] = (excluded[a.status] ?? 0) + 1; continue; }
    if (!a.response_text?.trim()) { excluded.blank++; continue; }
    answers.push({ id: `${slug}|${a.model_id}`, slug, question: r.question.text, model: name[a.model_id] ?? a.model_id, text: clean(a.response_text) });
  }
}

const pct = (n, d) => (d ? `${((n / d) * 100).toFixed(1)}%` : '-');
const count = (rule, list) => {
  const n = list.filter((a) => rule.hit(a.text)).length;
  return { n, all: list.length, base: list.filter((a) => rule.base(a.text)).length };
};
const pick = (rule, list, k) =>
  list.sort((a, b) => sha(rule.id + a.id).localeCompare(sha(rule.id + b.id))).slice(0, k);
const quote = (rule, text) => {
  const at = rule.evidence ? text.search(rule.evidence) : 0;
  const s = Math.max(0, at - 60);
  return text.slice(s, s + 180).replace(/\s+/g, ' ').trim();
};

const rulesHash = sha(await readFile(new URL(rulesFile, import.meta.url), 'utf8'));
let md = `# STEP 0 집계 (${set}, 규칙 ${version})\n\n측정 주 시작일 ${week} · 질문 ${slugs.length}개 · 답변 ${answers.length}편 · 제외 ${JSON.stringify(excluded)} · 결과 없는 질문 ${missing.length}개\n\nrules_sha256: ${rulesHash}\n\n출처: GenRank.com. 자체 분석, GenRank 공식 결과 아님.\n`;
for (const rule of RULES) {
  const row = (label, list) => {
    const c = count(rule, list);
    return `| ${label} | ${c.n} | ${c.all} | ${pct(c.n, c.all)} | ${c.base} | ${pct(c.n, c.base)} |\n`;
  };
  md += `\n## ${rule.title}\n\n${rule.criterion}\n\n`;
  for (const [k, v] of Object.entries(rule.patterns)) md += `- ${k}: \`${v}\`\n`;
  md += `\n| 범위 | 해당 | 전체 답변 | 비율 | ${rule.baseTitle} | 비율 |\n|---|---|---|---|---|---|\n`;
  md += row('전체', answers);
  for (const [key, list] of Object.entries(categories)) md += row(key, answers.filter((a) => list.includes(a.slug)));
  for (const m of [...new Set(answers.map((a) => a.model))]) md += row(m, answers.filter((a) => a.model === m));
  const hits = pick(rule, answers.filter((a) => rule.hit(a.text)), 5);
  const non = pick(rule, answers.filter((a) => rule.base(a.text) && !rule.hit(a.text)), 5);
  md += `\n검증 샘플 (해시 순 추출, 해당 5편과 비해당 5편)\n\n`;
  for (const [label, list] of [['해당', hits], ['비해당', non]])
    for (const a of list)
      md += `- [${label}] ${a.model} · ${a.question} · https://www.genrank.com/ko-kr/q/${a.slug}\n  > ${quote(rule, a.text)}\n`;
}
if (TOPICS) {
  const asked = answers.map((a) => handedOff(a.text)).filter((x) => x.length);
  md += `\n## 무엇을 확인하라고 했나 (중복 가능)\n\n`;
  for (const k of Object.keys(TOPICS)) {
    const n = asked.filter((x) => x.includes(k)).length;
    md += `- ${k}: ${n}/${answers.length} (${pct(n, answers.length)})\n`;
  }
}
const out = new URL('../data/step0/', import.meta.url);
await mkdir(out, { recursive: true });
await writeFile(new URL(`${week}-${set}-${version}.md`, out), md);
console.log(md);
