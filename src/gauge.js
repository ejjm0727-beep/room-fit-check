/* 내 이불 두께 재기: 이불·요의 두께를 화면에 대고 재고, 결과를 그림 한 장으로 만든다 */
import { bed } from './local.js';
const $ = (id) => document.getElementById(id);

export function setupGauge({ ppc, met, count, open, close, drag, done }) {
  let cm = 3;
  const most = () => Math.floor(($('gauge-body').clientHeight - 30) / ppc() * 10) / 10;
  function draw() {
    const max = most(); cm = Math.min(max, Math.max(0.5, Math.round(cm * 10) / 10));
    const r = $('gauge-range'); r.max = max; r.value = cm; r.setAttribute('aria-valuetext', `${cm}cm`);
    r.style.setProperty('--p', ((cm - 0.5) / (max - 0.5)) * 100 + '%');
    $('gauge-mat').style.height = cm * ppc() + 'px'; $('gauge-cm').textContent = `${cm}cm`;
    $('gauge-say').textContent = cm >= max ? '이 화면에서 잴 수 있는 끝이에요.' : count() ? `AI 바닥 기준 ${count()}개 중 ${met(cm)}개 통과` : `${cm}cm`;
  }
  const set = (v) => { cm = v; draw(); };
  const start = () => { open($('gauge')); cm = bed.get() || 3; draw(); $('gauge-close').focus({ preventScroll: true }); };
  const leave = () => { close($('gauge')); done(); };
  $('gauge-open').addEventListener('click', start); $('gauge-again').addEventListener('click', start);
  $('gauge-close').addEventListener('click', leave);
  $('gauge-save').addEventListener('click', () => { bed.set(cm); leave(); $('bed').scrollIntoView(); });
  $('gauge-range').addEventListener('input', (e) => set(Number(e.target.value)));
  $('gauge-less').addEventListener('click', () => set(cm - 0.1)); $('gauge-more').addEventListener('click', () => set(cm + 0.1));
  drag($('gauge-body'), (y0) => { const c0 = cm; return (y) => set(c0 + (y0 - y) / ppc()); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('gauge').hidden) leave(); });
  addEventListener('resize', () => { if (!$('gauge').hidden) draw(); });
}

/* 1080×1350 그림: 왼쪽은 지금 두께, 오른쪽은 AI 기준 두께. 둘은 같은 비율이다 */
export async function shareCard({ mine, bar, met, count, ais, week, site }) {
  await document.fonts.ready;
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 }), g = c.getContext('2d');
  const font = (w, s) => { g.font = `${w} ${s}px "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",sans-serif`; };
  const text = (t, x, y, w, s, color = '#222') => { font(w, s); g.fillStyle = color; g.fillText(t, x, y, 1080 - x - 60); };
  g.fillStyle = '#f7f5f0'; g.fillRect(0, 0, 1080, 1350); g.fillStyle = '#e2caa8'; g.fillRect(0, 1140, 1080, 210);
  text(`지금 내 바닥은 ${mine}cm`, 72, 150, 700, 78);
  text(`AI 바닥 기준 ${count}개 중 ${met(mine)}개 통과`, 72, 226, 600, 44, '#9c472b');
  text(mine < bar ? `${bar}cm까지 ${+(bar - mine).toFixed(1)}cm 모자라요` : `${bar}cm를 넘겼어요`, 72, 290, 500, 38, '#6b6157');
  const k = 640 / Math.max(mine, bar, 8);
  const block = (x, v, name, top, low) => {
    const h = v * k, lid = h * 0.27; g.save(); g.beginPath(); g.roundRect(x, 1140 - h, 440, h, [Math.min(26, h / 3), Math.min(26, h / 3), 10, 10]); g.clip();
    g.fillStyle = low; g.fillRect(x, 1140 - h, 440, h); g.fillStyle = top; g.fillRect(x, 1140 - h, 440, lid); g.restore();
    text(`${v}cm`, x, 1140 - h - 24, 700, 46); text(name, x, 1196, 600, 34, '#3a2a22');
  };
  block(72, mine, '내 이불', '#e9e6df', '#cfc9bd'); block(568, bar, `${week.slice(5)} 주 AI 최소 기준`, '#fffaf0', '#e2c496');
  text('가운데값 ' + ais.map((a) => `${a.name} ${a.cm}cm`).join(' · '), 72, 1252, 500, 27, '#5d4632');
  text(`출처: GenRank.com · 자체 분석, GenRank 공식 결과 아님 · ${site}`, 72, 1300, 400, 23, '#5d4632');
  const blob = await new Promise((r) => c.toBlob(r, 'image/png')), file = new File([blob], 'my-floor.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: '맨바닥에 깔아도 돼?' }); return '보냈어요.'; } catch (e) { if (e.name === 'AbortError') return ''; }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return '그림을 저장했어요.';
}
