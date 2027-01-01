/* AI 투표. 빌드(정적 HTML)와 브라우저가 같은 함수로 센다.
   judges: 바닥용 최소 두께를 숫자로 3편 이상 말한 AI. cm은 그 AI가 말한 값의 가운데값이다.
   토퍼의 적힌 두께가 그 값 이상이면 ‘돼’. AI가 그 제품을 직접 심사한 것이 아니다. */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const WORD = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟'];
export const word = (n) => WORD[n] ?? `${n}곳`;
export const tally = (cm, judges) => { const yes = judges.filter((j) => j.cm <= cm).length; return { yes, no: judges.length - yes, result: yes * 2 > judges.length ? '통과' : yes * 2 === judges.length ? '동점' : '탈락' }; };
export const score = (cm, judges) => { const t = tally(cm, judges); return `${t.yes} 대 ${t.no}`; };
/* 과반이 ‘돼’라고 하는 가장 얇은 두께 */
export const passLine = (judges) => judges.map((j) => j.cm).sort((a, b) => a - b)[Math.floor(judges.length / 2)];
export const face = (cm, judges) => { const r = tally(cm, judges); return r.result === '통과' ? 'sleep' : r.yes * 4 < judges.length ? 'cry' : 'puzzled'; };
/* 고른 토퍼에서 가장 먼저 알릴 사실 한 줄 */
export function factOf(p, c) {
  const t = tally(p.max, c.judges), only = t.yes ? `${word(t.yes)}뿐` : '없어요';
  if (p.own) return `${c.bar}cm부터 과반이 ‘돼’라고 해요`;
  const often = p.count === c.weeks ? `${c.weeks}주 내내 추천` : `${c.weeks}주 중 ${p.count}주 추천`;
  if (!t.no) return `${often}, 모두 ‘돼’`;
  return t.result === '탈락' ? `${often}됐는데, ‘돼’는 ${only}` : `${often}, ‘돼’도 ${word(t.yes)}`;
}
/* 팻말. 누르면 그 AI가 실제로 쓴 문장이 나온다 */
export const boardHTML = (cm, judges) => judges.map((j, i) => { const yes = j.cm <= cm; return `<button type="button" class="v ${yes ? 'yes' : 'no'}" data-ai="${j.slug}" style="--i:${i}" aria-expanded="false" aria-label="${esc(j.name)}: ${yes ? '돼' : '안 돼'}. ${j.cm}cm부터, 답변 ${j.n}편. 근거 문장 보기"><span class="board"><b>${yes ? '돼' : '안 돼'}</b><em>${esc(j.name)}</em><small>${j.cm}cm<u>부터</u><br>${j.n}편</small></span><i></i></button>`; }).join('');
/* 영수증과 두께 페이지에 찍는 작은 표 */
export const stripHTML = (cm, judges) => `<ul class="strip" aria-label="AI별 판정">${judges.map((j) => `<li class="${j.cm <= cm ? 'yes' : 'no'}"><b>${j.cm <= cm ? '돼' : '안 돼'}</b><span>${esc(j.name)}</span><small>${j.cm}cm부터</small></li>`).join('')}</ul>`;
