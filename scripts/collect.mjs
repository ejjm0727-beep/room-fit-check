import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { CATEGORIES, CONFIRM, LANGUAGE, MAX_QUESTIONS } from './config.mjs';

const BASE = 'https://www.genrank.com/api/v2';
const KEY = process.env.GENRANK_API_KEY?.trim();
if (!KEY) {
  console.error('GENRANK_API_KEY가 비어 있습니다. .env에 키를 적은 뒤 다시 실행하세요.');
  process.exit(1);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0;

async function api(path, params = {}) {
  const url = new URL(BASE + path);
  url.search = new URLSearchParams({ language: LANGUAGE, ...params });
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${KEY}` },
      signal: AbortSignal.timeout(60_000),
    });
    calls++;
    const left = res.headers.get('x-quota-remaining');
    console.log(`${res.status} ${path} (오늘 남은 한도 ${left ?? '알 수 없음'})`);
    if (res.ok) {
      const stale = res.headers.get('x-genrank-stale');
      if (stale) console.warn(`  이전에 계산된 응답입니다: ${stale}`);
      if (res.headers.get('x-ratelimit-remaining') === '0') {
        const reset = Number(res.headers.get('x-ratelimit-reset')) * 1000;
        await sleep(Math.min(Math.max(reset - Date.now(), 0) + 500, 61_000));
      }
      return res.json();
    }
    const body = await res.json().catch(() => ({}));
    const wait = Number(res.headers.get('retry-after') || 5);
    const retryable = body.code === 'RATE_LIMITED' || res.status === 503;
    if (!retryable || attempt >= 4 || wait > 90)
      throw new Error(`HTTP ${res.status} ${body.code ?? ''}: ${body.error ?? path}`);
    await sleep((wait + 1) * 1000);
  }
}

const runs = await api('/runs');
const run = runs.runs
  .filter((r) => r.status === 'completed' && r.scope === 'national')
  .sort((a, b) => b.week_start.localeCompare(a.week_start))[0];
if (!run) throw new Error('완료된 측정 주가 없습니다.');
const week = run.week_start;
const dir = new URL(`../data/cache/${week}/`, import.meta.url);
await mkdir(new URL('questions/', dir), { recursive: true });
const save = (name, data) => writeFile(new URL(name, dir), JSON.stringify(data, null, 1));
await save('runs.json', runs);

async function cached(name, load) {
  try {
    return JSON.parse(await readFile(new URL(name, dir), 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  const data = await load();
  await save(name, data);
  return data;
}

await cached('models.json', () => api('/models'));
await cached('categories.json', () => api('/categories'));

const index = {};
for (const key of CATEGORIES) {
  if (!CONFIRM.includes(key)) await cached(`rankings-${key}.json`, () => api(`/categories/${key}/rankings`));
  const q = await cached(`questions-${key}.json`, async () => {
    const first = await api(`/categories/${key}/questions`, { limit: 200 });
    while (first.questions.length < first.total) {
      const next = await api(`/categories/${key}/questions`, { limit: 200, offset: first.questions.length });
      if (!next.questions.length) break;
      first.questions.push(...next.questions);
    }
    return first;
  });
  index[key] = q.questions.filter((x) => x.status === 'active').map((x) => x.slug);
  console.log(`${key}: 활성 질문 ${index[key].length}개`);
}
await save('index.json', { week, categories: index });

const slugs = [...new Set(Object.values(index).flat())];
if (slugs.length > MAX_QUESTIONS)
  throw new Error(`질문 ${slugs.length}개는 상한 ${MAX_QUESTIONS}개를 넘습니다. config.mjs를 확인하세요.`);

const fileOf = (slug) => `questions/${encodeURIComponent(slug)}.json`;
const todo = [];
for (const slug of slugs)
  await readFile(new URL(fileOf(slug), dir)).catch((e) => {
    if (e.code !== 'ENOENT') throw e;
    todo.push(slug);
  });
console.log(`질문 ${slugs.length}개 중 새로 읽을 질문 ${todo.length}개`);

for (let i = 0; i < todo.length; i += 50) {
  const data = await api('/questions/results', { slugs: todo.slice(i, i + 50).join(',') });
  for (const r of data.results) {
    if (r.week_start !== week) {
      console.warn(`  다른 주의 결과라 저장하지 않음: ${r.question.slug} (${r.week_start})`);
      continue;
    }
    await save(fileOf(r.question.slug), r);
  }
  if (data.missing?.length) console.warn('  결과 없음:', data.missing.join(', '));
}
console.log(`완료. 측정 주 ${week}, HTTP 요청 ${calls}회`);
