/* 여러 화면이 함께 쓰는 것: 이 기기에만 남기는 값, 화면 1cm의 px, 담아 둔 토퍼, 쇼핑 검색 주소 */
export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; /* 저장이 막힌 브라우저 */ } },
};
/* 맞추기 전에는 기기 종류로 어림한다 */
export const guess = () => {
  if (!matchMedia('(pointer:coarse)').matches) return 37.8;
  return Math.min(screen.width, screen.height) < 600 ? 60.4 : 52;
};
/* 휴대폰·태블릿·모니터의 실제 범위: 1mm에 2.0~7.0px */
export const LOW = 20, HIGH = 70;
export const saved = () => { const v = Number(store.get('ppc')) || 0; return v >= LOW && v <= HIGH ? v : 0; };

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
  add(p) { if (!this.has(p.id)) this.save([...this.all(), { memo: '', ...p }]); },
  remove(id) { this.save(this.all().filter((p) => p.id !== id)); },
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
    b.textContent = on ? '담았어요' : '후보에 담기';
  });
}
export function onPick(after) {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (!b) return;
    const { pick: id, name, min, max } = b.dataset;
    if (picks.has(id)) picks.remove(id); else picks.add({ id, name, min: +min, cm: +max });
    paintPicks(); after?.();
  });
  addEventListener('storage', () => { paintPicks(); after?.(); });
  addEventListener('pageshow', () => { paintPicks(); after?.(); });
}
