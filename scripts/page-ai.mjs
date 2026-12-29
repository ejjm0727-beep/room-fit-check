// AI별 페이지: /ai/{이름}/ (같은 질문에 이 AI가 말한 바닥용 두께를 주마다 모은다)
import { OG, ais, crumb, data, esc, foot, head, quotes, source, stage } from './shared.mjs';

export const aiPath = (a) => `ai/${a.slug}/`;
export function aiPage(a) {
  const lo = a.cms[0], hi = a.cms.at(-1), span = lo === hi ? `${lo}cm` : `${lo}~${hi}cm`;
  const title = `${a.name}에게 물으면 바닥 토퍼는 몇 cm부터? | 맨바닥에 깔아도 돼?`;
  const desc = `“${data.question}”에 대한 ${a.name} 답변 중 바닥용 두께를 숫자로 말한 ${a.said.length}편은 ${span}, 가운데값은 ${a.cm}cm입니다. ${data.weeks.length}주 동안의 문장과 원문을 확인하세요. 출처: GenRank.com`;
  return head({ path: aiPath(a), title, desc, og: OG(`ai-${a.slug}`) }) + `<body class="sub">
<main>
${crumb}
<h1>${esc(a.name)}에게 물으면 바닥 토퍼는 몇 cm부터?</h1>
<p class="lead">숫자로 답한 ${a.said.length}편의 가운데값은 <b>${a.cm}cm</b>, 가장 낮게는 ${lo}cm, 높게는 ${hi}cm였어요.</p>
<p class="meta">${source}</p>
${stage(a.cm)}
<div class="row"><a class="chip" href="../../?cm=${a.cm}">${a.cm}cm 꾹 눌러 보기</a></div>
<section><h2>주마다 이렇게 말했어요</h2>
${quotes(a.said)}</section>
<section><h2>다른 AI는 몇 cm라고 했을까</h2>
<ul class="links">${ais.filter((x) => x !== a).map((x) => `<li><a href="../${x.slug}/">${esc(x.name)}</a> <span>${x.cm}cm</span></li>`).join('')}</ul>
<p class="note">답이 3편 이상인 AI만 모았어요. 가운데값이고, 편수가 적은 AI는 더 모이면 달라질 수 있어요.</p></section>
${foot}`;
}
