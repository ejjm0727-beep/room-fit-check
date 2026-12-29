/* 내 이불 두께 재기: 이불·요를 화면에 대고 재고, 결과를 잡지 같은 카드 한 장으로 만든다 */
import { mood } from './bear.js';
import { bed } from './local.js';
import { grip, ruler } from './ruler.js';
const $ = (id) => document.getElementById(id);

export function setupGauge({ ppc, bar, met, count, open, close, drag, done }) {
  let cm = 3;
  const area = () => $('gauge-body').clientHeight, under = (id) => $(id).getBoundingClientRect().bottom - $('gauge').getBoundingClientRect().top;
  const most = () => Math.floor((area() - under('gauge-close') - 4) / ppc() * 10) / 10;
  function draw() {
    const max = most(), k = ppc(), H = area(); cm = Math.min(max, Math.max(0.5, Math.round(cm * 10) / 10));
    const r = $('gauge-range'); r.max = max; r.value = cm; r.setAttribute('aria-valuetext', `${cm}cm`);
    const y = H - cm * k, barY = H - bar * k, texts = under('gauge-say') + 6;
    $('gauge-mat').style.height = cm * k + 'px'; $('gauge-cm').textContent = cm.toFixed(1);
    $('gauge-say').textContent = cm >= max ? '이 화면에서 잴 수 있는 끝이에요' : count() ? `AI 바닥 기준 ${count()}개 중 ${met(cm)}개 통과` : `${cm}cm`;
    ruler($('gauge-ruler'), k, H);
    grip($('gauge-grip'), y, { top: under('gauge-close') + 4, bottom: H });
    /* 기준선: 넘으면 실선으로 바뀐다. 화면이 짧아 선이 글자와 겹치면 말풍선만 아래로 내린다 */
    const line = $('gauge-bar'), say = $('gauge-bar-say'), gap = +(bar - cm).toFixed(1);
    line.hidden = barY < 0; line.style.top = barY + 'px'; line.classList.toggle('done', gap <= 0);
    say.textContent = gap > 0 ? `${bar}cm 기준선까지 ${gap}cm` : gap ? `${bar}cm 기준선 넘음 +${-gap}cm` : `${bar}cm 기준선에 딱`;
    const sayY = Math.max(barY + 6, texts); const above = barY - 32 > texts && y > barY - 4 && y < sayY + 30; say.style.top = (above ? -32 : sayY - barY - 3) + 'px';
    /* 곰돌이는 선 위에 눕고, 위에 자리가 없으면 색칠한 칸 안에 눕는다 */
    const img = $('gauge-bear'), m = mood(cm), w = 104, tall = w * (m === 'sleep' ? 0.64 : 0.54), ceiling = Math.max(texts, y > sayY ? sayY + 26 : 0);
    if (img.dataset.pose !== m) { img.dataset.pose = m; img.src = `assets/bear-${m}.png`; }
    const inside = y - tall < ceiling; img.style.width = w + 'px';
    img.style.top = (inside ? H - tall - 44 : y - tall + 3) + 'px';
    $('gauge-tip').hidden = cm * k < 34;
  }
  const set = (v) => { cm = v; draw(); };
  const start = () => { open($('gauge')); cm = bed.get() || 3; draw(); $('gauge-close').focus({ preventScroll: true }); };
  const leave = () => { close($('gauge')); done(); };
  $('gauge-open').addEventListener('click', start); $('gauge-again').addEventListener('click', start);
  $('gauge-close').addEventListener('click', leave);
  $('gauge-save').addEventListener('click', () => { bed.set(cm); leave(); $('bed').scrollIntoView(); });
  $('gauge-reset').addEventListener('click', () => { bed.set(0); set(3); });
  $('gauge-range').addEventListener('input', (e) => set(Number(e.target.value)));
  $('gauge-less').addEventListener('click', () => set(cm - 0.1)); $('gauge-more').addEventListener('click', () => set(cm + 0.1));
  drag($('gauge-body'), (y0) => { const c0 = cm; return (y) => set(c0 + (y0 - y) / ppc()); }, (e) => !e.target.closest('button'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('gauge').hidden) leave(); });
  addEventListener('resize', () => { if (!$('gauge').hidden) draw(); });
}

/* 1080×1350 결과 카드. 내 이불과 기준선은 같은 비율로 그린다 */
const HEAD = { cry: ['등이 먼저', '바닥을 알아요'], puzzled: ['괜찮은 듯,', '아쉬운 듯'], sleep: ['두툼해서', '꿀잠 각이에요'] };
export async function makeCard({ mine, bar, met, count, ais, week, site, pose }) {
  const bear = new Image(); bear.src = `assets/bear-${pose}.png`;
  await Promise.all([document.fonts.ready, bear.decode().catch(() => {})]);
  const INK = '#2B2A27', PINK = '#EFA49E', SOFT = '#665d54';
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 }), g = c.getContext('2d');
  const text = (t, x, y, w, s, color = INK, align = 'left', room = 1080 - 2 * 72) => { g.font = `${w} ${s}px "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",sans-serif`; g.textAlign = align; g.fillStyle = color; g.fillText(t, x, y, room); return Math.min(room, g.measureText(t).width); };
  const rule = (y, w = 2) => { g.fillStyle = INK; g.fillRect(72, y, 936, w); };
  g.fillStyle = '#F7F5F0'; g.fillRect(0, 0, 1080, 1350);
  rule(72, 5); text('맨바닥에 깔아도 돼?', 72, 126, 700, 32); text('내 이불 두께', 1008, 126, 500, 28, SOFT, 'right'); rule(150);
  g.letterSpacing = '-12px'; const w = text(mine.toFixed(1), 60, 404, 800, mine < 10 ? 290 : 220); g.letterSpacing = '0px'; text('cm', 60 + w + 8, 404, 700, 84);
  text(HEAD[pose][0], 1008, 296, 700, 54, INK, 'right', 380); text(HEAD[pose][1], 1008, 366, 700, 54, INK, 'right', 380);
  g.fillStyle = '#FBECE9'; g.beginPath(); g.roundRect(72, 456, 936, 84, 20); g.fill();
  text(`AI 바닥 기준 ${count}개 중 ${met(mine)}개 통과`, 100, 511, 700, 36); text(mine < bar ? `${bar}cm까지 ${+(bar - mine).toFixed(1)}cm` : mine > bar ? `${bar}cm보다 +${+(mine - bar).toFixed(1)}cm` : `${bar}cm에 딱`, 980, 511, 700, 36, INK, 'right', 330);
  /* 단면 */
  const base = 1130, k = Math.min(56, 420 / Math.max(mine, bar)), h = mine * k, x = 150, W = 640, lid = h * 0.28, R = Math.min(24, h / 3), by = base - bar * k;
  g.fillStyle = '#e2caa8'; g.fillRect(0, base, 1080, 26);
  g.save(); g.beginPath(); g.roundRect(x, base - h, W, h, [R, R, 8, 8]); g.clip();
  g.fillStyle = '#f0dab5'; g.fillRect(x, base - h, W, h); g.fillStyle = '#dfc093'; g.fillRect(x, base - h * 0.36, W, h); g.fillStyle = '#fffaf0'; g.fillRect(x, base - h, W, lid);
  g.fillStyle = '#d9c4a0'; for (let i = 1; i < 6; i++) g.fillRect(x + W / 6 * i, base - h + 6, 2, Math.max(0, lid - 10)); g.restore();
  g.strokeStyle = PINK; g.lineWidth = 6; g.setLineDash([18, 12]); g.beginPath(); g.moveTo(72, by); g.lineTo(1008, by); g.stroke(); g.setLineDash([]);
  if (bear.naturalWidth) { const bw = 230, bh = bw * bear.naturalHeight / bear.naturalWidth; g.drawImage(bear, x + W / 2 - bw / 2, base - h - bh + 8, bw, bh); }
  g.fillStyle = PINK; g.beginPath(); g.roundRect(818, by - 56, 190, 46, 12); g.fill(); text(`${bar}cm 기준선`, 913, by - 24, 700, 28, INK, 'center', 170);
  text('기준마다 말이 달라요  ' + ais.map((a) => `${a.name} ${a.cm}`).join(' · ') + ' (cm, 가운데값)', 72, 1206, 600, 26);
  rule(1236); text(`${bar}cm 기준선: ${week} 주 자료 · 출처: GenRank.com · 자체 분석, GenRank 공식 결과 아님`, 72, 1276, 400, 23, SOFT); text(site, 72, 1310, 600, 23, SOFT);
  return c;
}
export async function shareCard(o) {
  const c = await makeCard(o), blob = await new Promise((r) => c.toBlob(r, 'image/png')), file = new File([blob], 'my-floor.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: '맨바닥에 깔아도 돼?' }); return '보냈어요.'; } catch (e) { if (e.name === 'AbortError') return ''; }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return '그림을 저장했어요.';
}
