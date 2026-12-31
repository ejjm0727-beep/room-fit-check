// 제품 카드: 왼쪽에 두께 단면을 모두 같은 비율(1cm = 10px)로 그려, 기준선보다 낮은지 넘는지 바로 보이게 한다
const U = 10, W = 96;
const f = (v) => +v.toFixed(1);
/* 누빔 윗면, 폼, 아래층. 두께를 고르는 제품은 가장 얇은 것까지 칠하고 나머지는 점선으로 남긴다 */
function slice(p) {
  const H = p.max * U, h = p.min * U, y = H - h, c = Math.min(17, h * 0.3), step = W / 5;
  const puff = Array.from({ length: 5 }, (_, i) => `Q${f(step * (i + 0.5))} ${f(y - 3)} ${f(step * (i + 1) - (i === 4 ? 5 : 0))} ${f(y + (i === 4 ? 3 : 1.5))}`).join('');
  const hem = Array.from({ length: 5 }, (_, i) => `Q${f(W - step * (i + 0.5))} ${f(y + c + 3.5)} ${f(W - step * (i + 1))} ${f(y + c)}`).join('');
  const seams = Array.from({ length: 4 }, (_, i) => `M${f(step * (i + 1))} ${f(y + 2.5)}V${f(y + c)}`).join('');
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${H > h ? `<rect class="more" x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="6"/>` : ''}<path fill="#f0dab5" d="M0 ${f(y + c)}H${W}V${H}H0z"/><path fill="#dfc093" d="M0 ${f(y + h * 0.66)}H${W}V${H - 3}q0 3-3 3H3q-3 0-3-3z"/><path fill="#fffaf0" stroke="#d9c4a0" stroke-width=".8" d="M0 ${f(y + c)}V${f(y + 6)}Q0 ${f(y + 1)} 5 ${f(y + 1)}${puff}Q${W} ${f(y + 3)} ${W} ${f(y + 7)}V${f(y + c)}${hem}z"/><path class="seam" d="${seams}"/></svg>`;
}
const num = (v) => +v.toFixed(1);
/* 기준선과 견준 한마디 */
export function verdict(p, bar) {
  if (p.max < bar) return `${bar}cm 선에 ${num(bar - p.max)}cm 모자라요`;
  if (p.min < bar) return `${bar}cm 이상을 골라야 선을 넘어요`;
  return p.min === bar ? `${bar}cm 선에 딱 맞아요` : `${bar}cm 선보다 ${num(p.min - bar)}cm 높아요`;
}
export function figure(p, bar, label) {
  const low = p.max < bar;
  return `<button type="button" class="fig${low ? ' low' : ''}" data-cm="${p.max}" data-slug="${p.slug}" style="--t:${p.max};--bar:${bar}" aria-label="${label}">${slice(p)}${low ? '<i class="lack"></i>' : ''}<i class="line"><em>${bar}cm 기준선</em></i><i class="mine"><em></em></i></button>`;
}
