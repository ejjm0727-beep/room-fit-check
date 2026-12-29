// 토퍼 답변에서 (1) 이름을 들어 권한 제품과 두께, (2) 맨바닥 최소 두께 안내를 뽑는 규칙.
export const FLOOR_CM = 8; // 2026-12-27 주 답변들의 맨바닥 안내 가운데 가장 낮은 값

export const clean = (raw) => raw
  .replace(/\\~/g, '~').replace(/[∼〜～]/g, '~')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
  .replace(/\]\((?:https?:|\/)[^)]*\)/g, ']')
  .replace(/<br\s*\/?>/gi, ' ');
const plain = (s) => s.replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim();

const CM = /(\d+(?:\.\d+)?)\s*(?:cm)?\s*(?:[~\-–]\s*(\d+(?:\.\d+)?))?\s*(?:cm|㎝|센티(?:미터)?)/gi;
export function thickness(text) {
  const found = [];
  for (const m of text.matchAll(CM)) {
    const lo = +m[1], hi = +(m[2] ?? m[1]);
    const before = text.slice(Math.max(0, m.index - 8), m.index), after = text.slice(m.index + m[0].length, m.index + m[0].length + 4);
    if (hi > 30 || hi < lo || lo < 1) continue;
    if (/[×xX*]\s*$/.test(before) || /^\s*[×xX*]/.test(after)) continue;
    if (/(가로|세로|폭|너비|길이|높이)\s*$/.test(before)) continue;
    if (/\($/.test(before) && /폼|라텍스|솜/.test(before)) continue; // 겹겹이 쌓은 한 층의 두께
    found.push({ lo, hi, quote: m[0], thick: /두께/.test(text.slice(Math.max(0, m.index - 14), m.index + m[0].length + 8)) });
  }
  return found.find((f) => f.thick) ?? found[0] ?? null;
}

const LABEL = /^(특징|추천|용도|장점|단점|소재|구성|가격|관리|기능|활용|착와감|내구성|지지력|안전성|스펙|구조|사용|두께|폼 밀도|세탁|메모리폼|라텍스|솜|침대|바닥|맨바닥|원룸|기존|보관|예산|선호|필요|주의|고려|참고|대략|크기|사이즈|커버|밀도|무게|경도)/;
const KIND = /토퍼|매트|맥시멈|밸런스|슬립/;
function productName(line) {
  let s = line.trim(), m;
  if ((m = s.match(/^[-*•]\s*\[+(.+?)\]+\s*$/))) return plain(m[1].replace(/[[\]]/g, ''));
  if ((m = s.match(/^(?:[-*•]|\d+[.)]|#{2,5}\s*\d*[.)]?)\s*\*\*(.+?)\*\*/))) s = m[1];
  else if (/^- /.test(line) && !/:/.test(line)) s = line.slice(2);
  else return null;
  s = plain(s).split(/\s[—–]\s/).pop().replace(/:$/, '');
  if (LABEL.test(s) || !KIND.test(s) || s.length > 90 || /[?？]|(요|다|세요)\.?$/.test(s)) return null;
  return s;
}

export function products(raw) {
  const out = [];
  let cur = null;
  for (const line of clean(raw).split('\n')) {
    const name = productName(line);
    if (name) {
      cur = { name, body: '' };
      out.push(cur);
      cur.body = plain(line).replace(name, ' ');
    } else if (/^#{1,4}\s|^---/.test(line.trim()) || /선택 (팁|기준|시)|체크포인트|간단히 고르면/.test(line)) cur = null;
    else if (cur) cur.body += '\n' + plain(line);
  }
  const seen = new Set();
  return out.filter((p) => !seen.has(p.name) && seen.add(p.name)).map((p) => {
    const inName = thickness(p.name), t = inName ?? thickness(p.body);
    return { name: p.name, cm: t && [t.lo, t.hi], quote: t && (inName ? p.name : p.body.split('\n').find((l) => l.includes(t.quote))?.trim()), floorNamed: p.name.includes('바닥') };
  });
}

// 맨바닥에서 단독으로 쓸 때의 최소 두께를 숫자로 말한 문장
export function floorGuides(raw) {
  const names = products(raw).map((p) => p.name);
  const out = [];
  for (const line of clean(raw).split('\n').map(plain)) {
    if (names.some((n) => line.includes(n))) continue;
    for (const s of line.split(/(?<=[.!?])\s+/)) {
      const m = s.match(/(?:맨?바닥)(?!재)[^\d]{0,40}?(\d+(?:\.\d+)?)\s*(?:cm)?\s*(?:[~\-–]\s*\d+(?:\.\d+)?)?\s*(?:cm|㎝)(?=[^\d]{0,8}(?:이상|이면|는 돼|정도|가|를|\)|$))/i);
      if (m && +m[1] <= 30 && !/냉기 차단.*침대 위$/.test(s)) out.push({ min: +m[1], quote: s });
    }
  }
  return out;
}
export const isThin = (p) => p.cm && p.cm[1] < FLOOR_CM;
