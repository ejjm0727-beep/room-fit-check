/* 느린 응답, 실패, 빈 결과, 새 자료를 화면에 알린다.
   loading → 2.5초가 넘으면 slow → 결과에 따라 ok / new / empty / error(다시 시도) */
const $ = (id) => document.getElementById(id);
/* 최신 자료 확인. 처음 HTML에 본문이 들어 있어, 늦거나 실패해도 화면은 그대로 쓸 수 있다.
   늦음·실패·빈 결과·새 자료는 화면 아래에 띄우고, 평소에는 첫 글 안에 한 줄로 둔다. */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let turn = 0;
function say(kind, text, button) {
  $('status').dataset.kind = kind;
  $('status-text').textContent = text;
  $('retry').hidden = !button; $('retry').textContent = button || ''; $('status-close').hidden = kind === 'ok' || kind === 'loading';
}
async function check(week, demo) {
  const mine = ++turn, ctl = new AbortController();
  say('loading', '최신 자료를 불러오고 있어요.');
  const slow = setTimeout(() => say('slow', `응답이 늦어지고 있어요. 그동안 ${week} 주 자료로 볼 수 있어요.`), 2500);
  const stop = setTimeout(() => ctl.abort(), 15000);
  try {
    if (demo === 'slow') await wait(6000);
    const res = demo === 'error' ? { ok: false, status: 503 } : await fetch('data/topper.json', { cache: 'no-cache', signal: ctl.signal });
    if (!res.ok) throw Object.assign(new Error(), { why: `HTTP ${res.status}` });
    const fresh = await res.json().catch(() => { throw Object.assign(new Error(), { why: '자료가 깨짐' }); });
    if (mine !== turn) return;
    clearTimeout(slow);
    if (demo === 'empty' || !fresh.guides?.length || !fresh.products?.length) say('empty', '이번에는 두께를 말한 답변이 없어요. GenRank.com 원문에서 직접 볼 수 있어요.', '다시 시도');
    else if (fresh.latestWeek > week) say('new', `${fresh.latestWeek} 주 자료가 올라왔어요.`, '새로 고치기');
    else say('ok', `${week} 주 자료까지 담겨 있어요.`);
  } catch (e) {
    if (mine !== turn) return;
    clearTimeout(slow);
    say('error', `최신 자료를 불러오지 못했어요(${e.why || (e.name === 'AbortError' ? '15초 넘게 응답 없음' : '연결 안 됨')}). 지금 화면은 ${week} 주 자료예요.`, '다시 시도');
  } finally { clearTimeout(slow); clearTimeout(stop); }
}
export function watchData(week, demo) {
  $('retry').addEventListener('click', () => ($('status').dataset.kind === 'new' ? location.reload() : check(week, demo)));
  $('status-close').addEventListener('click', () => { $('status').dataset.kind = 'ok'; $('status-close').hidden = true; });
  check(week, demo);
}
