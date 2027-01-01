import { slab } from './slab.js';
import { mood, setupBear } from './bear.js';
import { grip, ruler } from './ruler.js';
import { setupReceipt } from './receipt-ui.js';
import { ownOf } from './receipt.js';
import { boardHTML, face, factOf, score, tally } from './votes.js';
import { watchData } from './status.js';
import { makeCard, setupGauge, shareCard } from './gauge.js';
import { LOW, HIGH, bed, guess, iphone, FULL, MOST, onPick, paintPicks, picks, recent, saved, shop, store, toFind } from './local.js';
const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const demo = new URLSearchParams(location.search).get('demo');
let data = JSON.parse($('data').textContent);
if (demo === 'empty') data = { ...data, guides: [], products: [], judges: [] };

let fitted = saved(), ppc = fitted || guess();

const MIN = 5, MAX = 13;
const fromUrl = Number(new URLSearchParams(location.search).get('cm'));
const clamp = (v) => Math.min(MAX, Math.max(MIN, Math.round(v * 2) / 2));
/* 첫 화면(line)은 폰을 이불 옆에 세워 바닥 기준선까지 모자란 높이를 보는 화면.
   ‘왜 9cm?’를 누르면 AI 투표(receipt), 두께 버튼을 누르면 줄자(ruler)가 된다 */
const session = { get() { try { return sessionStorage.getItem('mode'); } catch { return null; } }, set(v) { try { sessionStorage.setItem('mode', v); } catch { /* 저장이 막힌 브라우저 */ } } };
const find = (slug) => data.products.find((p) => p.slug === slug) ?? (data.judges.length ? ownOf(slug) : undefined);
const asked = new URLSearchParams(location.search).get('t');
let mode = fromUrl || session.get() === 'ruler' ? 'ruler' : asked || session.get() === 'receipt' ? 'receipt' : 'line';
let thing = 'bed'; // line에서 세워 보는 것: 내 이불(bed) 또는 고른 토퍼(top)
let product = find(new URLSearchParams(location.search).get('t')) ?? find(store.get('last')) ?? find(data.first);
const byHand = () => clamp(fromUrl || Number(store.get('cm')) || 8);
const SAMPLE = 3, THIN = 0.5;
let mine = bed.get() || SAMPLE; // 재기 전에는 3cm를 예로 보여 준다
const onBed = () => mode === 'line' && (thing === 'bed' || !product);
const cmNow = () => (onBed() ? Math.min(MAX, mine) : mode === 'ruler' || !product ? byHand() : clamp(product.max));
let cm = cmNow();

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

/* 투표 화면의 1cm. 실물 크기가 아니라, 가장 두꺼운 토퍼 위에도 곰돌이와 팻말이 들어가는 크기로 줄인다 */
let small = 20;
const unit = () => (mode === 'receipt' ? small : ppc);
const roomTop = () => $('room').getBoundingClientRect().top;
function layVotes() {
  const v = $('votes'), board = v.querySelector('.board'), H = $('room').clientHeight, floor = parseFloat(getComputedStyle($('topper')).bottom);
  const top = Math.max(...['.src', '.score', '.controls'].map((s) => $('wall').querySelector(s).getBoundingClientRect().bottom)) - roomTop() + (H > 760 ? 22 : 8);
  const bear = $('room').clientWidth >= 700 ? 128 : H > 760 ? 86 : 58;
  small = Math.min(30, Math.max(9, (H - floor - top - (board?.offsetHeight ?? 0) - bear) / MAX));
  v.style.top = top + 'px'; v.style.height = Math.max(0, H - floor - top - cm * small + 24) + 'px';
}
/* 토퍼가 놓이는 마루선부터 화면 위까지의 높이 */
const space = () => $('room').clientHeight - parseFloat(getComputedStyle($('topper')).bottom);
const met = (t) => data.guides.filter((g) => g.cm <= t).length;
/* 찾을 두께: 이불을 대 보는 중이면 기준선, 아니면 보고 있는 두께 */
const goal = () => (onBed() && data.bar ? data.bar : cm);
function memoText() {
  const n = data.guides.length, t = goal();
  return n ? `맨바닥에 깔 토퍼, ${t}cm로 봄. AI 바닥 기준 ${n}개 중 ${met(t)}개 통과.` : `맨바닥에 깔 토퍼, ${t}cm로 봄.`;
}
/* 바닥 기준선. 실물 cm 높이에 긋고, 글과 버튼이 선에 걸리면 그 덩어리부터 선 아래로 내린다 */
function drawLine() {
  const on = mode === 'line', has = data.judges.length > 0 && data.bar > 0, line = $('line'), parts = [$('head'), document.querySelector('.controls'), $('reach'), document.querySelector('.tag')];
  for (const e of parts) e.style.marginTop = ''; $('mode').style.top = ''; line.hidden = true;
  if (!on) return;
  const y = space() - data.bar * ppc, gap = +(data.bar - cm).toFixed(1), who = onBed() ? (bed.get() ? `내 이불 ${cm}cm` : `${cm}cm 이불이라면`) : `${product.short} ${product.max}cm`, out = has && y < 26;
  $('reach-who').textContent = who;
  $('reach-gap').textContent = !has ? '기준선이 아직 없어요' : gap > 0 ? `${gap}cm 모자라요` : gap ? `${-gap}cm 넘었어요` : '기준선에 딱!';
  $('reach').classList.toggle('done', has && gap <= 0); $('why9').hidden = !has;
  $('line-out').textContent = out ? (y < 0 ? `기준선은 화면 위로 ${(-y / ppc).toFixed(1)}cm` : '기준선은 화면 맨 위') : '푹신함은 빼고 높이만';
  if (has && !out) {
    line.hidden = false; line.style.top = y + 'px'; line.classList.toggle('done', gap <= 0);
    for (const e of parts) {
      const r = e.getBoundingClientRect(), a = r.top - roomTop(), b = a + r.height;
      if (a < y + 12 && b > y - 27) { e.style.marginTop = parseFloat(getComputedStyle(e).marginTop) + y + 12 - a + 'px'; if (e === parts[0]) $('mode').style.top = y + 6 + 'px'; break; }
    }
  }
  const g = $('bed-grip'), texts = document.querySelector('.src').getBoundingClientRect().bottom - roomTop() + 6, top = space() - cm * ppc;
  g.hidden = !onBed(); grip(g, top, { top: texts, bottom: space() + 6 });
  $('stand').hidden = !onBed() || bed.get() > 0 || cm * ppc < 110;
  const r = $('bed-range'); r.value = cm; r.setAttribute('aria-valuetext', `${cm}cm, ${$('reach-gap').textContent}`);
}
/* 이불 윗면에 맞추는 중: 1cm마다 톡, 기준선을 넘으면 세게 */
function setMine(v) {
  v = Math.round(Math.min(MAX, Math.max(THIN, v)) * 10) / 10; if (v === cm) return;
  const was = cm; mine = cm = v;
  if (was < data.bar !== v < data.bar) tick(true); else if (Math.floor(was) !== Math.floor(v)) tick();
  bed.set(v); draw(true);
}
const bear = setupBear($('bear'), $('room'), $('topper'), () => [$('said'), $('reach'), document.querySelector('.src'), document.querySelector('.controls'), ...(mode === 'receipt' ? [{ getBoundingClientRect: () => ({ bottom: roomTop() + $('votes').offsetTop + ($('votes').querySelector('.board')?.offsetHeight ?? 0) + 4 }) }] : [])]);
const foam = slab($('topper'), (px) => bear.sink(px));
const scaleName = () => (fitted ? '실물 크기' : iphone() ? '아이폰 규격 크기' : '어림 크기');
/* 내 이불의 높이를 토퍼 옆에 선으로 보여 준다 */
function drawNow() {
  const v = bed.get(); $('now').hidden = !v;
  if (v) { $('now').style.bottom = `calc(var(--floor) + ${v * unit()}px)`; $('now-say').textContent = `지금 ${v}cm`; }
}
const rest = () => (mode !== 'ruler' && !onBed() && data.judges.length ? face(cm, data.judges) : mood(cm));
function draw(quick) {
  root.style.setProperty('--ppc', ppc + 'px');
  root.style.setProperty('--cm', cm);
  drawLine();
  if (mode === 'receipt') { layVotes(); $('room').style.setProperty('--ppc', small + 'px'); } else $('room').style.removeProperty('--ppc');
  $('cm').textContent = cm;
  if (mode === 'ruler') $('range').value = cm;
  $('room').classList.toggle('two', cm >= 10);
  $('range').setAttribute('aria-valuetext', `${cm}cm`);
  const n = data.guides.length;
  $('said').innerHTML = n ? `AI 바닥 기준 ${n}개 중 <b>${met(cm)}개</b> 통과` : '이번에는 셀 수 있는 두께 안내가 없어요';
  const hidden = cm - space() / unit();
  $('over').hidden = hidden <= 0.05;
  foam.size(cm * unit(), quick);
  if (!$('room').classList.contains('pressed')) bear.pose(rest());
  bear.place(cm * unit());
  $('topper').classList.toggle('behind', $('topper').offsetTop < $('wall').offsetHeight);
  $('range').style.setProperty('--p', ((cm - MIN) / (MAX - MIN)) * 100 + '%');
  $('over').textContent = `위로 ${hidden.toFixed(1)}cm 더`;
  $('scale').textContent = $('scale-line').textContent = scaleName();
  drawNow();
  $('memo').textContent = memoText();
  $('find-cm').textContent = goal();
  $('naver').href = shop.naver(`바닥 토퍼 ${goal()}cm`);
  $('coupang').href = shop.coupang(`바닥 토퍼 ${goal()}cm`);
  if (!$('feel').hidden) feelText();
  $('mute').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  $('mute').setAttribute('aria-pressed', String(!muted));
  document.querySelectorAll('[data-cm]').forEach((b) => b.classList.toggle('on', Number(b.dataset.cm) === cm));
}
function setMode(next) {
  if (next === mode) return;
  mode = next; session.set(mode); if (mode === 'line') thing = 'bed'; cm = cmNow();
  closeWhy(); paintMode(); draw();
}
function paintMode() {
  const tools = mode === 'ruler', line = mode === 'line';
  $('room').classList.toggle('line', line); $('room').classList.toggle('bed', onBed());
  $('choose').value = onBed() ? 'bed' : product?.slug ?? 'bed';
  $('room').classList.toggle('tools', tools); $('room').classList.toggle('vote', !tools);
  $('mode').textContent = line ? 'AI 투표' : '이불 대 보기';
  $('press').textContent = tools ? '꾹 눌러 보기' : onBed() ? `${data.bar}cm 넘는 토퍼` : '영수증 받기';
}
let sheet;
/* AI 다섯의 팻말과 점수. 토퍼를 바꿀 때마다 하나씩 다시 든다 */
function drawVotes() {
  closeWhy();
  if (!data.judges.length || !product) { $('votes').replaceChildren(); $('tally').textContent = '투표할 답변이 없어요'; $('tally').className = 'none'; $('mark').hidden = true; $('find').hidden = true; return; }
  const t = tally(product.max, data.judges);
  $('votes').innerHTML = boardHTML(product.max, data.judges); $('tally').textContent = score(product.max, data.judges);
  $('mark').textContent = t.result; $('mark').className = `mark ${t.result === '통과' ? 'ok' : 'low'}`; $('fact').textContent = factOf(product, data.receipt);
}
function closeWhy() { $('why').hidden = true; $('votes').querySelectorAll('.v').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
$('votes').addEventListener('click', (e) => {
  const b = e.target.closest('.v'), was = b?.getAttribute('aria-expanded') === 'true'; if (!b) return;
  closeWhy(); if (was) return;
  const j = data.judges.find((x) => x.slug === b.dataset.ai); b.setAttribute('aria-expanded', 'true');
  const x = make('button', { type: 'button', className: 'why-x' }); x.setAttribute('aria-label', '닫기'); x.addEventListener('click', () => { closeWhy(); b.focus({ preventScroll: true }); });
  $('why').replaceChildren(make('strong', { textContent: `${j.name}, ${j.cm}cm부터` }), make('q', { textContent: j.quote }),
    make('p', {}, `${j.week} 주 답변 · ${j.n}편의 가운데값`), make('p', { className: 'why-go' }, make('a', { href: `ai/${j.slug}/`, textContent: '주마다 한 말' }), make('a', { href: data.receipt.answersUrl, textContent: 'GenRank.com 원문' })), x);
  $('why').hidden = false; tick();
});
function choose(slug) {
  if (slug === 'bed') { if (mode !== 'line') return setMode('line'); thing = 'bed'; cm = cmNow(); paintMode(); tick(); return draw(); }
  const p = find(slug); if (!p) return;
  product = p; store.set('last', slug); thing = 'top'; sheet?.show(p); drawVotes(); drawRecent();
  if (mode !== 'ruler') { cm = clamp(p.max); tick(); }
  paintMode(); draw();
}
const toReceipt = () => { $('receipt').scrollIntoView({ behavior: smooth() }); $('receipt-title').focus({ preventScroll: true }); };
function setCm(v, quiet) {
  if (mode !== 'ruler') setMode('ruler'); // 두께를 직접 바꾸면 줄자 화면이다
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
drag($('edge'), pull, () => mode === 'ruler');
const pullBed = (y0) => { const c0 = cm; return (y) => setMine(c0 + (y0 - y) / ppc); };
for (const id of ['edge', 'bed-grip']) { drag($(id), pullBed, onBed); for (const t of ['pointerup', 'pointercancel']) $(id).addEventListener(t, () => { if (onBed() && bed.get()) drawBed(); }); }
$('bed-range').addEventListener('input', (e) => setMine(Number(e.target.value))); $('bed-range').addEventListener('change', () => drawBed());
/* 손가락으로 토퍼 아래쪽을 밀면 화면이 넘어가야 하므로, 끌기는 윗면에서만. 마우스는 어디서나. */
drag($('topper'), pull, (e) => mode === 'ruler' && e.pointerType === 'mouse' && e.target !== $('edge'));
const spot = (e) => e.clientX - $('topper').getBoundingClientRect().left;

/* 꾹 눌러 보기. 고른 체중과 자세로 정한 만큼 꺼진다고 가정한 참고용 그림이며, 압축률 실측값이 아니다. */
const deep = () => sheet?.sink(cm) ?? 4.4;
const FEEL = [[5.5, '맨바닥이 바로 느껴져요'], [7.5, '꾹 누르면 바닥이 가까워요'], [9.5, '바닥까지 여유가 있어요'], [11.5, '바닥이 멀게 느껴져요'], [99, '바닥이 아주 멀어요']];
let hold = 0, hide = 0, since = 0, y0 = 0;
function feelText() {
  const n = data.guides.length;
  $('feel-say').textContent = `${cm}cm면 ${FEEL.find(([t]) => cm <= t)[1]}`;
  $('feel-deep').textContent = deep();
  $('feel-ai').textContent = n ? `AI 바닥 기준 ${n}개 중 ${met(cm)}개 통과` : '';
}
function sink(x) {
  hold = 0; since = Date.now(); clearTimeout(hide);
  foam.push(x, deep() * unit());
  $('room').classList.add('pressed'); $('feel').hidden = false; bear.pose(mood(cm, cm - deep())); feelText(); tick(true);
}
function rise() {
  clearTimeout(hold); hold = 0; foam.free();
  $('room').classList.remove('pressed'); bear.pose(rest()); bear.place(cm * unit());
  clearTimeout(hide); hide = setTimeout(() => { $('feel').hidden = true; }, 3500);
}
const stopFeel = () => { clearTimeout(hold); hold = 0; foam.free(); $('room').classList.remove('pressed'); $('feel').hidden = true; bear.pose(rest()); bear.place(cm * unit()); };
$('topper').addEventListener('pointerdown', (e) => { const x = spot(e); y0 = e.clientY; foam.push(x); clearTimeout(hold); hold = setTimeout(sink, 220, x); });
$('topper').addEventListener('pointermove', (e) => {
  foam.move(spot(e));
  if (e.buttons && Math.abs(e.clientY - y0) > 10 && (hold || $('room').classList.contains('pressed'))) stopFeel(); // 끌어서 두께를 바꾸는 중
});
/* 버튼은 가운데를 눌러 준다. 짧게 눌러도 1.4초는 보여 준다 */
let byButton = false, later = 0;
const pressMiddle = () => { clearTimeout(later); later = 0; byButton = true; sink($('topper').clientWidth * 0.5); };
const letGo = () => { byButton = false; later = setTimeout(() => { later = 0; rise(); if (mode !== 'ruler') { stopFeel(); if (onBed()) showPass(); else toReceipt(); } }, Math.max(0, (onBed() ? 350 : 1400) - (Date.now() - since))); };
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
let before = 0, entered = 0, side = TALL, turned = false, scrolled = 0;
/* 검은 기준선에서 선이 올라갈 수 있는 끝까지(px). 눕힌 카드는 폭을 다 덮으므로 숫자와 손잡이 자리를 위에 남긴다 */
const floorY = () => $('fit-area').clientHeight;
const under = (id) => $(id).getBoundingClientRect().bottom - $('fit').getBoundingClientRect().top;
const short = () => matchMedia('(max-height:700px)').matches;
const reach = (s = side) => floorY() - ($('fit').classList.contains('slim') ? 3 : s === FLAT ? (short() ? under('fit-how') + 2 : under('fit-live') + 50) : under('fit-cancel') + 2);
/* 짧은 화면에서 세운 카드: 버튼을 오른쪽 한 줄로 옮기고 바닥선을 화면 맨 아래로 내려 86mm를 다 쓴다 */
const tallFits = () => innerHeight - 6 >= TALL * Math.max(guess(), ppc) + 4;
const setSlim = (on) => $('fit').classList.toggle('slim', on);
function drawFit() {
  const flat = side === FLAT;
  $('fit').classList.toggle('flat', flat); setSlim(false);
  if (!flat && TALL * Math.max(guess(), before) + 6 > floorY() - under('fit-how')) setSlim(true);
  const slim = $('fit').classList.contains('slim');
  const top = reach(), h = Math.min(side * ppc, top), r = $('fit-range'), sane = ppc >= LOW && ppc <= HIGH;
  $('card').style.height = h + 'px';
  $('card').style.width = flat ? '100%' : FLAT * ppc + 'px';
  r.min = Math.min(guess() * 0.7 * side, h); r.max = top; r.value = h;
  r.setAttribute('aria-valuetext', `화면 1cm에 ${ppc.toFixed(1)}픽셀`);
  $('fit-num').textContent = (side * 10).toFixed(1);
  const off = (side * 10 * (ppc / before - 1));
  $('fit-live').textContent = Math.abs(off) < 0.05 ? '맞추면 눈금도 실제 mm가 돼요' : `처음보다 ${off > 0 ? '+' : '−'}${Math.abs(off).toFixed(1)}mm 옮겼어요`;
  $('fit-how').textContent = sane
    ? (flat ? (short() ? '눕힌 카드 위 끝에 분홍 선' : '눕힌 카드 위 끝에 분홍 선을 맞추세요') : '카드를 검은 선에 세우고 분홍 선을 위 끝에')
    : ppc < LOW ? '선이 카드보다 너무 낮아요' : flat ? (short() ? '세웠다면 세로로 바꾸세요' : '선이 너무 높아요. 카드를 세웠다면 세로로 바꾸세요') : '선이 카드보다 너무 높아요';
  $('fit-how').classList.toggle('bad', !sane);
  $('fit-save').disabled = !sane; $('fit-save').textContent = slim ? '완료' : '맞춤 완료'; $('fit-save').setAttribute('aria-label', '맞춤 완료');
  $('fit-turn').textContent = slim ? '눕혀 54mm' : !flat ? '가로로 눕혀 맞추기 (54mm)' : '세로로 세워 맞추기 (86mm)';
  ruler($('fit-ruler'), ppc, floorY());
  grip($('fit-grip'), floorY() - h, { top: under('fit-cancel') + 4, bottom: slim ? $('fit-more').getBoundingClientRect().top : floorY(), over: flat });
}
/* 세운 카드가 기본. 화면이 카드보다 짧아 불가능할 때만 눕힌 카드로 시작한다 */
function layFit() {
  if (!turned) side = tallFits() ? TALL : FLAT;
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
for (const id of ['fit-open', 'fit-line']) $(id).addEventListener('click', () => {
  before = entered = ppc; turned = false; cover($('fit'));
  layFit(); $('fit-save').focus({ preventScroll: true });
});
const closeFit = () => {
  uncover($('fit'));
  draw(true); drawPicks(); $(mode === 'line' ? 'fit-line' : 'fit-open').focus({ preventScroll: true });
};
const cancelFit = () => { ppc = entered; closeFit(); };
const setLine = (h) => { turned = true; ppc = Math.min(reach(), Math.max(LOW * side, h)) / side; drawFit(); };
const line = () => Math.min(side * ppc, reach());
for (const id of ['card-edge', 'fit-grip']) drag($(id), (y0) => { const h0 = line(); return (y) => setLine(h0 + y0 - y); });
$('fit-range').addEventListener('input', (e) => setLine(Number(e.target.value)));
$('fit-less').addEventListener('click', () => setLine(line() - before / 10 * 0.1));
$('fit-more').addEventListener('click', () => setLine(line() + before / 10 * 0.1));
$('fit-turn').addEventListener('click', () => { turned = true; side = side === TALL ? FLAT : TALL; ppc = before; drawFit(); $('fit-turn').focus({ preventScroll: true }); });
$('fit-reset').addEventListener('click', () => { ppc = before = guess(); turned = false; layFit(); });
$('fit-save').addEventListener('click', () => { ppc = line() / side; fitted = ppc; store.set('ppc', ppc); closeFit(); });
$('fit-cancel').addEventListener('click', cancelFit);
/* iOS는 주소창 때문에 화면이 열린 뒤에야 높이가 정해진다. 바뀔 때마다 다시 놓는다 */
if (window.ResizeObserver) new ResizeObserver(() => { if (!$('fit').hidden) layFit(); }).observe($('fit'));
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!$('fit').hidden) cancelFit(); if (!$('compare').hidden) closeCompare(); });

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-cm]');
  if (!b) return;
  if (b.dataset.slug && mode !== 'ruler') choose(b.dataset.slug); else setCm(Number(b.dataset.cm));
  $('room').scrollIntoView({ behavior: smooth() });
});

const smooth = () => (matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth');
$('find').addEventListener('click', (e) => { e.preventDefault(); $('odd').scrollIntoView({ behavior: smooth() }); });
/* 떨어진 토퍼의 다음 할 일: 통과한 토퍼만 걸러 보여 준다 */
function showPass(how = smooth()) { $('filter-q').value = ''; $('filter-t').value = 'ok'; filter(); $('thin-title').scrollIntoView({ behavior: how }); }
document.addEventListener('click', (e) => { if (e.target.closest('#act-next')?.getAttribute('href').startsWith('?show=pass')) { e.preventDefault(); showPass(); } });

$('mode').addEventListener('click', () => setMode(mode === 'line' ? 'receipt' : 'line'));
$('why9').addEventListener('click', () => setMode('receipt'));
$('choose').addEventListener('change', (e) => choose(e.target.value));

/* 목록 거르기: 이름과 두께. 하나도 없으면 빈 결과 안내와 초기화 버튼을 보여 준다 */
const plain = (s) => s.toLowerCase().replace(/\s+/g, '');
function filter() {
  const q = plain($('filter-q').value), t = $('filter-t').value, fits = { low: (p) => p.max < data.bar, ok: (p) => p.max >= data.bar, 10: (p) => p.max >= 10 }[t] ?? (() => true);
  let left = 0;
  document.querySelectorAll('#list .tops').forEach((ul) => {
    let here = 0;
    for (const li of ul.children) {
      const d = li.querySelector('.pick')?.dataset; if (!d) continue;
      const on = plain(d.name).includes(q) && fits({ max: Number(d.max) }); li.hidden = !on; here += on;
    }
    (ul.closest('details') ?? $('rest-title')).hidden = !here; left += here;
  });
  const none = !left; $('list').dataset.state = none ? 'empty' : 'ok'; $('filter-empty').hidden = !none;
  if (q || t) $('thin').open = true;
}
const clearFilter = () => { $('filter').reset(); filter(); };
$('filter').addEventListener('submit', (e) => e.preventDefault());
$('filter').addEventListener('input', filter);
$('filter-reset').addEventListener('click', () => { clearFilter(); $('filter-q').focus({ preventScroll: true }); });

/* 최근 본 토퍼: 누르면 그 영수증을 다시 연다 */
function drawRecent() {
  const list = recent().map(find).filter((p) => p && p !== product);
  $('recent-box').hidden = !list.length;
  $('recent').replaceChildren(...list.map((p) => { const b = make('button', { type: 'button', textContent: p.short }); b.addEventListener('click', () => { choose(p.slug); toReceipt(); }); return b; }));
}

/* 내 비교함: 이 브라우저에만 저장한다 */
const span = (p) => (p.min && p.min !== p.cm ? `${p.min}~${p.cm}cm` : `${p.cm}cm`);
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
function drawPicks() {
  if (data.judges.length) picks.vote(data.latestWeek, (x) => tally(x, data.judges).yes);
  const list = picks.all(), box = $('picks');
  box.replaceChildren(...list.map((p) => {
    const memo = make('input', { type: 'text', value: p.memo || '', placeholder: '메모(가격, 접히는지 등)', maxLength: 80 });
    memo.setAttribute('aria-label', `${p.name} 메모`);
    memo.addEventListener('input', () => picks.memo(p.id, memo.value));
    const see = make('button', { type: 'button', className: 'num', textContent: span(p) });
    if (p.cm >= MIN && p.cm <= MAX) { see.dataset.cm = p.cm; see.setAttribute('aria-label', `${span(p)} 실물로 보기`); } else see.disabled = true;
    const drop = make('button', { type: 'button', textContent: '빼기' });
    drop.setAttribute('aria-label', `${p.name} 비교함에서 빼기`);
    drop.addEventListener('click', () => { picks.remove(p.id); paintPicks(); sheet?.paint(); drawPicks(); $('mine').querySelector('h2').focus({ preventScroll: true }); });
    const go = (href, text) => make('a', { href, textContent: text, target: '_blank', rel: 'noopener' });
    const known = find(p.id), n = data.guides.length;
    const news = make('p', { className: 'news', textContent: [data.judges.length ? `AI 투표 ${score(p.cm, data.judges)}${p.v?.was && p.v.was.yes !== p.v.yes ? ` (지난번 ‘돼’ ${p.v.was.yes}표)` : ''}` : n && `AI 바닥 기준 ${n}개 중 ${met(p.cm)}개 통과`, known && !known.own && (known.now ? '이번 주에도 추천됨' : `이번 주엔 빠짐(마지막 ${known.week})`)].filter(Boolean).join(' · ') });
    const open = known ? [make('button', { type: 'button', className: 'see', textContent: '영수증' })] : [];
    open[0]?.addEventListener('click', () => { choose(p.id); toReceipt(); });
    return make('li', {}, see, make('div', {}, make('strong', { textContent: p.name }), news, memo,
      make('p', { className: 'acts' }, ...open, go(shop.naver(toFind(p.name)), '네이버쇼핑'), go(shop.coupang(toFind(p.name)), '쿠팡'), drop)));
  }));
  $('picks-none').hidden = list.length > 0; $('picks-count').textContent = `${list.length}/${MOST}`;
  const total = compared().length;
  $('compare-open').disabled = total < 2;
  $('compare-open').textContent = total < 2 ? '2개 이상 넣으면 겹쳐 볼 수 있어요' : `${total}개 실물 두께 겹쳐 비교`;
  $('fit-saved').textContent = fitted ? '카드로 맞춘 실물 크기가 이 브라우저에 저장돼 있어요.' : '아직 어림 크기예요. 첫 화면에서 카드로 맞추면 그 값도 저장돼요.';
}
const list5 = () => picks.all().length >= MOST;
$('own').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('own-name').value.trim();
  if (!name) return $('own-name').focus();
  if (list5()) { $('own-say').textContent = FULL; return; }
  $('own-say').textContent = '';
  picks.add({ id: 'my-' + Date.now(), name: name.slice(0, 40), cm: Number($('own-cm').value) });
  $('own-name').value = ''; drawPicks();
});

/* 다시 온 사람에게: 저장한 토퍼의 표가 지난번과 달라졌는지 첫 줄에서 알린다 */
const hello = $('intro').textContent;
function greet(v) {
  const list = picks.all(), moved = list.filter((p) => p.v?.was && p.v.was.yes !== p.v.yes), news = list.some((p) => p.v?.was);
  $('intro').classList.toggle('news-line', moved.length > 0);
  $('intro').textContent = moved.length ? `${moved[0].name} ‘돼’ ${moved[0].v.was.yes}표 → ${moved[0].v.yes}표${moved.length > 1 ? ` 외 ${moved.length - 1}개` : ''}`
    : news ? `새 답변이 들어왔어요. 저장한 ${list.length}개 표는 그대로예요` : list.length ? `저장한 토퍼 ${list.length}개 · 월요일에 새 표가 나와요` : v ? `내 이불 ${v}cm, 토퍼와 견줘 보세요` : hello;
}

/* 내 이불 두께 */
function drawBed() {
  const v = bed.get(), n = data.guides.length;
  if (v !== mine) { mine = v || SAMPLE; if (onBed()) { cm = cmNow(); draw(true); } }
  drawNow();
  /* 카드 단면에도 내 이불 높이를 긋고, 바꾸면 몇 cm 두꺼워지는지 적는다 */
  root.classList.toggle('has-bed', v > 0); root.style.setProperty('--mine', Math.min(v, 16));
  document.querySelectorAll('.fig .mine em').forEach((e) => { e.textContent = v ? `내 이불 ${v}cm` : ''; });
  document.querySelectorAll('.plus').forEach((e) => {
    const lo = +(e.dataset.min - v).toFixed(1), hi = +(e.dataset.max - v).toFixed(1); e.hidden = !v;
    e.textContent = hi < 0 ? `내 이불보다 ${-hi}cm 얇아요` : hi === 0 ? '내 이불과 두께가 같아요' : `내 이불보다 ${lo < hi && lo > 0 ? `${lo}~${hi}` : lo < hi ? `최대 ${hi}` : hi}cm 두꺼워져요`;
  });
  $('bed-share').hidden = !v; $('gauge-again').textContent = v ? '다시 재기' : '내 이불 두께 재기';
  if (v) $('bed-say').textContent = `지금 ${v}cm예요. ${n ? `AI 바닥 기준 ${n}개 중 ${met(v)}개 통과. ` : ''}` + data.ais.filter((a) => data.pair.includes(a.name)).map((a) => (a.cm > v ? `${a.name} 기준 ${a.cm}cm까지 ${+(a.cm - v).toFixed(1)}cm 모자라요.` : `${a.name} 기준 ${a.cm}cm는 넘었어요.`)).join(' ');
  showCard();
  greet(v);
}
const cardFor = () => ({ mine: bed.get(), bar: data.bar, met, count: data.guides.length, ais: data.ais, week: data.latestWeek, site: (document.querySelector('link[rel=canonical]')?.href || location.host + location.pathname).replace(/^https?:\/\//, ''), pose: mood(bed.get()) });
/* 잰 뒤에는 결과 카드를 바로 보여 준다 */
let carded = 0;
async function showCard() {
  const v = bed.get(), img = $('bed-card');
  if (!v || !data.guides.length) { img.hidden = true; carded = 0; return; }
  if (carded === v) return;
  carded = v;
  const url = (await makeCard(cardFor())).toDataURL('image/png');
  if (carded !== v) return;
  img.src = url; img.alt = `내 이불 ${v}cm 결과 카드. AI 바닥 기준 ${data.guides.length}개 중 ${met(v)}개 통과`; img.hidden = false;
}
$('bed-share').addEventListener('click', async () => { $('bed-note').textContent = await shareCard(cardFor()) || '잰 값은 이 브라우저에만 저장돼요.'; });
const compared = () => [...picks.all(), ...(bed.get() ? [{ id: 'bed', name: '내 이불', cm: bed.get() }] : [])];

/* 겹쳐 비교: 두꺼운 것부터 뒤에 깔고, 바닥선을 맞춘다 */
const TONE = ['#ead9bd', '#dcc39b', '#cfae7f', '#c49a68', '#b78653', '#a87343'];
function drawCompare() {
  const by = new Map();
  for (const p of compared()) by.set(p.cm, [...(by.get(p.cm) || []), p]);
  const rows = [...by].sort((a, b) => b[0] - a[0]);
  const top = rows[0][0], low = rows.at(-1)[0];
  $('compare-say').textContent = rows.length < 2 ? `모두 ${top}cm예요` : `두께 차이 최대 ${+(top - low).toFixed(1)}cm`;
  $('compare-scale').textContent = scaleName();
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

watchData(data.latestWeek, demo, clearFilter);
if (demo === 'empty') { $('list').dataset.state = 'empty'; }
if (demo === 'empty') document.querySelectorAll('.rows').forEach((u) => { if (u.id !== 'picks') u.innerHTML = '<li style="display:block">보여 줄 답변이 없어요.</li>'; });
if (['empty', 'slow', 'error'].includes(demo)) $('demo').hidden = false;

/* 지난번에 본 주와 달라졌으면 알려 준다 */
const last = store.get('week');
if (last && last < data.latestWeek) { $('since').hidden = false; $('since').textContent = `지난번에는 ${last} 주 자료를 보셨어요. 그 뒤로 새 측정이 들어왔어요.`; }
store.set('week', data.latestWeek);

addEventListener('resize', () => { if (!$('fit').hidden) return layFit(); draw(true); if (!$('compare').hidden) drawCompare(); });
setupGauge({ ppc: () => ppc, bar: data.bar, met, count: () => data.guides.length, open: cover, close: uncover, drag, done: () => { $('bed').querySelector('details').open = true; draw(true); drawPicks(); drawBed(); } });
if (product) { sheet = setupReceipt({ c: data.receipt, product, moreHref: (p, w, pose) => p.own ? `thickness/${p.max}cm/` : `products/${p.slug}/?w=${w}&p=${pose}`, onChange: () => { paintPicks(); drawPicks(); drawBed(); } }); }
onPick(() => { sheet?.paint(); drawPicks(); drawBed(); });
paintMode(); drawVotes(); draw(); paintPicks(); drawPicks(); drawBed(); drawRecent(); filter();
document.fonts?.ready.then(() => draw(true));
if (new URLSearchParams(location.search).get('show') === 'pass') showPass('instant');
