// 두께별 페이지: /thickness/5cm/ ~ /thickness/13cm/ (제목, 설명, 공유 그림, canonical을 두께마다 따로 단다)
import { stripHTML } from '../src/votes.js';
import { CMS, OG, judges, score, tally, crumb, data, foot, guides, head, list, n, products, quotes, shops, source, stage } from './shared.mjs';

export const thicknessPath = (c) => `thickness/${c}cm/`;
export function thicknessPage(c) {
  const ok = guides.filter((g) => g.cm <= c), no = guides.filter((g) => g.cm > c), same = products.filter((p) => p.max > c - 1 && p.max <= c), t = `${c}cm 토퍼, 맨바닥에 깔아도 돼? | AI 투표 ${score(c, judges)} ${tally(c, judges).result}`;
  const d = `${c}cm 토퍼를 자취방 바닥에 깔아도 될까? AI 투표는 ${score(c, judges)}, AI 바닥 기준 ${n}개 중 ${ok.length}개를 통과합니다. 통과한 답과 못 넘은 답을 원문으로 확인하세요. 출처: GenRank.com`;
  return head({ path: `thickness/${c}cm/`, title: t, desc: d, og: OG(`${c}cm`) }) + `<body class="sub">
<main>
${crumb}
<h1>${c}cm 토퍼, 맨바닥에 깔아도 돼?</h1>
<p class="lead">AI 투표 <b>${score(c, judges)}</b>, ${tally(c, judges).result}. AI 바닥 기준 ${n}개 중 ${ok.length}개를 통과해요.</p>
${stripHTML(c, judges)}
<p class="meta">${source}</p>
${stage(c)}
<div class="row"><a class="chip main" href="../../?t=cm-${c}">내 ${c}cm 토퍼 영수증 받기</a><a class="chip" href="../../?cm=${c}">실물로 보기</a></div>
<section><h2>${c}cm로 통과하는 기준 ${ok.length}개</h2>
${ok.length ? quotes(ok.slice(0, 5)) : '<p>없어요.</p>'}
${ok.length > 5 ? `<details><summary>나머지 ${ok.length - 5}개 펼치기</summary>${quotes(ok.slice(5))}</details>` : ''}</section>
<section><h2>${c}cm로 못 넘는 기준 ${no.length}개</h2>
${no.length ? quotes(no.slice(0, 5)) : '<p>없어요. 10주 동안의 기준을 모두 통과해요.</p>'.replace('10주', `${data.weeks.length}주`)}
${no.length > 5 ? `<details><summary>나머지 ${no.length - 5}개 펼치기</summary>${quotes(no.slice(5))}</details>` : ''}</section>
<section><h2>이 두께로 추천된 제품</h2>
${same.length ? list(same) : `<p>이름에 ‘바닥’이 있는 추천 가운데 ${c}cm짜리는 없었어요.</p>`}
${shops(`바닥 토퍼 ${c}cm`)}
<p class="chips">${CMS.map((x) => (x === c ? `<span aria-current="page">${x}cm</span>` : `<a href="../${x}cm/">${x}cm</a>`)).join('')}</p></section>
${foot}`;
}
