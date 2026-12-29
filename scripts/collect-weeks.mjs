// 방 치수 질문의 지난 주 답변을 받는다. 이미 받은 파일은 다시 부르지 않는다.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const KEY = process.env.GENRANK_API_KEY?.trim();
if (!KEY) { console.error('GENRANK_API_KEY가 비어 있습니다.'); process.exit(1); }
const SLUGS = ['home-mattresses-best-topper', 'home-storage-best-gap-storage', 'home-storage-best-shelving-hanger-2'];
const WEEKS = 11;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const newest = new Date('2026-12-27T00:00:00Z');
const weeks = Array.from({ length: WEEKS }, (_, i) => new Date(newest - i * 7 * 864e5).toISOString().slice(0, 10));
let calls = 0;
for (const week of weeks) for (const slug of SLUGS) {
  const file = new URL(`../data/cache/${week}/questions/${slug}.json`, import.meta.url);
  if (await readFile(file).then(() => true, () => false)) continue;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://www.genrank.com/api/v2/questions/${slug}/results?language=ko&week=${week}`, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(60_000) });
    calls++;
    const body = await res.json().catch(() => ({}));
    const got = body.week_start ?? body.responses?.[0]?.week_start;
    console.log(res.status, week, slug, body.code ?? '', '답변', body.responses?.length ?? 0, '주', got ?? '-', '남은 한도', res.headers.get('x-quota-remaining'));
    if (res.ok && body.responses?.length && body.responses.every((r) => r.week_start === week)) {
      await mkdir(new URL('./', file), { recursive: true });
      await writeFile(file, JSON.stringify(body, null, 1));
    }
    if ((res.status === 429 || res.status === 503) && attempt < 4) { await sleep((Number(res.headers.get('retry-after') || 5) + 1) * 1000); continue; }
    if (res.headers.get('x-ratelimit-remaining') === '0') await sleep(Math.min(Math.max(Number(res.headers.get('x-ratelimit-reset')) * 1000 - Date.now(), 0) + 500, 61_000));
    break;
  }
}
console.log('HTTP 요청', calls);
