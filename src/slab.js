/* 토퍼 단면 그리기. 높이는 실제 두께(px)이고, 누른 자리는 퀼팅 커버부터 꺼진다. */
const NS = 'http://www.w3.org/2000/svg';
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

let made = 0;
export function slab(host, after) {
  const id = `s${++made}-`; // 한 화면에 두 개를 그려도 그라데이션 이름이 겹치지 않게
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs>
<linearGradient id="${id}core" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f3dfbd"/><stop offset="1" stop-color="#ebd2a9"/></linearGradient>
<linearGradient id="${id}base" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e2c496"/><stop offset="1" stop-color="#d5b482"/></linearGradient>
<linearGradient id="${id}lid" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fffefa"/><stop offset=".55" stop-color="#fbf5e8"/><stop offset="1" stop-color="#eee1c9"/></linearGradient>
<linearGradient id="${id}puff" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="60" y2="0" spreadMethod="repeat"><stop stop-color="#b08f5f" stop-opacity=".2"/><stop offset=".22" stop-color="#b08f5f" stop-opacity="0"/><stop offset=".78" stop-color="#b08f5f" stop-opacity="0"/><stop offset="1" stop-color="#b08f5f" stop-opacity=".2"/></linearGradient>
<linearGradient id="${id}side"><stop stop-color="#7a5327" stop-opacity=".26"/><stop offset=".035" stop-color="#7a5327" stop-opacity=".07"/><stop offset=".09" stop-color="#7a5327" stop-opacity="0"/><stop offset=".91" stop-color="#7a5327" stop-opacity="0"/><stop offset=".965" stop-color="#7a5327" stop-opacity=".07"/><stop offset="1" stop-color="#7a5327" stop-opacity=".26"/></linearGradient>
<linearGradient id="${id}under" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#7a5327" stop-opacity=".24"/><stop offset="1" stop-color="#7a5327" stop-opacity="0"/></linearGradient>
<pattern id="${id}pore" width="23" height="19" patternUnits="userSpaceOnUse"><g fill="#8a6231" fill-opacity=".15"><circle cx="3" cy="4" r=".9"/><circle cx="14" cy="2" r=".6"/><circle cx="9" cy="11" r=".7"/><circle cx="19" cy="9" r="1"/><circle cx="4" cy="16" r=".6"/><circle cx="16" cy="16" r=".8"/></g><g fill="#fff" fill-opacity=".3"><circle cx="7" cy="7" r=".7"/><circle cx="20" cy="14" r=".7"/><circle cx="12" cy="18" r=".5"/></g></pattern>
<clipPath id="${id}clip"><path data-p="out"/></clipPath></defs>
<g clip-path="url(#${id}clip)">
<path data-p="core" fill="url(#${id}core)"/><path data-p="base" fill="url(#${id}base)"/><path data-p="core" fill="url(#${id}pore)"/>
<path data-p="join" fill="none" stroke="#c39d66" stroke-opacity=".55"/>
<path data-p="under" fill="url(#${id}under)"/>
<path data-p="lid" fill="url(#${id}lid)"/><path data-p="lid" fill="url(#${id}puff)"/>
<path data-p="seam" fill="none" stroke="#cbb48d" stroke-width="1.1" stroke-dasharray="4 3" stroke-linecap="round"/>
<path data-p="pipe" fill="none" stroke="#dfcda9" stroke-width="5"/><path data-p="pipe" fill="none" stroke="#fff9ea" stroke-width="2.5"/>
<path data-p="hem" fill="none" stroke="#f1e4cb" stroke-width="9"/><path data-p="hem2" fill="none" stroke="#cbb48d" stroke-dasharray="4 3"/>
<path data-p="core" fill="url(#${id}side)"/>
</g><path data-p="out" fill="none" stroke="#a88455" stroke-opacity=".38" stroke-width=".8"/>`;
  host.append(svg);
  const parts = {};
  svg.querySelectorAll('[data-p]').forEach((e) => (parts[e.dataset.p] ??= []).push(e));
  const puff = svg.querySelector(`#${id}puff`);
  const put = (k, d) => parts[k].forEach((e) => e.setAttribute('d', d));

  const height = { now: 0, to: 0, v: 0 }, press = { now: 0, to: 0, v: 0 };
  let w = 0, x0 = 0, raf = 0, last = 0;

  function paint() {
    const h = height.now, lid = Math.min(h * 0.27, 92), n = Math.max(4, Math.round(w / 62)), tile = w / n;
    const m = Math.ceil(w / 4), R = 20, B = 9, at = (y) => (y - h).toFixed(2);
    const wide = 62 + press.now * 0.18, dent = (x) => press.now * Math.exp(-(((x - x0) / wide) ** 2));
    /* 눌린 만큼 아래 층도 같은 비율로 얇아진다 */
    const sink = (x, y) => y + dent(x) * (1 - y / h);
    const top = (x) => {
      const e = Math.min(x, w - x), c = e < R ? R - Math.sqrt(R * R - (R - e) ** 2) : 0;
      return 3.5 * (1 - Math.abs(Math.sin((Math.PI * x) / tile)) ** 0.7) + c * (1 - dent(x) / h) + dent(x);
    };
    const low = (x) => sink(x, lid + 2.5 * Math.abs(Math.sin((Math.PI * x) / tile)));
    const mid = (x) => sink(x, lid + (h - lid) * 0.52);
    const line = (f) => { let d = ''; for (let i = 0; i <= m; i++) { const x = (w * i) / m; d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${at(f(x))}`; } return d; };
    const edge = line(top), close = `L${w} 0L0 0Z`;
    /* 양옆은 눌린 폼처럼 가운데가 살짝 부푼다 */
    put('out', `${edge}C${w + 4} ${at(R + h * 0.3)} ${w + 4} ${-h * 0.3} ${w - 1} ${-B}Q${w - 1} 0 ${w - B} 0L${B} 0Q1 0 1 ${-B}C-4 ${-h * 0.3} -4 ${at(R + h * 0.3)} 0 ${at(top(0))}Z`);
    const whole = `M-6 ${-h - 4}H${w + 6}V0H-6Z`;
    put('core', whole);
    put('base', line(mid) + `L${w + 6} ${at(mid(w))}V0H-6V${at(mid(0))}Z`);
    put('join', line(mid));
    put('lid', `M-6 ${-h - 4}H${w + 6}V${at(low(w))}L` + line(low).slice(1).split('L').reverse().join('L') + `L-6 ${at(low(0))}Z`);
    put('under', line(low) + line((x) => low(x) + 16).slice(1).split('L').reverse().map((p) => 'L' + p).join('') + 'Z');
    put('pipe', line(low));
    let seams = line((x) => top(x) + (low(x) - top(x)) * 0.36);
    for (let i = 1; i < n; i++) { const x = tile * i; seams += `M${x.toFixed(1)} ${at(top(x) + 2)}L${x.toFixed(1)} ${at(low(x) - 5)}`; }
    put('seam', seams);
    put('hem', `M-6 -4.5H${w + 6}`); put('hem2', `M0 -11.5H${w}`);
    puff.setAttribute('x2', tile);
    after?.(dent(w / 2)); // 가운데가 꺼진 깊이
  }
  const spring = (s, k, c, dt) => { s.v += ((s.to - s.now) * k - s.v * c) * dt; s.now += s.v * dt; return Math.abs(s.to - s.now) > 0.08 || Math.abs(s.v) > 2; };
  function step(t) {
    let dt = Math.min(0.032, (t - last) / 1000 || 0.016), on = false;
    last = t;
    for (let i = 0; i < 4; i++) on = [spring(height, 420, 30, dt / 4), spring(press, press.to ? 520 : 260, press.to ? 34 : 13, dt / 4)].some(Boolean);
    if (!on) { height.now = height.to; press.now = press.to; height.v = press.v = 0; }
    paint();
    raf = on ? requestAnimationFrame(step) : 0;
  }
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };

  return {
    size(px, now) {
      const width = host.clientWidth, jump = now || !height.now || width !== w || still();
      w = width; height.to = px;
      if (jump) { height.now = px; height.v = 0; paint(); } else if (height.now !== px) run();
    },
    /* deep: 꾹 눌렀을 때 꺼지는 깊이(px). 없으면 살짝 닿은 만큼만 */
    push(x, deep = 17) { if (still()) { if (deep > 17) { x0 = x; press.now = press.to = deep; paint(); } return; } x0 = x; press.to = deep; run(); },
    move(x) { if (press.to) { x0 = x; run(); } },
    free() { if (!press.to) return; press.to = 0; if (still()) { press.now = 0; paint(); } else run(); },
    get depth() { return press.now; },
  };
}
