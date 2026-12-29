// 새 측정 주의 답변을 규칙으로 읽어 data/topper.json에 더한다. 사람이 읽은 주와 구별되게 auto 표시를 남긴다.
import { createHash } from 'node:crypto';
import { clean, floorGuides, products } from './topper.mjs';

export const MODEL = {
  C: ['claude-', 'Claude'], G: ['gemini-', 'Gemini'], O: ['gpt-', 'GPT'], A: ['google-ai-overview', 'Google AI Overviews'],
  I: ['google-ai-mode', 'Google AI Mode'], T: ['naver-ai-mode', 'Naver AI Tab'], B: ['naver-ai-overview', 'Naver AI Briefing'], P: ['bing-copilot', 'Bing Copilot'],
};
export const norm = (s) => clean(s).replace(/\*\*/g, '').replace(/\\([()\-])/g, '$1').replace(/\s+/g, ' ');
const aiName = (id) => { const m = id.split('/').pop(); return Object.values(MODEL).find(([p]) => m.startsWith(p))?.[1] ?? m; };
// 화면의 슬라이더가 보여 주는 범위. 밖의 값은 대개 한 층의 두께나 제품 이름이 아닌 문장이라 넣지 않는다.
export const MIN = 5, MAX = 13;
const inside = (lo, hi = lo) => lo >= MIN && hi <= MAX;
// 원문에서 그대로 잘라 낸 한 토막. 숫자(at)가 꼭 들어가게 자르고, 말줄임표를 붙이지 않아 원문과 글자 그대로 대조된다.
const cut = (raw, at) => {
  const s = raw.replace(/^[-*•\s]+/, '').trim();
  if (s.length <= 70) return s;
  const n = Math.max(0, s.search(at)), from = n < 46 ? 0 : s.indexOf(' ', n - 46) + 1, end = s.indexOf(' ', Math.min(s.length, n + 18));
  return s.slice(from, end < 0 ? s.length : end);
};
const number = (cm) => new RegExp(`(?<![~\\-–.\\d]\\s?)${String(cm).replace('.', '\\.')}\\s*(?:cm|㎝|센티|[~\\-–])`, 'i');
// "[3] [상품명]" 꼴의 출처 목록은 다른 제품의 이름이라 안내나 두께로 읽지 않는다.
const listed = (q) => /^\s*\[\d+\]/.test(q);
// 같은 답변의 entities에서 이 제품의 GenRank 페이지 이름을 찾는다. 없으면 질문 페이지로만 잇는다.
const key = (s) => s.replace(/[\s\-]/g, '').toLowerCase();
const entityOf = (r, name) => (r.entities ?? []).filter((e) => e.slug && key(e.name).length > 5 && (key(name).includes(key(e.name)) || key(e.name).includes(key(name)))).sort((a, b) => b.name.length - a.name.length)[0]?.slug;
const shortName = (n) => { let out = ''; for (const w of n.split(' ')) { if (out && (out + ' ' + w).length > 16) break; out += (out ? ' ' : '') + w; } return out; };

export function addWeek(old, result) {
  const week = result.week_start;
  if (!/^\d{4}-\d\d-\d\d$/.test(week ?? '')) throw new Error('측정 주를 읽지 못했습니다.');
  if (old.weeks.some((w) => w.week === week)) return old;
  const answers = (result.responses ?? []).filter((r) => r.response_text?.trim());
  if (!answers.length) throw new Error(`${week} 주에 답변이 없습니다.`);
  const data = structuredClone(old), skipped = [];
  for (const r of answers) {
    const ai = aiName(r.model_id), text = norm(r.response_text);
    const low = floorGuides(r.response_text).filter((g) => inside(g.min) && !listed(g.quote)).sort((a, b) => a.min - b.min)[0];
    if (low) {
      const quote = cut(norm(low.quote), number(low.min));
      if (text.includes(quote)) data.guides.push({ week, ai, cm: low.min, quote, auto: true }); else skipped.push(`안내 대조 실패: ${ai}`);
    }
    for (const p of products(r.response_text)) {
      if (!p.floorNamed) continue;
      const name = norm(p.name).split(' — ')[0].trim();
      let known = data.products.find((x) => name.startsWith(x.name) || x.name.startsWith(name) && name.length > 12);
      const cm = p.cm && !(listed(p.quote) && !p.quote.includes(p.name)) ? p.cm : null;
      if (!known && !cm) continue; // 처음 보는 제품은 두께가 적혀 있을 때만 넣는다
      if (cm && !inside(...cm)) { skipped.push(`두께 ${cm.join('~')}cm: ${name}`); continue; }
      const quote = cm ? cut(norm(p.quote), number(cm[0])) : name;
      if (!text.includes(name) || !text.includes(quote)) { skipped.push(`제품 대조 실패: ${name}`); continue; }
      if (!known) data.products.push(known = { slug: 'p-' + createHash('sha1').update(name).digest('hex').slice(0, 8), entity: entityOf(r, name), short: shortName(name), name, min: cm[0], max: cm[1], bedToo: name.includes('침대'), auto: true, seen: [] });
      if (!known.seen.some((s) => s.week === week)) known.seen.push({ week, ai, quote, auto: true });
    }
  }
  data.weeks.push({ week, answers: answers.length });
  const late = (a, b) => b.week.localeCompare(a.week);
  data.weeks.sort(late); data.guides.sort(late); data.products.forEach((p) => p.seen.sort(late));
  data.latestWeek = data.weeks[0].week; data.firstWeek = data.weeks.at(-1).week;
  data.totalAnswers = data.weeks.reduce((n, w) => n + w.answers, 0);
  if (skipped.length) console.log('넣지 않은 것\n ' + skipped.join('\n '));
  return data;
}
