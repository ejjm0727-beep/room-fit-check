/* 영수증을 움직인다: 체중·자세를 고르면 토퍼와 곰돌이가 눌리고, 저장·링크 복사·상세·원문으로 이어진다 */
import { mood } from './bear.js';
import { FULL, picks, store, visit } from './local.js';
import { POSE0, POSES, WEIGHT0, WEIGHTS, bodyHTML, headHTML, leftOf, nextHTML, sinkOf } from './receipt.js';
import { slab } from './slab.js';
const $ = (id) => document.getElementById(id);
const U = 16; // 영수증 그림에서 1cm의 픽셀. 실물 크기가 아니다

export function setupReceipt({ c, product, onChange, moreHref }) {
  const q = new URLSearchParams(location.search);
  let p = product;
  let w = [q.get('w'), store.get('w')].find((v) => v in WEIGHTS) ?? WEIGHT0, pose = [q.get('p'), store.get('pose')].find((v) => v in POSES) ?? POSE0;
  const bear = $('r-bear'), foam = slab($('r-slab'), (px) => { bear.style.transform = `translate(-50%,${px.toFixed(1)}px)`; });
  const link = () => new URL(p.own ? `${c.up}?t=${p.slug}&w=${w}&p=${pose}` : `${c.up}products/${p.slug}/?w=${w}&p=${pose}`, document.baseURI).href;
  function draw(jump) {
    for (const [name, v] of [['w', w], ['pose', pose]]) document.querySelectorAll(`#receipt input[name=${name}]`).forEach((r) => { r.checked = r.value === v; });
    $('r-head').innerHTML = headHTML(p, c); $('r-body').innerHTML = bodyHTML(p, c, w, pose); $('next').innerHTML = nextHTML(p, c);
    const m = mood(p.max, leftOf(p.max, w, pose)), full = $('r-fig').querySelector('.full'), bar = $('r-fig').querySelector('.bar');
    bear.src = `${c.up}assets/bear-${m}.png`; bear.dataset.pose = m; bear.style.bottom = 12 + p.max * U - 4 + 'px';
    $('r-fig').style.height = 12 + Math.max(p.max, c.bar) * U + 36 + 'px'; $('r-slab').style.height = p.max * U + 'px';
    full.style.bottom = 12 + p.max * U + 'px'; full.firstElementChild.textContent = `적힌 두께 ${p.max}cm`;
    full.classList.toggle('near', p.max > c.bar - 1.6 && p.max <= c.bar); bar.style.bottom = 12 + c.bar * U + 'px'; bar.hidden = p.max === c.bar;
    foam.size(p.max * U, jump); foam.push($('r-slab').clientWidth / 2, sinkOf(p.max, w, pose) * U);
    const more = moreHref?.(p, w, pose); if (more) $('act-more').href = more;
    paint();
  }
  const paint = () => { const on = picks.has(p.slug); $('act-save').textContent = on ? '비교함에 있어요' : '비교함에 저장'; $('act-save').setAttribute('aria-pressed', String(on)); };
  const say = (t) => { $('act-say').textContent = t; };
  document.querySelectorAll('#receipt input[type=radio]').forEach((r) => r.addEventListener('change', () => {
    if (r.name === 'w') { w = r.value; store.set('w', w); } else { pose = r.value; store.set('pose', pose); }
    $('act-link').hidden = true; say(''); draw(); onChange?.();
  }));
  $('act-save').addEventListener('click', () => {
    if (picks.has(p.slug)) { picks.remove(p.slug); say('비교함에서 뺐어요.'); }
    else say(picks.add({ id: p.slug, name: p.short, min: p.min, cm: p.max }) ? '저장했어요. 월요일마다 새 답변이 들어와요. 표가 바뀌면 첫 화면에서 알려 드려요.' : FULL);
    paint(); onChange?.();
  });
  $('act-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(link()); say('링크를 복사했어요. 받은 사람도 같은 영수증을 봐요.'); }
    catch { $('act-link').hidden = false; $('act-link').value = link(); $('act-link').select(); say('복사가 막혀 있어요. 아래 주소를 길게 눌러 복사해 주세요.'); }
  });
  addEventListener('resize', () => draw(true));
  addEventListener('pageshow', paint);
  visit(p.slug); draw(true);
  return { show(next) { p = next; visit(p.slug); $('act-link').hidden = true; say(''); draw(); }, paint, get product() { return p; }, sink: (cm) => sinkOf(cm, w, pose) };
}
