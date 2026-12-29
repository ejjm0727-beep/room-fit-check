import { slab } from './slab.js';
import { LOW, HIGH, guess, onPick, paintPicks, picks, saved, shop, store, toFind } from './local.js';
const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const demo = new URLSearchParams(location.search).get('demo');
let data = JSON.parse($('data').textContent);
if (demo === 'empty') data = { ...data, guides: [], products: [] };

let fitted = saved(), ppc = fitted || guess();

const MIN = 5, MAX = 13;
const fromUrl = Number(new URLSearchParams(location.search).get('cm'));
let cm = fromUrl || Number(store.get('cm')) || 8;
cm = Math.min(MAX, Math.max(MIN, Math.round(cm * 2) / 2));

/* 소리와 진동: 손으로 두께를 바꿀 때만 */
let audio, muted = store.get('muted') === '1';
function tick(deep) {
  if (navigator.vibrate) navigator.vibrate(deep ? 25 : 8);
  if (muted) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.frequency.setValueAtTime(deep ? 120 : 190 - cm * 7, t);
    if (deep) o.frequency.exponentialRampToValueAtTime(48, t + 0.2);
    g.gain.setValueAtTime(deep ? 0.3 : 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (deep ? 0.24 : 0.07));
    o.connect(g).connect(audio.destination);
    o.start(t); o.stop(t + (deep ? 0.26 : 0.08));
  } catch { /* 소리를 못 내는 브라우저 */ }
}

/* 토퍼가 놓이는 마루선부터 화면 위까지의 높이 */
const space = () => $('room').clientHeight - parseFloat(getComputedStyle($('topper')).bottom);
const met = (t) => data.guides.filter((g) => g.cm <= t).length;
function memoText() {
  const n = data.guides.length;
  return n ? `맨바닥에 깔 토퍼, ${cm}cm로 봄. AI 안내 ${n}편 중 ${met(cm)}편의 바닥용 기준을 채움.` : `맨바닥에 깔 토퍼, ${cm}cm로 봄.`;
}
const foam = slab($('topper'));
function draw(quick) {
  root.style.setProperty('--ppc', ppc + 'px');
  root.style.setProperty('--cm', cm);
  $('cm').textContent = cm;
  $('range').value = cm;
  $('room').classList.toggle('two', cm >= 10);
  $('range').setAttribute('aria-valuetext', `${cm}cm`);
  const n = data.guides.length;
  $('said').innerHTML = n ? `AI 안내 ${n}편 중 <b>${met(cm)}편</b> 충족` : '이번에는 셀 수 있는 두께 안내가 없어요';
  const hidden = cm - space() / ppc;
  $('over').hidden = hidden <= 0.05;
  foam.size(cm * ppc, quick);
  $('topper').classList.toggle('behind', $('topper').offsetTop < $('wall').offsetHeight);
  $('range').style.setProperty('--p', ((cm - MIN) / (MAX - MIN)) * 100 + '%');
  $('over').textContent = `위로 ${hidden.toFixed(1)}cm 더`;
  $('scale').textContent = fitted ? '실물 크기' : '어림 크기';
  $('fit-open').textContent = fitted ? '카드로 다시 맞추기' : '카드로 실물 맞추기';
  $('memo').textContent = memoText();
  $('find-cm').textContent = cm;
  $('naver').href = shop.naver(`바닥 토퍼 ${cm}cm`);
  $('coupang').href = shop.coupang(`바닥 토퍼 ${cm}cm`);
  if (!$('feel').hidden) feelText();
  $('mute').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  $('mute').setAttribute('aria-pressed', String(!muted));
  document.querySelectorAll('[data-cm]').forEach((b) => b.classList.toggle('on', Number(b.dataset.cm) === cm));
}
function setCm(v, quiet) {
  v = Math.min(MAX, Math.max(MIN, Math.round(v * 2) / 2));
  if (v === cm) return;
  cm = v; store.set('cm', cm);
  if (!quiet) tick();
  draw();
}

function drag(el, move, when = () => true) {
  el.addEventListener('pointerdown', (e) => {
    if (!when(e)) return;
    el.setPointerCapture(e.pointerId);
    const go = move(e.clientY);
    const on = (ev) => go(ev.clientY);
    const off = () => { el.removeEventListener('pointermove', on); el.removeEventListener('pointerup', off); el.removeEventListener('pointercancel', off); };
    el.addEventListener('pointermove', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off);
  });
}
const pull = (y0) => { const c0 = Math.min(cm, space() / ppc); return (y) => setCm(c0 + (y0 - y) / ppc); };
drag($('edge'), pull);
/* 손가락으로 토퍼 아래쪽을 밀면 화면이 넘어가야 하므로, 끌기는 윗면에서만. 마우스는 어디서나. */
drag($('topper'), pull, (e) => e.pointerType === 'mouse' && e.target !== $('edge'));
const spot = (e) => e.clientX - $('topper').getBoundingClientRect().left;

/* 꾹 눌러 보기. 어느 두께든 똑같이 4.4cm 꺼진다고 가정한 참고용 그림이며, 압축률 실측값이 아니다. */
const DEEP = 4.4;
const FEEL = [[5.5, '맨바닥이 바로 느껴져요'], [7.5, '꾹 누르면 바닥이 가까워요'], [9.5, '바닥까지 여유가 있어요'], [11.5, '바닥이 멀게 느껴져요'], [99, '바닥이 아주 멀어요']];
let hold = 0, hide = 0, since = 0, y0 = 0;
function feelText() {
  const n = data.guides.length;
  $('feel-say').textContent = `${cm}cm면 ${FEEL.find(([t]) => cm <= t)[1]}`;
  $('feel-ai').textContent = n ? `AI 기준 ${n}편 중 ${met(cm)}편 통과` : '';
}
function sink(x) {
  hold = 0; since = Date.now(); clearTimeout(hide);
  foam.push(x, Math.min(DEEP * ppc, cm * ppc * 0.9));
  $('room').classList.add('pressed'); $('feel').hidden = false; feelText(); tick(true);
}
function rise() {
  clearTimeout(hold); hold = 0; foam.free();
  $('room').classList.remove('pressed');
  clearTimeout(hide); hide = setTimeout(() => { $('feel').hidden = true; }, 3500);
}
const stopFeel = () => { clearTimeout(hold); hold = 0; foam.free(); $('room').classList.remove('pressed'); $('feel').hidden = true; };
$('topper').addEventListener('pointerdown', (e) => { const x = spot(e); y0 = e.clientY; foam.push(x); clearTimeout(hold); hold = setTimeout(sink, 220, x); });
$('topper').addEventListener('pointermove', (e) => {
  foam.move(spot(e));
  if (e.buttons && Math.abs(e.clientY - y0) > 10 && (hold || $('room').classList.contains('pressed'))) stopFeel(); // 끌어서 두께를 바꾸는 중
});
/* 버튼은 가운데를 눌러 준다. 짧게 눌러도 1.4초는 보여 준다 */
let byButton = false, later = 0;
const pressMiddle = () => { clearTimeout(later); later = 0; byButton = true; sink($('topper').clientWidth * 0.5); };
const letGo = () => { byButton = false; later = setTimeout(() => { later = 0; rise(); }, Math.max(0, 1400 - (Date.now() - since))); };
$('press').addEventListener('pointerdown', pressMiddle);
$('press').addEventListener('contextmenu', (e) => e.preventDefault());
$('press').addEventListener('click', (e) => { if (e.detail === 0) { pressMiddle(); letGo(); } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => {
  if (byButton) return letGo();
  if ($('room').classList.contains('pressed') && !later) return rise();
  clearTimeout(hold); hold = 0; if (!$('room').classList.contains('pressed')) foam.free();
});
$('range').addEventListener('input', (e) => setCm(Number(e.target.value)));
$('mute').addEventListener('click', () => { muted = !muted; store.set('muted', muted ? '1' : '0'); draw(); if (!muted) tick(); });

/* 신용카드로 실물 크기 맞추기. ISO/IEC 7810 ID-1: 85.60 × 53.98mm */
const TALL = 8.56, FLAT = 5.398;
let before = 0, side = TALL, turned = false, scrolled = 0;
/* 아래 기준선에서 화면 위 끝까지, 선이 올라갈 수 있는 높이(px) */
const reach = () => $('fit').clientHeight - parseFloat(getComputedStyle($('card')).bottom) - (side === FLAT ? $('rail').offsetHeight + 18 : parseFloat(getComputedStyle($('rail')).paddingTop));
function drawFit() {
  const flat = side === FLAT;
  if ($('fit').classList.toggle('flat', flat) !== ($('fit-turn').parentNode === $('rail'))) {
    if (flat) $('rail').append($('fit-turn'), $('fit-how'));
    else document.querySelector('.fit-say').append($('fit-how'), $('fit-turn'));
  }
  const top = reach(), h = Math.min(side * ppc, top), r = $('fit-range'), sane = ppc >= LOW && ppc <= HIGH;
  $('card').style.height = h + 'px';
  $('card').style.width = (side === TALL ? FLAT : TALL) * ppc + 'px';
  r.min = Math.min(guess() * 0.7 * side, h); r.max = top; r.value = h;
  r.style.width = (flat ? $('track').clientWidth : $('track').clientHeight) + 'px';
  r.style.setProperty('--p', ((h - r.min) / (r.max - r.min)) * 100 + '%');
  $('fit-how').textContent = sane
    ? (side === TALL ? '카드를 세로로 세워 아래 선에 대세요' : '눕힌 카드를 아래 선에 대세요. 양옆은 넘쳐도 돼요')
    : ppc < LOW ? '선이 카드보다 너무 낮아요' : side === FLAT ? '선이 너무 높아요. 카드를 세웠다면 세로로 바꾸세요' : '선이 카드보다 너무 높아요';
  $('fit-how').classList.toggle('bad', !sane);
  $('fit-save').disabled = !sane;
  $('fit-turn').textContent = side === TALL ? '가로로 눕혀 맞추기 (54mm)' : '세로로 세워 맞추기';
}
/* 세운 카드가 기본. 화면이 카드보다 짧아 아예 불가능할 때만 눕힌 카드로 시작한다 */
function layFit() {
  if (!turned) { side = TALL; if (TALL * ppc + 4 > reach()) side = FLAT; }
  drawFit();
}
/* 화면을 덮는 창(카드 맞추기, 겹쳐 비교)을 열고 닫는다 */
function cover(box) {
  scrolled = scrollY; stopFeel();
  document.body.classList.add('fitting');
  Object.assign(document.body.style, { position: 'fixed', top: -scrolled + 'px', left: 0, right: 0, overflow: 'hidden' });
  box.hidden = false;
}
function uncover(box) {
  box.hidden = true;
  document.body.classList.remove('fitting');
  Object.assign(document.body.style, { position: '', top: '', left: '', right: '', overflow: '' });
  scrollTo({ top: scrolled, behavior: 'instant' });
}
$('fit-open').addEventListener('click', () => {
  before = ppc; turned = false; cover($('fit'));
  layFit(); $('fit-save').focus({ preventScroll: true });
});
const closeFit = () => {
  uncover($('fit'));
  draw(true); drawPicks(); $('fit-open').focus({ preventScroll: true });
};
const cancelFit = () => { ppc = before; closeFit(); };
const setLine = (h) => { turned = true; ppc = Math.min(reach(), Math.max(LOW * side, h)) / side; drawFit(); };
const line = () => Math.min(side * ppc, reach());
drag($('card-edge'), (y0) => { const h0 = line(); return (y) => setLine(h0 + y0 - y); });
$('fit-range').addEventListener('input', (e) => setLine(Number(e.target.value)));
$('fit-less').addEventListener('click', () => setLine(line() - 1));
$('fit-more').addEventListener('click', () => setLine(line() + 1));
$('fit-turn').addEventListener('click', () => { turned = true; side = side === TALL ? FLAT : TALL; ppc = before; drawFit(); $('fit-turn').focus({ preventScroll: true }); });
$('fit-save').addEventListener('click', () => { ppc = line() / side; fitted = ppc; store.set('ppc', ppc); closeFit(); });
$('fit-cancel').addEventListener('click', cancelFit);
/* iOS는 주소창 때문에 화면이 열린 뒤에야 높이가 정해진다. 바뀔 때마다 다시 놓는다 */
if (window.ResizeObserver) new ResizeObserver(() => { if (!$('fit').hidden) layFit(); }).observe($('fit'));
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!$('fit').hidden) cancelFit(); if (!$('compare').hidden) closeCompare(); });

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-cm]');
  if (!b) return;
  setCm(Number(b.dataset.cm));
  $('room').scrollIntoView({ behavior: smooth() });
});

const smooth = () => (matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth');
$('find').addEventListener('click', (e) => {
  e.preventDefault();
  $('thin').open = true;
  $('thin-title').scrollIntoView({ behavior: smooth() });
  $('thin').firstElementChild.focus({ preventScroll: true });
});

/* 내 토퍼 후보: 이 브라우저에만 저장한다 */
const span = (p) => (p.min && p.min !== p.cm ? `${p.min}~${p.cm}cm` : `${p.cm}cm`);
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
function drawPicks() {
  const list = picks.all(), box = $('picks');
  box.replaceChildren(...list.map((p) => {
    const memo = make('input', { type: 'text', value: p.memo || '', placeholder: '메모(가격, 접히는지 등)', maxLength: 80 });
    memo.setAttribute('aria-label', `${p.name} 메모`);
    memo.addEventListener('input', () => picks.memo(p.id, memo.value));
    const see = make('button', { type: 'button', className: 'num', textContent: span(p) });
    if (p.cm >= MIN && p.cm <= MAX) { see.dataset.cm = p.cm; see.setAttribute('aria-label', `${span(p)} 실물로 보기`); } else see.disabled = true;
    const drop = make('button', { type: 'button', textContent: '빼기' });
    drop.setAttribute('aria-label', `${p.name} 후보에서 빼기`);
    drop.addEventListener('click', () => { picks.remove(p.id); paintPicks(); drawPicks(); $('own-name').focus({ preventScroll: true }); });
    const go = (href, text) => make('a', { href, textContent: text, target: '_blank', rel: 'noopener' });
    return make('li', {}, see, make('div', {}, make('strong', { textContent: p.name }), memo,
      make('p', { className: 'acts' }, go(shop.naver(toFind(p.name)), '네이버쇼핑'), go(shop.coupang(toFind(p.name)), '쿠팡'), drop)));
  }));
  $('picks-none').hidden = list.length > 0;
  $('compare-open').disabled = list.length < 2;
  $('compare-open').textContent = list.length < 2 ? '2개 이상 담으면 겹쳐 볼 수 있어요' : `${list.length}개 실물 두께 겹쳐 비교`;
  $('fit-saved').textContent = fitted ? '카드로 맞춘 실물 크기가 이 브라우저에 저장돼 있어요.' : '아직 어림 크기예요. 첫 화면에서 카드로 맞추면 그 값도 저장돼요.';
}
$('own').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('own-name').value.trim();
  if (!name) return $('own-name').focus();
  picks.add({ id: 'my-' + Date.now(), name: name.slice(0, 40), cm: Number($('own-cm').value) });
  $('own-name').value = ''; drawPicks();
});

/* 겹쳐 비교: 두꺼운 것부터 뒤에 깔고, 바닥선을 맞춘다 */
const TONE = ['#ead9bd', '#dcc39b', '#cfae7f', '#c49a68', '#b78653', '#a87343'];
function drawCompare() {
  const by = new Map();
  for (const p of picks.all()) by.set(p.cm, [...(by.get(p.cm) || []), p]);
  const rows = [...by].sort((a, b) => b[0] - a[0]);
  const top = rows[0][0], low = rows.at(-1)[0];
  $('compare-say').textContent = rows.length < 2 ? `모두 ${top}cm예요` : `두께 차이 최대 ${+(top - low).toFixed(1)}cm`;
  $('compare-scale').textContent = fitted ? '실물 크기' : '어림 크기';
  const stack = $('stack'); stack.style.height = top * ppc + 'px';
  stack.replaceChildren(...rows.map(([c, ps], i) => {
    const li = make('li', {}, make('b', { textContent: `${c}cm` }), make('span', { textContent: ps.map((p) => p.name + (p.min && p.min !== p.cm ? `(${span(p)} 중 최대)` : '')).join(', ') }));
    li.style.height = c * ppc + 'px'; li.style.background = TONE[Math.min(i, TONE.length - 1)]; li.style.right = Math.min(i * 7, 42) + '%';
    li.style.setProperty('--band', Math.max(14, (c - (rows[i + 1]?.[0] ?? 0)) * ppc) + 'px');
    return li;
  }));
}
$('compare-open').addEventListener('click', () => { cover($('compare')); drawCompare(); $('compare-body').scrollTop = 1e6; $('compare-close').focus({ preventScroll: true }); });
const closeCompare = () => { uncover($('compare')); $('compare-open').focus({ preventScroll: true }); };
$('compare-close').addEventListener('click', closeCompare);

/* 다음 월요일 오전 11시(한국 시간) 일정 파일 */
$('remind').addEventListener('click', () => {
  const kst = new Date(Date.now() + 9 * 36e5), day = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + ((8 - kst.getUTCDay()) % 7 || 7), 2));
  const z = (d) => d.toISOString().replace(/[-:]|\.\d+/g, ''), here = location.origin + location.pathname;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//room-fit-check//KO', 'BEGIN:VEVENT', `UID:${z(day)}-topper@room-fit-check`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(day)}`, `DTEND:${z(new Date(+day + 9e5))}`,
    'SUMMARY:맨바닥 토퍼 AI 측정 갱신 확인', `URL:${here}`, `DESCRIPTION:${here}#change`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:토퍼 AI 측정 갱신', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  const a = make('a', { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' })), download: 'topper-monday.ics' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  $('reminded').textContent = `${day.getUTCMonth() + 1}월 ${day.getUTCDate()}일 월요일 오전 11시 일정 파일을 만들었어요. 열면 달력에 넣을 수 있어요.`;
});

$('copy').addEventListener('click', async () => {
  const text = `${memoText()}\n자체 분석, GenRank 공식 결과 아님 · 출처: GenRank.com\n${data.url}`;
  try { await navigator.clipboard.writeText(text); $('copied').textContent = '복사했어요. 상품 페이지의 두께와 견줘 보세요.'; }
  catch { $('copied').textContent = '복사가 막혀 있어요. 위 문장을 길게 눌러 복사해 주세요.'; }
});

/* 최신 자료 확인. 처음 HTML에 본문이 들어 있어, 늦거나 실패해도 화면은 그대로 쓸 수 있다.
   늦음·실패·빈 결과·새 자료는 화면 아래에 띄우고, 평소에는 첫 글 안에 한 줄로 둔다. */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let turn = 0;
function say(kind, text, button) {
  $('status').dataset.kind = kind;
  $('status-text').textContent = text;
  $('retry').hidden = !button; $('retry').textContent = button || ''; $('status-close').hidden = kind === 'ok' || kind === 'loading';
}
async function check() {
  const mine = ++turn, week = data.latestWeek, ctl = new AbortController();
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
$('retry').addEventListener('click', () => ($('status').dataset.kind === 'new' ? location.reload() : check()));
$('status-close').addEventListener('click', () => { $('status').dataset.kind = 'ok'; $('status-close').hidden = true; });
if (demo === 'empty') document.querySelectorAll('.rows').forEach((u) => { if (u.id !== 'picks') u.innerHTML = '<li style="display:block">보여 줄 답변이 없어요.</li>'; });
if (['empty', 'slow', 'error'].includes(demo)) $('demo').hidden = false;

/* 지난번에 본 주와 달라졌으면 알려 준다 */
const last = store.get('week');
if (last && last < data.latestWeek) { $('since').hidden = false; $('since').textContent = `지난번에는 ${last} 주 자료를 보셨어요. 그 뒤로 새 측정이 들어왔어요.`; }
store.set('week', data.latestWeek);

addEventListener('resize', () => { if (!$('fit').hidden) return layFit(); draw(true); if (!$('compare').hidden) drawCompare(); });
onPick(drawPicks);
draw(); paintPicks(); drawPicks();
check();
