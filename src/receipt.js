/* 판정 영수증. 빌드(정적 HTML)와 브라우저가 같은 함수로 그린다.
   판정(표)은 GenRank 답변의 두께 기준만 쓴다. 체중과 자세는 그림을 바꾸는 가정이고 판정에는 넣지 않는다. */
import { score, stripHTML, tally } from './votes.js';
const one = (v) => +v.toFixed(1);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* 가정: 보통 체중이 옆으로 누우면 4.4cm 꺼진다고 놓고, 체중은 ±20%, 똑바로 누우면 20% 덜 꺼지게 한다. 실측값이 아니다. */
export const BASE = 4.4;
export const WEIGHTS = { light: ['가벼운 편', '55kg 아래', 0.8], mid: ['보통', '55~75kg', 1], heavy: ['무거운 편', '75kg 위', 1.2] };
export const POSES = { back: ['똑바로', 0.8], side: ['옆으로', 1] };
export const WEIGHT0 = 'mid', POSE0 = 'side';
export const sinkOf = (cm, w = WEIGHT0, pose = POSE0) => Math.min(one(BASE * WEIGHTS[w][2] * POSES[pose][1]), one(cm * 0.9));
export const leftOf = (cm, w, pose) => one(cm - sinkOf(cm, w, pose));

export const range = (p) => (p.min === p.max ? `${p.min}` : `${p.min}~${p.max}`);
export const day = (w) => `${+w.slice(5, 7)}월 ${+w.slice(8)}일 주`;
export const kind = (p, bar) => (p.max < bar ? 'low' : p.min < bar ? 'mixed' : 'ok');
/* 두께만 아는 토퍼. 주소와 저장에는 cm-9처럼 적는다 */
export const ownOf = (id) => { const cm = Number(/^cm-(\d+(?:\.5)?)$/.exec(id ?? '')?.[1]); return cm >= 5 && cm <= 13 ? { slug: `cm-${cm}`, own: true, short: `내 ${cm}cm 토퍼`, min: cm, max: cm } : undefined; };
/* 결과 뒤에 할 일 하나: 떨어졌으면 통과한 토퍼로, 통과했으면 가격을 보러 */
export function nextOf(p, c) {
  if (tally(p.max, c.judges).result !== '통과') return { pass: false, text: `통과한 토퍼 ${c.passes}개 보기`, small: `AI 과반이 ‘돼’라고 한 ${c.bar}cm 이상`, href: `${c.up}?show=pass#thin-title` };
  const q = p.own ? `바닥 토퍼 ${p.max}cm` : p.short.includes('토퍼') ? p.short : `${p.short} 토퍼`;
  return { pass: true, text: '네이버쇼핑에서 가격 보기', small: p.min < p.max ? `${c.bar}cm 이상으로 고르세요` : '적힌 두께가 맞는지 확인하세요', href: `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(q)}` };
}
export const nextHTML = (p, c) => { const x = nextOf(p, c); return `<a class="next" id="act-next" href="${x.href}"${x.pass ? ' target="_blank" rel="noopener"' : ''}><b>${esc(x.text)}</b><small>${x.small}</small></a>`; };
const gapSay = (p, bar) => ({ low: `${one(bar - p.max)}cm 모자라요`, mixed: `${bar}cm 이상을 골라야 해요`, ok: p.min === bar ? '딱 맞아요' : `${one(p.min - bar)}cm 넘어요` })[kind(p, bar)];

export const headHTML = (p, c) => `<p class="r-top"><span>내 방 토퍼 판정 영수증</span><span>측정 주 ${c.latest}</span></p>
<h3 class="r-name">${esc(p.short)}</h3>
<p class="r-stamp ${kind(p, c.bar)}">${score(p.max, c.judges)}<small>${tally(p.max, c.judges).result}</small></p>`;
export function bodyHTML(p, c, w = WEIGHT0, pose = POSE0) {
  const ok = c.cms.filter((x) => x <= p.max).length, n = c.cms.length, d = sinkOf(p.max, w, pose);
  const row = (k, v, more = '') => `<div><dt>${k}</dt><dd>${v}${more ? `<small>${more}</small>` : ''}</dd></div>`;
  return `${stripHTML(p.max, c.judges)}
<dl class="r-rows">
${row('적힌 두께', `<b>${range(p)}cm</b>`, p.min < p.max ? `가장 두꺼운 ${p.max}cm로 계산` : '')}
${row('누우면 남는 높이', `<b>약 ${leftOf(p.max, w, pose)}cm</b>`, `${WEIGHTS[w][0]}(${WEIGHTS[w][1]}), ${POSES[pose][0]} · ${d}cm 꺼진다고 가정`)}
${row('과반이 ‘돼’라는 두께', `<b>${c.bar}cm부터</b>`, gapSay(p, c.bar))}
${row('AI 바닥 기준', `<b>${n}개 중 ${ok}개 통과</b>`)}
${p.own ? '' : row('추천한 AI의 말', `<q>${esc(p.quote)}</q>`, `${esc(p.ai)}, ${day(p.week)} · ${c.weeks}주 중 ${p.count}주에 추천${p.auto ? ' · 자동 분류' : ''}`)}
</dl>
<p class="r-fine">${p.bedToo ? '이름에 ‘침대’도 있어 침대 위에 까는 용도일 수 있어요. ' : ''}눌림은 이해를 돕는 가정이고 실측값이 아니에요. 표에는 넣지 않았어요. 표는 AI가 말한 두께로 셌고, AI가 이 토퍼를 직접 본 것은 아니에요.</p>
<p class="r-fine">출처: <a href="${c.answersUrl}">GenRank.com</a> · 자체 분석, GenRank 공식 결과 아님</p>`;
}
const radio = (name, id, label, small, on) => `<label><input type="radio" name="${name}" value="${id}"${on ? ' checked' : ''}><span>${label}${small ? `<small>${small}</small>` : ''}</span></label>`;
/* more: 상세 보기 버튼의 주소와 글 */
export const receiptHTML = (p, c, more) => `<div class="ask">
<fieldset><legend>체중</legend>${Object.entries(WEIGHTS).map(([id, [a, b]]) => radio('w', id, a, b, id === WEIGHT0)).join('')}</fieldset>
<fieldset><legend>자는 자세</legend>${Object.entries(POSES).map(([id, [a]]) => radio('pose', id, a, '', id === POSE0)).join('')}</fieldset>
</div>
<article class="paper" id="paper" aria-label="판정 영수증">
<header id="r-head">${headHTML(p, c)}</header>
<div class="r-fig" id="r-fig" aria-hidden="true"><i class="r-line full"><em></em></i><i class="r-line bar"><em>과반 통과 ${c.bar}cm</em></i><div class="r-slab" id="r-slab"></div><img id="r-bear" src="${c.up}assets/bear-puzzled.png" alt="" width="408" height="220" loading="lazy"></div>
<div id="r-body">${bodyHTML(p, c)}</div>
</article>
<div id="next">${nextHTML(p, c)}</div>
<div class="bar4" id="actions" role="group" aria-label="다음에 할 일">
<button type="button" id="act-save">비교함에 저장</button><button type="button" id="act-copy">결과 링크 복사</button>
<a id="act-more" href="${more.href}">${more.text}</a><a id="act-source" href="${c.answersUrl}">GenRank.com 원문 근거</a>
</div>
<p class="note" id="act-say" role="status"></p>
<input type="text" id="act-link" readonly aria-label="결과 링크" hidden>`;
