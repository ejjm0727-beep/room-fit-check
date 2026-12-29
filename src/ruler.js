/* 두 측정 화면이 함께 쓰는 줄자: 오른쪽 눈금과, 손가락이 선을 가리지 않게 옆으로 뺀 손잡이 */
export function ruler(svg, ppc, h) {
  const key = `${ppc.toFixed(3)}/${h}`;
  if (svg.dataset.key === key) return;
  svg.dataset.key = key; svg.setAttribute('height', h);
  const d = ['', '', ''], text = [];
  for (let mm = 1; mm * ppc / 10 < h; mm++) {
    const y = (h - mm * ppc / 10).toFixed(2), k = mm % 10 ? (mm % 5 ? 0 : 1) : 2;
    d[k] += `M48 ${y}h-${[7, 11, 17][k]}`;
    if (k === 2 && y > 12) text.push(`<text x="26" y="${(+y + 4).toFixed(2)}" text-anchor="end">${mm / 10}</text>`);
  }
  svg.innerHTML = `<path d="${d[0]}" class="mm"/><path d="${d[1]}" class="half"/><path d="${d[2]}" class="cm-tick"/>${text.join('')}`;
}
/* y: 측정선, over: 선 위쪽에만 둔다(눕힌 카드가 화면 폭을 다 덮을 때) */
export function grip(el, y, { top, bottom, over }) {
  const h = el.offsetHeight;
  el.style.top = (over ? y - h : Math.min(bottom - h - 3, Math.max(top, y - h / 2))) + 'px';
}
