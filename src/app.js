import { slab } from './slab.js';
const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const demo = new URLSearchParams(location.search).get('demo');
let data = JSON.parse($('data').textContent);
if (demo === 'empty') data = { ...data, guides: [], products: [] };

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장이 막힌 브라우저 */ } },
};

/* 화면 1cm가 몇 px인지. 맞추기 전에는 기기 종류로 어림한다. */
const guess = () => {
  if (!matchMedia('(pointer:coarse)').matches) return 37.8;
  return Math.min(screen.width, screen.height) < 600 ? 60.4 : 52;
};
/* 휴대폰·태블릿·모니터의 실제 범위: 1mm에 2.0~7.0px */
const LOW = 20, HIGH = 70;
let fitted = Number(store.get('ppc')) || 0;
if (!(fitted >= LOW && fitted <= HIGH)) fitted = 0;
let ppc = fitted || guess();

const MIN = 5, MAX = 13;
const fromUrl = Number(new URLSearchParams(location.search).get('cm'));
let cm = fromUrl || Number(store.get('cm')) || 8;
cm = Math.min(MAX, Math.max(MIN, Math.round(cm * 2) / 2));

/* 소리와 진동: 손으로 두께를 바꿀 때만 */
let audio, muted = store.get('muted') === '1';
function tick() {
  if (navigator.vibrate) navigator.vibrate(8);
  if (muted) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.frequency.setValueAtTime(190 - cm * 7, t);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    o.connect(g).connect(audio.destination);
    o.start(t); o.stop(t + 0.08);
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
$('topper').addEventListener('pointerdown', (e) => foam.push(spot(e)));
$('topper').addEventListener('pointermove', (e) => foam.move(spot(e)));
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => foam.free());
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
$('fit-open').addEventListener('click', () => {
  before = ppc; turned = false; scrolled = scrollY;
  document.body.classList.add('fitting');
  Object.assign(document.body.style, { position: 'fixed', top: -scrolled + 'px', left: 0, right: 0, overflow: 'hidden' });
  $('fit').hidden = false;
  layFit(); $('fit-save').focus({ preventScroll: true });
});
const closeFit = () => {
  $('fit').hidden = true;
  document.body.classList.remove('fitting');
  Object.assign(document.body.style, { position: '', top: '', left: '', right: '', overflow: '' });
  scrollTo({ top: scrolled, behavior: 'instant' });
  draw(true); $('fit-open').focus({ preventScroll: true });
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
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('fit').hidden) cancelFit(); });

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-cm]');
  if (!b) return;
  setCm(Number(b.dataset.cm));
  $('room').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
});

$('copy').addEventListener('click', async () => {
  const text = `${memoText()}\n자체 분석, GenRank 공식 결과 아님 · 출처: GenRank.com\n${data.url}`;
  try { await navigator.clipboard.writeText(text); $('copied').textContent = '복사했어요. 상품 페이지의 두께와 견줘 보세요.'; }
  catch { $('copied').textContent = '복사가 막혀 있어요. 위 문장을 길게 눌러 복사해 주세요.'; }
});

/* 새 측정 주가 올라왔는지 확인. 실패해도 이미 받은 화면은 그대로 쓸 수 있다. */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function check() {
  const say = (t, retry) => { $('status').firstElementChild.textContent = t; $('retry').hidden = !retry; };
  const week = data.latestWeek;
  say('새 측정 주가 있는지 확인하고 있어요.');
  const slow = setTimeout(() => say(`확인이 늦어지고 있어요. 지금 화면은 ${week} 주 자료라 그대로 써도 돼요.`), 3000);
  try {
    if (demo === 'slow') await wait(6000);
    const res = demo === 'error' ? { ok: false, status: 503 } : await fetch('topper.json', { cache: 'no-cache', signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw Object.assign(new Error(), { status: res.status });
    const fresh = await res.json();
    clearTimeout(slow);
    if (demo === 'empty') say('이번 측정 주에는 두께를 말한 답변이 없어요. GenRank.com 원문은 아래 버튼으로 볼 수 있어요.');
    else if (fresh.latestWeek > week) say(`${fresh.latestWeek} 주 자료가 올라왔어요. 화면을 새로 고치면 바뀌어요.`);
    else say(`${week} 주 자료까지 담겨 있어요.`);
  } catch (e) {
    clearTimeout(slow);
    say(`새 측정 주를 확인하지 못했어요(${e.status ? 'HTTP ' + e.status : '연결 안 됨'}). 지금 화면은 ${week} 주 자료예요.`, true);
  }
}
$('retry').addEventListener('click', check);
if (demo === 'empty') document.querySelectorAll('.rows').forEach((u) => { u.innerHTML = '<li style="display:block">보여 줄 답변이 없어요.</li>'; });
if (['empty', 'slow', 'error'].includes(demo)) $('demo').hidden = false;
addEventListener('resize', () => ($('fit').hidden ? draw(true) : layFit()));
draw();
check();
