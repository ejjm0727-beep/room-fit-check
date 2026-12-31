// data/topper.json이 어느 API 응답에서 나왔는지 남기는 기록. 키는 요청 머리글로만 보내므로 주소에 없다.
export const API = 'https://www.genrank.com/api/v2';
export const resultsPath = (slug, week) => `/questions/${slug}/results?language=ko&week=${week}`;
export const cachePath = (slug, week) => `data/cache/${week}/questions/${slug}.json`;
export const dataSource = (slug, week, fetchedAt) => ({ endpoint: API + resultsPath(slug, week), week, fetched_at: fetchedAt, raw_cache_path: cachePath(slug, week) });
