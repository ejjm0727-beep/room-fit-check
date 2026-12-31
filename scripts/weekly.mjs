// 새로 끝난 측정 주가 있으면 토퍼 질문의 답변만 받아 data/topper.json에 더한다. 요청은 보통 2건이다.
// 받은 원본은 data/cache/에만 두고 저장소에는 올리지 않는다.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { addWeek } from './auto.mjs';
import { API, cachePath, dataSource, resultsPath } from './source.mjs';
const KEY = process.env.GENRANK_API_KEY?.trim();
if (!KEY) { console.error('GENRANK_API_KEY가 없습니다. GitHub 저장소의 Settings > Secrets and variables > Actions에 넣으세요.'); process.exit(1); }
const at = (p) => new URL(`../${p}`, import.meta.url);
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
async function api(path) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(API + path, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(60_000) }).catch((e) => ({ ok: false, status: 0, why: e.name }));
    console.log(res.status || res.why, path.split('?')[0]);
    if (res.ok) return res.json();
    if (![0, 429, 500, 502, 503, 504].includes(res.status) || attempt >= 4) throw new Error(`GenRank API HTTP ${res.status}`);
    await sleep(Math.min(Number(res.headers?.get('retry-after')) || attempt * 5, 90));
  }
}
let data = JSON.parse(await readFile(at('data/topper.json'), 'utf8'));
const { runs } = await api('/runs?language=ko');
const weeks = [...new Set(runs.filter((r) => r.status === 'completed' && r.scope === 'national' && r.week_start > data.latestWeek).map((r) => r.week_start))].sort().slice(-6);
if (!weeks.length) console.log(`새로 끝난 측정 주가 없습니다. 지금 자료는 ${data.latestWeek} 주까지입니다.`);
for (const week of weeks) {
  const body = await api(resultsPath(data.slug, week)), fetchedAt = new Date().toISOString();
  if (!body.responses?.length || body.week_start !== week) { console.warn(`${week} 주 답변이 비어 있어 건너뜁니다.`); continue; }
  const file = at(cachePath(data.slug, week));
  await mkdir(new URL('./', file), { recursive: true });
  await writeFile(file, JSON.stringify(body, null, 1));
  const was = data;
  data = { ...addWeek(was, body), data_source: dataSource(data.slug, week, fetchedAt) };
  console.log(`${week}: 답변 ${data.totalAnswers - was.totalAnswers}편, 안내 +${data.guides.length - was.guides.length}, 제품 +${data.products.length - was.products.length}`);
  await writeFile(at('data/topper.json'), JSON.stringify(data, null, 1) + '\n');
}
