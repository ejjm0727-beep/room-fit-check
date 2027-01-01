// 정적 사이트를 만든다. data/topper.json만 읽고 API도 키도 쓰지 않는다.
// 제품·두께·AI별 주소는 page-product.mjs, page-thickness.mjs, page-ai.mjs가 만든다.
import { copyFile, cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { brief, byThick, first, judges, score, tally, anyAi, json, receiptData, CMS, ais, answersUrl, anyAuto, at, bar, came, current, data, enough, esc, firstWeek, gap, gone, guideRow, guides, head, highAi, latestWeek, lowAi, lowSay, met, mixed, n, names, nowList, pages, past, prevList, prevWeek, products, range, rest, rows, share, shop, shortWeek, site, source, stay, thin, totalAnswers, url, weekly } from './shared.mjs';
import { ownOf, receiptHTML } from '../src/receipt.js';
import { boardHTML, factOf, word } from '../src/votes.js';
import { productPage, productPath } from './page-product.mjs';
import { thicknessPage, thicknessPath } from './page-thickness.mjs';
import { aiPage, aiPath } from './page-ai.mjs';

const top = brief(first), every = top.count === data.weeks.length, often = every ? `${data.weeks.length}주 내내` : `${data.weeks.length}주 중 ${top.count}주`, vote = tally(top.max, judges), voters = word(judges.length);
const title = '맨바닥에 깔아도 돼? | 폰을 이불 옆에 세워 보는 자취방 바닥 기준선';
const desc = `내일 살 자취방 토퍼, 사기 전에 폰을 지금 이불 옆에 세워 보세요. 화면에 실물 크기로 그은 ${bar}cm 바닥 기준선까지 몇 cm 모자란지 바로 보여요. 기준선은 AI ${voters}의 답변에서 셌어요. ${often} 추천된 ${top.short} ${range(first)}cm도 투표는 ${score(top.max, judges)}. 출처: GenRank.com`;
const c = receiptData(''), sorted = [...products].sort(byThick), shown = Math.min(13, Math.max(5, first.max)), src = data.data_source;
const option = (p) => `<option value="${p.slug}">${esc(p.short)}${p.short.includes(`${range(p)}cm`) ? '' : ` ${range(p)}cm`}</option>`;
const picker = anyAi[0], quiet = picker && picker.said < Math.max(...anyAi.map((a) => a.said)) / 2;
const kst = (t) => { const d = new Date(+new Date(t) + 9 * 36e5).toISOString(); return `${d.slice(0, 10)} ${d.slice(11, 16)} (한국 시간)`; };
const fold = (id, h, body) => `<section class="folded" id="${id}"><details class="fold"><summary><h2>${h}</h2></summary>
${body}
</details></section>`;
const html = head({ path: '', title, desc }) + `<body>
<div class="room vote line bed" id="room">
<div class="wood"></div>
<div class="votes" id="votes" role="group" aria-label="AI ${voters}의 판정">${boardHTML(top.max, judges)}</div>
<div class="topper" id="topper"><div class="edge" id="edge"></div></div>
<img class="bear" id="bear" src="assets/bear-puzzled.png" data-pose="puzzled" alt="" aria-hidden="true" width="408" height="220" hidden>
<div class="wall" id="wall">
<header id="head">
<h1>맨바닥에 깔아도 돼?</h1>
<p id="intro">내일 살 자취방 토퍼, 지금 이불부터 대 보세요</p>
</header>
<button type="button" id="mode">AI 투표</button>
<div class="controls">
<select id="choose" aria-label="세워 볼 것 고르기"><option value="bed" selected>내 이불</option><optgroup label="AI가 추천한 바닥 토퍼">${sorted.map(option).join('')}</optgroup><optgroup label="두께만 알아요">${CMS.map((x) => ownOf(`cm-${x}`)).map((p) => `<option value="${p.slug}">${p.short}</option>`).join('')}</optgroup></select>
<input id="range" class="tool" type="range" min="5" max="13" step="0.5" value="${shown}" aria-label="토퍼 두께(cm)">
<button type="button" class="tool" id="fit-open">카드 보정</button><button type="button" class="tool" id="gauge-open">내 이불 두께 재기</button><button type="button" id="press">${bar}cm 넘는 토퍼</button>
</div>
<div class="reach" id="reach"><p role="status"><span id="reach-who">3cm 이불이라면</span><b id="reach-gap">${bar > 3 ? `${bar - 3}cm 모자라요` : '기준선을 넘었어요'}</b></p><button type="button" id="why9"><b>왜 ${bar}cm?</b> AI ${voters} 중 ${word(judges.filter((j) => j.cm <= bar).length)}이 ‘돼’</button>
<p class="scale-row"><span id="scale-line">어림 크기</span><button type="button" id="fit-line">카드로 실물 맞추기</button><span id="line-out">푹신함은 빼고 높이만</span></p></div>
<div class="score" id="score"><p role="status"><b id="tally">${score(top.max, judges)}</b><span class="mark ${vote.result === '통과' ? 'ok' : 'low'}" id="mark">${vote.result}</span></p><a class="find" id="find" href="#odd"><span id="fact">${factOf(top, c)}</span></a></div>
<div class="tag">
<p class="cm num"><span id="cm">${shown}</span><small>cm</small></p>
<p class="aside"><span id="scale">어림 크기</span><span class="hint">윗면을 끌어 보세요</span><span class="over" id="over" hidden></span></p>
<p class="said" id="said">AI 바닥 기준 ${n}개 중 <b>${met(shown)}개</b> 통과</p>
<p class="src"><span>출처: <a href="${url}">GenRank.com</a></span><span class="week">측정 주 ${shortWeek(firstWeek)}~${shortWeek(latestWeek)}</span><i></i><span class="own">자체 분석, GenRank 공식 결과 아님</span><a href="${answersUrl}">원문 보기</a></p>
<div class="feel" id="feel" role="status" hidden><p id="feel-say"></p><p id="feel-ai"></p><p class="fine">참고용 체감 표현이에요. <span id="feel-deep">4.4</span>cm 꺼진다고 가정한 그림이고, 압축률 실측값이 아니에요. 출처: GenRank.com, 자체 분석</p></div>
</div>
</div>
<div class="why" id="why" role="region" aria-live="polite" aria-label="AI가 쓴 문장" hidden></div>
<ul class="ruler" aria-hidden="true">${Array.from({ length: 13 }, (_, i) => `<li style="--n:${i + 1}"><span>${i + 1}</span></li>`).join('')}</ul>
<p class="stand" id="stand"><span class="on-phone">폰을 바닥에 세우고, 손잡이를 이불 윗면에 맞추세요</span><span class="on-desk">손잡이를 끌어 지금 이불 높이에 맞추세요</span></p>
<div class="goal" id="line" hidden><span>맨바닥 기준선 ${bar}cm</span></div>
<div class="m-grip" id="bed-grip" hidden><input type="range" id="bed-range" min="0.5" max="13" step="0.1" value="3" aria-label="내 이불 높이(cm)"></div>
<p class="now" id="now" hidden><span id="now-say"></span></p>
</div>

<div class="measure fit" id="fit" role="dialog" aria-modal="true" aria-labelledby="fit-text" hidden>
<div class="m-area" id="fit-area">
<div class="m-fill" id="card"><i class="m-touch" id="card-edge"></i></div>
<svg class="m-ruler" id="fit-ruler" width="48" aria-hidden="true"></svg>
<div class="m-top"><h2 id="fit-text">신용카드로 실물 맞추기</h2><p class="m-how" id="fit-how" role="status"></p>
<div class="m-read" id="fit-read"><button type="button" id="fit-less" aria-label="선 0.1mm 내리기">−0.1</button><p class="m-num num"><b id="fit-num"></b><small>mm</small></p><button type="button" id="fit-more" aria-label="선 0.1mm 올리기">+0.1</button></div>
<p class="m-live" id="fit-live"></p></div>
<button type="button" class="m-x" id="fit-cancel" aria-label="닫기"></button>
<div class="m-grip" id="fit-grip"><input type="range" id="fit-range" step="0.5" aria-label="위쪽 선 높이"></div>
</div>
<div class="m-base" id="fit-base"><button type="button" class="m-go" id="fit-save">맞춤 완료</button><button type="button" class="m-link" id="fit-turn"></button><button type="button" class="m-link" id="fit-reset">초기화</button></div>
</div>

<div class="measure gauge" id="gauge" role="dialog" aria-modal="true" aria-labelledby="gauge-title" hidden>
<div class="m-area" id="gauge-body">
<div class="m-fill" id="gauge-mat"></div>
<div class="m-bar" id="gauge-bar"><span id="gauge-bar-say"></span></div>
<img class="m-bear" id="gauge-bear" src="assets/bear-cry.png" alt="" aria-hidden="true" width="403" height="210">
<p class="m-tip" id="gauge-tip">폰을 세운 채 이불 모서리를 살짝 들어 검은 선에 대세요</p>
<svg class="m-ruler" id="gauge-ruler" width="48" aria-hidden="true"></svg>
<div class="m-top"><h2 id="gauge-title">내 이불 두께 재기</h2><p class="m-how">밑면은 검은 선, 윗면은 분홍 선에 맞추세요</p>
<div class="m-read" id="gauge-read"><button type="button" id="gauge-less" aria-label="선 0.1cm 내리기">−0.1</button><p class="m-num num"><b id="gauge-cm"></b><small>cm</small></p><button type="button" id="gauge-more" aria-label="선 0.1cm 올리기">+0.1</button></div>
<p class="m-live" id="gauge-say" role="status"></p></div>
<button type="button" class="m-x" id="gauge-close" aria-label="닫기"></button>
<div class="m-grip" id="gauge-grip"><input type="range" id="gauge-range" min="0.5" step="0.1" aria-label="내 이불 두께(cm)"></div>
</div>
<div class="m-base"><button type="button" class="m-go" id="gauge-save">이 두께로 비교하기</button><button type="button" class="m-link" id="gauge-reset">초기화</button></div>
</div>

<div class="compare" id="compare" role="dialog" aria-modal="true" aria-labelledby="compare-title" hidden>
<div class="compare-top"><div><h2 id="compare-title">겹쳐 비교</h2><p><span id="compare-scale"></span> · <span id="compare-say"></span></p></div><button type="button" id="compare-close">닫기</button></div>
<div class="compare-body" id="compare-body"><ul class="stack" id="stack"></ul></div>
</div>

<main>
<section id="receipt">
<h2 tabindex="-1" id="receipt-title">판정 영수증</h2>
${receiptHTML(brief(first), c, { href: `products/${first.slug}/`, text: '제품 상세 보기' })}
</section>

<section id="odd">
<h2><span class="nb">${often} 추천된 바닥 토퍼,</span> <span class="nb">두께 투표는 ${score(top.max, judges)}</span></h2>
<p>이름에 ‘바닥’이 든 추천 토퍼 ${products.length}개 가운데 ${every && products.filter((p) => brief(p).count === data.weeks.length).length === 1 ? '한 주도 빠지지 않은 건 하나뿐이에요' : '가장 자주 나온 토퍼예요'}. <a href="products/${first.slug}/">${esc(top.short)}</a>, ${range(first)}cm. 그런데 AI ${voters} 중 ${vote.no ? word(vote.no) : '아무도 없음'}은 바닥에 깔려면 더 두꺼워야 한다고 말했어요.</p>
<ol class="weeks" aria-label="주마다 추천됐는지">${[...data.weeks].reverse().map(({ week }) => { const on = first.seen.some((x) => x.week === week); return `<li class="${on ? 'on' : ''}"><span>${+week.slice(5, 7)}.${+week.slice(8)}</span><b>${on ? '추천' : '없음'}</b></li>`; }).join('')}</ol>
<h3>${quiet ? '토퍼를 골라 준 AI와 두께를 말해 준 AI가 달랐어요' : 'AI마다 알려 준 토퍼와 두께'}</h3>
<p>${quiet ? `바닥 토퍼를 가장 많이 알려 준 ${picker.name}은 ${data.weeks.length}주 동안 바닥 두께를 ${picker.said ? `${picker.said}편에서만` : '한 번도'} 숫자로 말${picker.said ? '했어요' : '하지 않았어요'}. 한 곳에만 물으면 토퍼와 기준을 나란히 놓고 보기 어려워요.` : `${data.weeks.length}주 동안 모은 답변을 나란히 놓았어요.`}</p>
<table class="split"><thead><tr><th scope="col">AI</th><th scope="col">알려 준 바닥 토퍼</th><th scope="col">두께를 말한 답</th></tr></thead><tbody>${anyAi.map((a) => `<tr><th scope="row">${esc(a.name)}</th><td><i style="--v:${a.gave / Math.max(...anyAi.map((x) => x.gave))}"></i><b>${a.gave}개</b></td><td><i style="--v:${a.said / Math.max(...anyAi.map((x) => x.said))}"></i><b>${a.said}편</b></td></tr>`).join('')}</tbody></table>
<p class="note tiny">이름에 ‘바닥’이 있고 두께가 적힌 토퍼만 셌어요. 0개라고 토퍼를 추천하지 않은 것은 아니에요. ${first.bedToo ? `${esc(top.short)}은 이름에 ‘침대’도 있어 침대 위에 까는 용도일 수 있어요. ` : ''}${source} · 측정 주 ${firstWeek}~${latestWeek} · 자체 분석, GenRank 공식 결과 아님</p>
</section>

<section id="mine">
<h2 tabindex="-1">내 방 후보 비교함 <small id="picks-count">0/5</small></h2>
<p id="picks-none">후보를 5개까지 저장해 두세요. 월요일마다 새 답변이 들어오면 ‘돼’ 표가 늘었는지 줄었는지 첫 화면에서 알려 드려요.</p>
<ul class="rows picks" id="picks"></ul>
<button type="button" class="wide" id="compare-open" disabled>2개 이상 넣으면 겹쳐 볼 수 있어요</button>
<div id="recent-box" hidden><h3>최근 본 토퍼</h3><div class="chips" id="recent"></div></div>
<details class="own-box"><summary>목록에 없는 토퍼 직접 적기</summary>
<form class="own-form" id="own"><label>상품 이름<input type="text" id="own-name" maxlength="40" autocomplete="off" placeholder="보고 있는 토퍼"></label>
<label>두께<select id="own-cm">${Array.from({ length: 17 }, (_, i) => 5 + i / 2).map((c) => `<option value="${c}"${c === 8 ? ' selected' : ''}>${c}cm</option>`).join('')}</select></label><button type="submit">비교함에 넣기</button><p class="note" id="own-say" role="status"></p></form></details>
<p class="note"><span id="fit-saved">카드로 맞춘 값도 이 브라우저에 저장돼요.</span> 비교함과 메모는 이 브라우저에만 남고 어디로도 보내지 않아요.</p>
</section>

<section>
<h2 id="thin-title"><span class="nb">이름엔 ‘바닥’인데,</span> <span class="nb">${products.length}개 중 ${thin.length}개(${share}%)는 탈락</span></h2>
<p>${data.weeks.length}주 동안 AI가 추천한 토퍼 가운데 이름에 ‘바닥’이 있고 두께가 적힌 것만 셌어요. AI 과반이 ‘돼’라고 하는 ${bar}cm보다 얇으면 탈락이에요. ${thin.length}개 중 ${thin.filter((p) => p.bedToo).length}개는 이름에 ‘침대’도 함께 있어 침대 위에 까는 용도일 수 있어요.</p>
<form class="filter" id="filter" role="search"><label>토퍼 이름<input type="text" id="filter-q" autocomplete="off" maxlength="30" placeholder="이름으로 찾기"></label>
<label>두께<select id="filter-t"><option value="">모두</option><option value="low">${bar}cm 미달</option><option value="ok">${bar}cm 이상</option><option value="10">10cm 이상</option></select></label></form>
<div class="list" id="list" data-state="ok">
<div class="state state-empty" id="filter-empty" data-state="empty" role="status" hidden><strong>조건에 맞는 토퍼가 없어요</strong><p>이름을 짧게 적거나 두께를 ‘모두’로 바꿔 보세요.</p><button type="button" id="filter-reset">조건 초기화</button></div>
<details id="thin" open><summary>${bar}cm 선에 못 미치는 ${thin.length}개</summary>
<ul class="rows tops">
${rows(thin)}
</ul></details>
<h3 id="rest-title">${bar}cm 선을 넘거나 딱 맞는 ${rest.length - mixed.length}개${mixed.length ? `, 두께를 고르는 ${mixed.length}개` : ''}</h3>
<ul class="rows tops">
${rows(rest)}
</ul>
</div>
<p class="note tiny">${source} · 자체 분석, GenRank 공식 결과 아님 · 품질·판매 순위 아님. 두께는 AI 답변에 적힌 값이라 상품 페이지와 다를 수 있어요.</p>
</section>

<section>
<h2 id="ai-title">${gap ? `AI마다 말이 달라요&nbsp;· <span class="nb">${lowAi.name}&nbsp;${lowAi.cm}cm vs ${highAi.name}&nbsp;${highAi.cm}cm</span>` : 'AI마다 말한 바닥용 두께'}</h2>
<p>${gap ? `똑같이 “${esc(data.question)}”라고 물었는데 ${gap}cm나 차이 나요. 기둥은 실제 크기예요.` : '아래 기둥은 실제 크기예요.'}</p>
<div class="ais" id="ais">${ais.map((a) => `<button type="button" data-cm="${a.cm}" style="--h:${a.cm}" aria-label="${esc(a.name)} ${a.cm}cm, 실물로 보기"><b>${a.cm}<small>cm</small></b><span>${esc(a.name)}</span><small>${a.said.length}편</small></button>`).join('')}</div>
<p class="chips">${ais.map((a) => `<a href="ai/${a.slug}/">${esc(a.name)} 답변</a>`).join('')}</p>
<p class="note">${data.weeks.length}주 동안 숫자로 답한 것이 3편 이상인 AI의 가운데값이에요. 편수가 적은 AI는 더 모이면 달라질 수 있어요. ${source} · 측정 주 ${firstWeek}~${latestWeek} · 자체 분석, GenRank 공식 결과 아님</p>
</section>

<section id="change">
<h2>지난주와 달라진 추천</h2>
<p id="since" hidden></p>
<p>이름에 ‘바닥’이 있고 두께를 아는 추천이 ${prevList.length}개에서 ${nowList.length}개가 됐어요.</p>
<dl class="diff">
<dt>지난주엔 없던 ${came.length}개</dt><dd>${names(came)}</dd>
<dt>이번 주엔 빠진 ${gone.length}개</dt><dd>${names(gone)}</dd>
<dt>그대로인 ${stay.length}개</dt><dd>${names(stay)}</dd>
<dt>AI가 말한 가장 낮은 바닥용 두께</dt><dd>${lowSay}</dd>
</dl>
<button type="button" class="wide" id="remind">다음 월요일 갱신 알림 받기(.ics)</button>
<p class="note" id="reminded" role="status">GenRank 측정이 일요일에 끝나면 월요일 오전에 이 페이지도 새 주로 바뀌어요.</p>
<p class="note tiny">${prevWeek} 주와 ${latestWeek} 주 비교 · ${source} · 자체 분석, GenRank 공식 결과 아님</p>
</section>

<div class="folds">
${fold('bed', '내 이불 두께 재기', `<p class="sub-line">가로·세로 크기가 아니라, 바닥에 깐 이불·요 옆면 높이(cm)만 재요.</p>
<p id="bed-say">AI가 말한 바닥용 두께까지 몇 cm 모자란지 바로 알 수 있어요.</p>
<div class="row"><button type="button" id="gauge-again">내 이불 두께 재기</button><button type="button" id="bed-share" hidden>결과 카드 저장·공유</button></div>
<img class="bed-card" id="bed-card" alt="" width="1080" height="1350" hidden>
<p class="note" id="bed-note" role="status">잰 값은 이 브라우저에만 저장돼요.</p>`)}
${fold('extra', `<span id="find-cm">${shown}</span>cm 바닥 토퍼 찾아보기`, `<div class="row shops"><a id="naver" href="${shop.naver('바닥 토퍼 ' + shown + 'cm')}" target="_blank" rel="noopener">네이버쇼핑에서 검색</a><a id="coupang" href="${shop.coupang('바닥 토퍼 ' + shown + 'cm')}" target="_blank" rel="noopener">쿠팡에서 검색</a></div>
<p class="note">위에서 고른 두께를 검색어로 넘겨요. 광고나 제휴 링크가 아니고, 검색 결과는 GenRank 자료와 관계없어요.</p>
<div class="memo"><p id="memo">맨바닥에 깔 토퍼, ${shown}cm로 봄. AI 바닥 기준 ${n}개 중 ${met(shown)}개 통과.</p>
<div class="row"><button type="button" id="copy">쪽지 복사하기</button><button type="button" id="mute" aria-pressed="true">소리 켜짐</button></div>
<p class="note" id="copied" role="status"></p></div>
<p class="note">폰 아래쪽 테두리만큼 토퍼가 바닥에서 떠 보여요. 자로 잴 때는 토퍼가 마루에 닿는 선부터 재세요.</p>
<noscript><p class="note">두께를 바꾸려면 자바스크립트가 필요해요. 아래 답변과 원문 링크는 그대로 볼 수 있어요.</p></noscript>`)}
${fold('guides', 'AI는 바닥용을 몇 cm부터라고 했을까요', `<p>이번 주에는 AI ${data.weeks[0].answers}곳 중 ${current.length}곳이 숫자로 말했어요.${weekly === null ? '' : ` 가장 낮은 기준은 ${weekly}cm예요.`}</p>
<ul class="rows">
${current.map(guideRow).join('\n')}
</ul>
<p>지난 주까지 넓히면 기준은 ${Math.min(...guides.map((g) => g.cm))}cm부터 ${Math.max(...guides.map((g) => g.cm))}cm까지 갈려요. 7cm는 ${met(7)}편, 8cm는 ${met(8)}편, 10cm는 ${met(10)}편의 기준을 통과해요.${enough < 13 ? ` ${enough}cm를 넘겨 더 두꺼워도 통과하는 기준은 ${n - met(enough)}편만 늘어요.` : ''}</p>
<details><summary>지난 ${data.weeks.length - 1}주 안내 ${past.length}편 펼치기</summary>
<p class="note">GenRank.com 질문 페이지에는 이번 주 답변만 나와요. 아래 문장은 GenRank API로 받은 그 주의 원문에서 옮겼어요.</p>
<ul class="rows">
${past.map(guideRow).join('\n')}
</ul></details>
<p class="note tiny">${source} · 자체 분석, GenRank 공식 결과 아님</p>`)}
${fold('how', '이렇게 셌어요', `<ul class="how">
<li>“${esc(data.question)}”라는 질문에 AI가 ${data.weeks.length}주 동안 내놓은 답변 ${totalAnswers}편을 읽었어요.</li>
<li>그중 맨바닥용 최소 두께를 숫자로 말한 ${n}편만 셌어요. “8~10cm 이상”은 낮은 쪽인 8cm로 봤어요.</li>
<li>표는 3편 이상 말한 AI ${judges.length}곳의 가운데값으로 셌어요. 토퍼의 적힌 두께가 그 값 이상이면 ‘돼’예요. AI가 그 토퍼를 직접 심사한 것은 아니에요.</li>
<li>같은 AI가 비슷한 말을 되풀이하기도 해서, 서로 다른 의견 ${n}개는 아니에요.</li>
<li>소재와 단단함, 몸무게에 따라 바닥이 느껴지는 정도는 달라요. 여기서는 두께만 볼 수 있어요.</li>
${anyAuto ? '<li>‘자동 분류’라고 적힌 줄은 매주 월요일에 규칙으로 읽은 것이라, 사람이 읽은 것보다 틀릴 수 있어요.</li>\n' : ''}</ul>`)}
</div>

<section id="links">
<h2>토퍼·두께·AI별로 바로 가기</h2>
<h3>토퍼 ${products.length}개</h3>
<ul class="links">${sorted.map((p) => `<li><a href="products/${p.slug}/">${esc(p.short)}</a> <span>${range(p)}cm</span></li>`).join('')}</ul>
<h3>두께</h3>
<p class="chips">${CMS.map((c) => `<a href="thickness/${c}cm/">${c}cm</a>`).join('')}</p>
<h3>AI</h3>
<p class="chips">${ais.map((a) => `<a href="ai/${a.slug}/">${esc(a.name)}</a>`).join('')}</p>
</section>

<section id="source">
<h2>이 자료가 나온 곳</h2>
<dl class="origin">
<div><dt>API 응답</dt><dd><code>GET ${esc(src.endpoint)}</code></dd></div>
<div><dt>측정 주</dt><dd>${src.week} <small>${data.weeks.length}주 치(${firstWeek}부터)를 같은 주소에서 주마다 받았어요</small></dd></div>
<div><dt>받은 시각</dt><dd><time datetime="${src.fetched_at}">${kst(src.fetched_at)}</time></dd></div>
<div><dt>원본 저장 위치</dt><dd><code>${esc(src.raw_cache_path)}</code> <small>원본은 GenRank 자료라 공개하지 않고, 정리한 <a href="data/topper.json">topper.json</a>만 올려요</small></dd></div>
</dl>
<div class="status" id="status" role="status" data-state="ok">
<p class="note" data-for="ok loading" id="status-text">${latestWeek} 주 자료까지 담겨 있어요.</p>
<div class="state state-slow" data-for="slow" hidden><strong>응답이 늦어지고 있어요</strong><p id="slow-text"></p><div class="row"><button type="button" id="slow-wait">계속 기다리기</button><button type="button" id="slow-stop">취소</button></div></div>
<div class="state state-error" data-for="error" hidden><strong>최신 자료를 불러오지 못했어요</strong><p id="error-text"></p><div class="row"><button type="button" id="retry">다시 시도</button><button type="button" class="state-x">닫기</button></div></div>
<div class="state state-empty" data-for="empty" hidden><strong>조건에 맞는 토퍼가 없어요</strong><p>이번에 받은 자료에는 두께가 적힌 바닥 토퍼가 없어요. 원문은 <a href="${answersUrl}">GenRank.com</a>에서 볼 수 있어요.</p><div class="row"><button type="button" id="empty-reset">조건 초기화</button><button type="button" class="state-x">닫기</button></div></div>
<div class="state state-new" data-for="new" hidden><strong>새 측정 주가 나왔어요</strong><p id="new-text"></p><div class="row"><button type="button" id="reload">새로 고치기</button><button type="button" class="state-x">닫기</button></div></div>
</div>
<p class="note" id="demo" hidden>상태 안내를 보여 주는 시험 화면입니다.</p>
<a class="go" href="${answersUrl}">GenRank.com에서 AI 원본 답변 자세히 보기</a>
</section>

<footer>
<p>${source} · 측정 주 ${latestWeek} · 자체 분석, GenRank 공식 결과 아님 · 품질·판매 순위 아님</p>
<p>AI 답변은 사실과 다를 수 있어요. 제품을 추천하거나 보증하지 않아요.</p>
</footer>
</main>
${json('data', { latestWeek, url, bar, pair: gap ? [lowAi.name, highAi.name] : [], ais: ais.map(({ name, cm }) => ({ name, cm })), guides: guides.map(({ cm }) => ({ cm })), receipt: c, first: first.slug, judges, products: sorted.map(brief) })}
<script type="module" src="app.js"></script>
</body>
</html>
`;

const write = async (path, html) => { await mkdir(at(`dist/${path}`), { recursive: true }); await writeFile(at(`dist/${path}index.html`), html); };
await rm(at('dist/'), { recursive: true, force: true });
await write('', html);
for (const p of products) await write(productPath(p), productPage(p));
for (const c of CMS) await write(thicknessPath(c), thicknessPage(c));
for (const a of ais) await write(aiPath(a), aiPage(a));
for (const f of ['style.css', 'app.js', 'slab.js', 'local.js', 'page.js', 'status.js', 'gauge.js', 'bear.js', 'ruler.js', 'receipt.js', 'receipt-ui.js', 'votes.js']) await copyFile(at(`src/${f}`), at(`dist/${f}`));
await mkdir(at('dist/data/'), { recursive: true });
await copyFile(at('data/topper.json'), at('dist/data/topper.json'));
await writeFile(at('dist/icon.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#EFA49E" d="M0 0h32v32H0z"/><path fill="#e2caa8" d="M0 25h32v7H0z"/><rect x="3" y="11" width="26" height="15" rx="5" fill="#fffaf0"/><path stroke="#c9b28e" stroke-dasharray="3 2" d="M4 16.5h24"/></svg>\n');
await writeFile(at('dist/robots.txt'), `User-agent: *\nAllow: /\n${site ? `Sitemap: ${site}sitemap.xml\n` : ''}`);
if (site) await writeFile(at('dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${site}${p.path}</loc><lastmod>${latestWeek}</lastmod></url>`).join('\n')}</urlset>\n`);
else console.warn('SITE_URL이 없어 canonical과 sitemap을 뺐습니다. 배포할 때 SITE_URL=https://주소/ 를 넣으세요.');
await copyFile(at('src/og.png'), at('dist/og.png')).catch(() => console.warn('src/og.png가 없습니다. npm run shots로 만드세요.'));
await cp(at('assets/'), at('dist/assets/'), { recursive: true });
if (existsSync(at('src/og/'))) await cp(at('src/og/'), at('dist/og/'), { recursive: true });
/* 주소마다 단 제목·설명·공유 그림 목록 */
await writeFile(at('docs/pages.md'), `# 주소마다 다른 제목, 설명, 공유 그림\n\n빌드할 때 \`scripts/shared.mjs\`의 \`head()\`가 각 주소에 단 값을 그대로 적은 목록입니다. ${pages.length}개, ${latestWeek} 주 자료.\n\n| 주소 | title | meta description | og:image |\n|---|---|---|---|\n${pages.map((p) => `| [/${p.path}](${site}${p.path}) | ${p.title.replaceAll('|', '\\|')} | ${p.desc.replaceAll('|', '\\|')} | [${p.og}](${site}${p.og}) |`).join('\n')}\n`);
console.log(`페이지 ${pages.length}개 · dist/index.html ${(html.length / 1024).toFixed(0)}KB`);
