/* 제품·두께별 페이지: 단면을 이 기기의 실제 크기로 그리고, 비교함에 넣는다 */
import { slab } from './slab.js';
import { setupReceipt } from './receipt-ui.js';
import { guess, onPick, paintPicks, saved } from './local.js';
const host = document.getElementById('topper'), cm = Number(host.dataset.cm), foam = slab(host);
const draw = () => {
  const ppc = saved() || guess();
  document.documentElement.style.setProperty('--ppc', ppc + 'px');
  document.getElementById('scale').textContent = saved() ? '카드로 맞춘 실물 크기' : '어림 크기 · 첫 화면에서 카드로 맞출 수 있어요';
  foam.size(cm * ppc, true);
};
const spot = (e) => e.clientX - host.getBoundingClientRect().left;
host.addEventListener('pointerdown', (e) => foam.push(spot(e)));
host.addEventListener('pointermove', (e) => foam.move(spot(e)));
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => foam.free());
addEventListener('resize', draw);
draw(); paintPicks(); onPick(draw);
const sheet = document.getElementById('receipt-data');
if (sheet) { const { c, p } = JSON.parse(sheet.textContent); setupReceipt({ c, product: p }); }

