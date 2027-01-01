/* 여러 화면이 함께 쓰는 것: 이 기기에만 남기는 값, 화면 1cm의 px, 담아 둔 토퍼, 쇼핑 검색 주소 */
export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; /* 저장이 막힌 브라우저 */ } },
};
/* 아이폰은 기종마다 1인치 픽셀 수가 정해져 있어 화면 규격으로 바로 맞춘다.
   375×812는 크게 보기를 켠 큰 아이폰과 구별되지 않아 뺐다 */
const IPHONE = { '390x844x3': 460, '393x852x3': 460, '402x874x3': 460, '420x912x3': 460, '428x926x3': 458, '430x932x3': 460, '440x956x3': 460, '414x896x3': 458, '414x896x2': 326, '375x667x2': 326 };
export const iphone = () => {
  if (!/iPhone/.test(navigator.userAgent)) return 0;
  const w = Math.min(screen.width, screen.height), h = Math.max(screen.width, screen.height), ppi = IPHONE[`${w}x${h}x${devicePixelRatio}`];
  return ppi ? ppi / devicePixelRatio / 2.54 : 0;
};
/* 그 밖의 기기는 카드로 맞추기 전까지 종류로 어림한다 */
export const guess = () => {
  if (iphone()) return iphone();
  if (!matchMedia('(pointer:coarse)').matches) return 37.8;
  return Math.min(screen.width, screen.height) < 600 ? 60.4 : 52;
};
/* 휴대폰·태블릿·모니터의 실제 범위: 1mm에 2.0~7.0px */
export const LOW = 20, HIGH = 70;
export const saved = () => { const v = Number(store.get('ppc')) || 0; return v >= LOW && v <= HIGH ? v : 0; };

export const bed = { get: () => { const v = Number(store.get('bed')); return v >= 0.5 && v <= 30 ? v : 0; }, set: (v) => store.set('bed', v) };

/* 최근 본 토퍼 */
export const recent = () => { try { const v = JSON.parse(store.get('recent') || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 5) : []; } catch { return []; } };
export const visit = (slug) => store.set('recent', JSON.stringify([slug, ...recent().filter((x) => x !== slug)].slice(0, 5)));

export const MOST = 5, FULL = `비교함은 ${MOST}개까지예요. 하나를 빼고 넣어 주세요.`;
let memory = null; // 저장이 막혀 있으면 이 화면에서만 기억한다
export const picks = {
  all() {
    if (memory) return memory;
    try {
      const v = JSON.parse(store.get('picks') || '[]');
      return Array.isArray(v) ? v.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string' && p.cm >= 1 && p.cm <= 30) : [];
    } catch { return []; }
  },
  save(list) { memory = store.set('picks', JSON.stringify(list)) ? null : list; },
  has(id) { return this.all().some((p) => p.id === id); },
  /* 꽉 찼으면 넣지 않고 false */
  add(p) { if (this.has(p.id)) return true; if (this.all().length >= MOST) return false; this.save([...this.all(), { memo: '', ...p }]); return true; },
  remove(id) { this.save(this.all().filter((p) => p.id !== id)); },
  /* 새 측정 주가 들어오면 지난번 표를 남겨 두고 이번 표를 적는다 */
  vote(week, count) { this.save(this.all().map((p) => (p.v?.week === week ? p : { ...p, v: { week, yes: count(p.cm), was: p.v ? { week: p.v.week, yes: p.v.yes } : null } }))); },
  memo(id, memo) { this.save(this.all().map((p) => (p.id === id ? { ...p, memo } : p))); },
};
export const shop = {
  naver: (q) => 'https://search.shopping.naver.com/search/all?query=' + encodeURIComponent(q),
  coupang: (q) => 'https://www.coupang.com/np/search?q=' + encodeURIComponent(q),
};
export const toFind = (name) => (name.includes('토퍼') ? name : name + ' 토퍼');
/* 담기 버튼: data-pick(id), data-name, data-min, data-max */
export function paintPicks() {
  document.querySelectorAll('[data-pick]').forEach((b) => {
    const on = picks.has(b.dataset.pick);
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? '비교함에 넣었어요' : '비교함에 넣기';
  });
}
export function onPick(after) {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (!b) return;
    const { pick: id, name, min, max } = b.dataset;
    const full = picks.has(id) ? picks.remove(id) : !picks.add({ id, name, min: +min, cm: +max });
    paintPicks(); after?.();
    if (full) { b.textContent = `${MOST}개가 꽉 찼어요`; setTimeout(paintPicks, 2200); }
  });
  addEventListener('storage', () => { paintPicks(); after?.(); });
  addEventListener('pageshow', () => { paintPicks(); after?.(); });
}
