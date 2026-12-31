/* 자료 상태를 상태마다 다른 화면으로 알린다. #status의 data-state와 data-for가 같은 칸만 보인다.
   loading → 1.5초가 넘으면 slow(계속·취소) → ok / new / empty(조건 초기화) / error(다시 시도)
   처음 HTML에 본문이 들어 있어, 늦거나 실패해도 화면은 그대로 쓸 수 있다. */
const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const SLOW = 1500, GIVE_UP = 15000;
let turn = 0, stop = () => {};
export function show(state, text) {
  $('status').dataset.state = state;
  document.querySelectorAll('#status [data-for]').forEach((e) => { e.hidden = !e.dataset.for.split(' ').includes(state); });
  const into = { ok: 'status-text', loading: 'status-text', slow: 'slow-text', error: 'error-text', new: 'new-text' }[state];
  if (into && text) $(into).textContent = text;
}
async function check(week, demo) {
  stop();
  const mine = ++turn, ctl = new AbortController();
  show('loading', '최신 자료를 불러오고 있어요.');
  const slow = setTimeout(() => show('slow', `최신 자료를 기다리는 중이에요. 그동안 ${week} 주 자료를 그대로 쓸 수 있어요.`), SLOW);
  const giveUp = setTimeout(() => ctl.abort(), GIVE_UP);
  stop = () => { turn++; clearTimeout(slow); clearTimeout(giveUp); ctl.abort(); };
  try {
    if (demo === 'slow') await wait(6000);
    if (mine !== turn) return;
    const res = demo === 'error' ? { ok: false, status: 503 } : await fetch('data/topper.json', { cache: 'no-cache', signal: ctl.signal });
    if (!res.ok) throw Object.assign(new Error(), { why: `서버가 HTTP ${res.status}로 답했어요` });
    const fresh = await res.json().catch((e) => { throw e.name === 'AbortError' ? e : Object.assign(new Error(), { why: '받은 자료가 깨져 있어요' }); });
    if (mine !== turn) return;
    clearTimeout(slow);
    if (demo === 'empty' || !fresh.guides?.length || !fresh.products?.length) show('empty');
    else if (fresh.latestWeek > week) show('new', `${fresh.latestWeek} 주 자료가 올라왔어요.`);
    else show('ok', `${week} 주 자료까지 담겨 있어요.`);
  } catch (e) {
    if (mine !== turn) return;
    clearTimeout(slow);
    show('error', `${e.why || (e.name === 'AbortError' ? '15초 넘게 답이 없어요' : '인터넷 연결이 안 돼요')}. 지금 화면은 ${week} 주 자료예요.`);
  } finally { clearTimeout(slow); clearTimeout(giveUp); }
}
export function watchData(week, demo, reset) {
  const rest = `${week} 주 자료까지 담겨 있어요.`;
  $('retry').addEventListener('click', () => check(week, demo));
  $('reload').addEventListener('click', () => location.reload());
  $('slow-wait').addEventListener('click', () => show('loading', '계속 기다리고 있어요. 다 되면 알려 드려요.'));
  $('slow-stop').addEventListener('click', () => { stop(); show('ok', `불러오기를 멈췄어요. ${rest}`); });
  $('empty-reset').addEventListener('click', () => { reset?.(); if (demo) location.href = location.pathname; else check(week); });
  document.querySelectorAll('#status .state-x').forEach((b) => b.addEventListener('click', () => show('ok', rest)));
  check(week, demo);
}
