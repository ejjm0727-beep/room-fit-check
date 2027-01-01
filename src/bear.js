/* 토퍼에 누운 곰돌이. 두께가 얇을수록, 꾹 눌러 바닥이 가까워질수록 괴로워한다 (장식이라 읽어 주지 않는다) */
const RATIO = 220 / 408; // 누운 몸의 높이 / 너비. 땀과 zzz는 이 위로 더 올라간다
/* left: 눌렀을 때 바닥까지 남은 cm. 안 눌렀으면 null */
export const mood = (cm, left = null) => (left === null ? (cm < 7 ? 'cry' : cm < 10 ? 'puzzled' : 'sleep') : left < 3 ? 'cry' : left < 5.6 ? 'puzzled' : 'sleep');

export function setupBear(img, room, topper, texts) {
  const src = (m) => `assets/bear-${m}.png`;
  let w = 0, front = false;
  /* 나머지 표정은 첫 화면이 다 뜬 뒤에 받아 둔다 */
  const rest = () => ['cry', 'puzzled', 'sleep'].forEach((m) => { new Image().src = src(m); });
  if (document.readyState === 'complete') rest(); else addEventListener('load', rest, { once: true });
  return {
    pose(m) { if (img.dataset.pose !== m) { img.dataset.pose = m; img.src = src(m); } },
    /* 글자와 토퍼 윗면 사이에 자리가 있으면 위에, 없으면 토퍼 앞면의 아래층 이음선에 눕힌다 */
    place(height) {
      const full = room.clientWidth, floor = room.getBoundingClientRect().bottom - topper.getBoundingClientRect().bottom;
      const top = room.clientHeight - floor - height, wide = full >= 700, text = full >= 1000 && !room.classList.contains('vote') ? 0 : Math.max(...texts().map((e) => e.getBoundingClientRect().bottom)) - room.getBoundingClientRect().top;
      const want = wide ? 230 : Math.min(152, full * 0.39), tall = img.dataset.pose === 'puzzled' ? RATIO : 262 / 408;
      const fit = (top - text - 2) / tall;
      front = fit < (room.classList.contains('vote') ? 48 : want * 0.72); // 투표 화면에서는 작아져도 토퍼 위에 눕는다
       w = front ? want * 0.86 : Math.min(want, fit);
      const lid = Math.min(height * 0.27, 92);
      img.style.width = w + 'px'; img.style.left = (full - w) / 2 - (wide ? 0 : 6) + 'px';
      img.style.bottom = (front ? Math.min(floor + (height - lid) * 0.48 - 3, room.clientHeight - text - 10 - w * tall) : floor + height - 6) + 'px';
      img.classList.toggle('front', front); img.hidden = false;
    },
    /* 눌린 만큼 같이 내려간다 */
    sink(px) { img.style.transform = px > 0.3 ? `translateY(${(front ? px * 0.48 : px).toFixed(1)}px)` : ''; },
  };
}
