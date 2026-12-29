// data/topper.json으로 정적 페이지를 만든다. API도 키도 쓰지 않는다.
import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
const at = (p) => new URL(`../${p}`, import.meta.url);
const data = JSON.parse(await readFile(at('data/topper.json'), 'utf8'));
const site = process.env.SITE_URL?.replace(/\/?$/, '/') ?? '';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const day = (w) => `${+w.slice(5, 7)}월 ${+w.slice(8)}일 주`;
const { guides, products, latestWeek, firstWeek, totalAnswers, url } = data;
const n = guides.length, met = (t) => guides.filter((g) => g.cm <= t).length;
const answersUrl = `${url}#model-answers`;
const now = (w) => w === latestWeek;
const link = (w) => `<a href="${answersUrl}">${now(w) ? 'GenRank.com 원문' : 'GenRank.com 질문'}</a>`;
const range = (p) => (p.min === p.max ? `${p.min}` : `${p.min}~${p.max}`);
const both = products.filter((p) => p.bedToo).length;
const current = guides.filter((g) => now(g.week)), past = guides.filter((g) => !now(g.week));
const lowest = (list) => (list.length ? Math.min(...list.map((g) => g.cm)) : null);
/* 첫 화면의 기준: 이번 주 AI가 말한 가장 낮은 값. 그보다 얇은 제품이 없으면 안내 절반을 넘기는 값을 쓴다 */
const half = [...new Set(guides.map((g) => g.cm))].sort((a, b) => a - b).find((t) => met(t) > n / 2);
const weekly = lowest(current), useWeek = weekly !== null && products.some((p) => p.max < weekly);
const bar = useWeek ? weekly : half, barName = useWeek ? '이번 주 AI 최소 기준' : 'AI 안내 절반을 넘기는 기준';
const thin = products.filter((p) => p.max < bar), rest = products.filter((p) => p.max >= bar), mixed = rest.filter((p) => p.min < bar);
const share = Math.round((thin.length / products.length) * 100);
const anyAuto = guides.some((g) => g.auto) || products.some((p) => p.seen.some((s) => s.auto));
const auto = (x) => (x.auto ? ' · 자동 분류' : '');
const byThick = (a, b) => a.max - b.max || a.min - b.min;
const pickButton = (p) => `<button type="button" class="pick" data-pick="${esc(p.slug)}" data-name="${esc(p.short)}" data-min="${p.min}" data-max="${p.max}" aria-pressed="false">후보에 담기</button>`;
const productRow = (p, up = '') => {
  const s = p.seen[0];
  return `<li><button type="button" class="num" data-cm="${p.max}" aria-label="${range(p)}cm 실물로 보기">${range(p)}cm</button><div><a class="name" href="${up}products/${p.slug}/">${esc(p.short)}</a>
<p class="full">${esc(p.name)}</p>
<p class="meta">${p.bedToo ? '이름에 ‘침대’도 있음 · ' : ''}${p.max - p.min > 1 ? '두께 선택형 · ' : ''}${esc(s.ai)}, ${day(s.week)}${auto(s)} · ${link(s.week)}</p>
${pickButton(p)}</div></li>`;
};
const rows = (list) => [...list].sort(byThick).map((p) => productRow(p)).join('\n');
const guideRow = (g) => `<li><button type="button" class="num" data-cm="${g.cm}" aria-label="${g.cm}cm 실물로 보기">${g.cm}cm~</button><div><q>${esc(g.quote)}</q>
<p class="meta">${esc(g.ai)}, ${day(g.week)}${auto(g)} · ${link(g.week)}</p></div></li>`;

/* 지난주와 견준 변동 */
const prevWeek = data.weeks[1]?.week;
const seenIn = (w) => products.filter((p) => p.seen.some((s) => s.week === w)).sort(byThick);
const nowList = seenIn(latestWeek), prevList = seenIn(prevWeek);
const came = nowList.filter((p) => !prevList.includes(p)), gone = prevList.filter((p) => !nowList.includes(p)), stay = nowList.filter((p) => prevList.includes(p));
const names = (list) => (list.length ? list.map((p) => `<a href="products/${p.slug}/">${esc(p.short)}</a>${p.short.includes(`${range(p)}cm`) ? '' : ` ${range(p)}cm`}`).join(', ') : '없음');
const prevLow = lowest(guides.filter((g) => g.week === prevWeek));
const lowSay = weekly === null ? '이번 주에는 숫자로 말한 답이 없어요' : prevLow === null || prevLow === weekly ? `${weekly}cm` : `${prevLow}cm에서 ${weekly}cm로`;

const shop = { naver: (q) => `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(q)}`, coupang: (q) => `https://www.coupang.com/np/search?q=${encodeURIComponent(q)}` };
const CMS = Array.from({ length: 9 }, (_, i) => i + 5);
const pages = [];
/* 짧은 화면에서는 연도를 숨긴다 */
const shortWeek = (w) => `<span class="yr">${w.slice(0, 5)}</span>${w.slice(5)}`;
const OG = (name) => (existsSync(at(`src/og/${name}.png`)) ? `og/${name}.png` : 'og.png');
/* 모든 페이지가 같이 쓰는 머리. path는 사이트 안 주소 */
const head = ({ path, title, desc, og = 'og.png' }) => {
  const up = '../'.repeat(path.split('/').length - 1);
  pages.push(path);
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${site}${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${site ? `<link rel="canonical" href="${site}${path}">\n<meta property="og:url" content="${site}${path}">\n` : ''}<meta name="theme-color" content="#f7f5f0">
<link rel="icon" href="${up}icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="${up}style.css">
</head>
`;
};
const title = '맨바닥에 깔아도 돼? | 폰 세워 봐, 원룸 바닥 토퍼 사기 전에 실물 높이 확인';
const desc = `자취방 바닥에 깔 토퍼를 사기 전에 폰을 방바닥에 세워 5~13cm 두께를 실물로 보세요. AI 안내 ${n}편 중 8cm로 기준을 채우는 것은 ${met(8)}편입니다. 출처: GenRank.com`;
const html = head({ path: '', title, desc }) + `<body>
<div class="room" id="room">
<div class="wood"></div>
<div class="topper" id="topper"><div class="edge" id="edge"></div></div>
<div class="wall" id="wall">
<header>
<h1>맨바닥에 깔아도 돼?</h1>
<p>폰을 방바닥에 세우면 토퍼 두께가 실물로 보여요.</p>
</header>
<a class="find" id="find" href="#thin-title"><span>‘바닥’ 토퍼 추천 ${products.length}개 중 <i><b>${thin.length}개(${share}%)</b>가</i><br>${barName} <b>${bar}cm 미달</b></span></a>
<div class="controls">
<input id="range" type="range" min="5" max="13" step="0.5" value="8" aria-label="토퍼 두께(cm)">
<button type="button" id="fit-open">카드로 실물 맞추기</button><button type="button" id="press">꾹 눌러 보기</button>
</div>
<div class="tag">
<p class="cm num"><span id="cm">8</span><small>cm</small></p>
<p class="aside"><span id="scale">어림 크기</span><span class="hint">윗면을 끌어 보세요</span><span class="over" id="over" hidden></span></p>
<p class="said" id="said">AI 안내 ${n}편 중 <b>${met(8)}편</b> 충족</p>
<p class="src"><span>출처: GenRank.com</span><span class="week">측정 주 ${shortWeek(firstWeek)}~${shortWeek(latestWeek)}</span><i></i><span class="own">자체 분석, GenRank 공식 결과 아님</span><a href="${answersUrl}">원문 보기</a></p>
<div class="feel" id="feel" role="status" hidden><p id="feel-say"></p><p id="feel-ai"></p><p class="fine">참고용 체감 표현이에요. 어느 두께든 4.4cm 꺼진다고 가정한 그림이고, 압축률 실측값이 아니에요. 출처: GenRank.com, 자체 분석</p></div>
</div>
</div>
<ul class="ruler" aria-hidden="true">${Array.from({ length: 13 }, (_, i) => `<li style="--n:${i + 1}"><span>${i + 1}</span></li>`).join('')}</ul>
</div>

<div class="fit" id="fit" role="dialog" aria-modal="true" aria-labelledby="fit-text" hidden>
<div class="card" id="card"><i id="card-edge"></i></div>
<div class="fit-say"><p id="fit-text">카드 위쪽 끝에 선을 맞추세요</p><p class="fit-how" id="fit-how" role="status"></p><button type="button" id="fit-turn"></button></div>
<div class="rail" id="rail">
<button type="button" id="fit-cancel">닫기</button>
<button type="button" class="step" id="fit-more" aria-label="선 조금 올리기">+</button>
<div class="track" id="track"><input type="range" id="fit-range" step="0.5" aria-label="위쪽 선 높이"></div>
<button type="button" class="step" id="fit-less" aria-label="선 조금 내리기">−</button>
<button type="button" class="save" id="fit-save">맞춤 <br>완료</button>
</div>
</div>

<div class="compare" id="compare" role="dialog" aria-modal="true" aria-labelledby="compare-title" hidden>
<div class="compare-top"><div><h2 id="compare-title">겹쳐 비교</h2><p><span id="compare-scale"></span> · <span id="compare-say"></span></p></div><button type="button" id="compare-close">닫기</button></div>
<div class="compare-body" id="compare-body"><ul class="stack" id="stack"></ul></div>
</div>

<main>
<section class="first">
<h2><span id="find-cm">8</span>cm 바닥 토퍼 찾아보기</h2>
<div class="row shops"><a id="naver" href="${shop.naver('바닥 토퍼 8cm')}" target="_blank" rel="noopener">네이버쇼핑에서 검색</a><a id="coupang" href="${shop.coupang('바닥 토퍼 8cm')}" target="_blank" rel="noopener">쿠팡에서 검색</a></div>
<p class="note">위에서 고른 두께를 검색어로 넘겨요. 광고나 제휴 링크가 아니고, 검색 결과는 GenRank 자료와 관계없어요.</p>
<div class="memo"><p id="memo">맨바닥에 깔 토퍼, 8cm로 봄. AI 안내 ${n}편 중 ${met(8)}편의 바닥용 기준을 채움.</p>
<div class="row"><button type="button" id="copy">쪽지 복사하기</button><button type="button" id="mute" aria-pressed="true">소리 켜짐</button></div>
<p class="note" id="copied" role="status"></p></div>
<p class="note">폰 아래쪽 테두리만큼 토퍼가 바닥에서 떠 보여요. 자로 잴 때는 토퍼가 마루에 닿는 선부터 재세요.</p>
<div class="status" id="status" role="status" data-kind="ok"><p id="status-text">${latestWeek} 주 자료까지 담겨 있어요.</p><button type="button" id="retry" hidden>다시 시도</button><button type="button" id="status-close" hidden>닫기</button></div>
<p class="note" id="demo" hidden>상태 안내를 보여 주는 시험 화면입니다.</p>
<noscript><p class="note">두께를 바꾸려면 자바스크립트가 필요해요. 아래 답변과 원문 링크는 그대로 볼 수 있어요.</p></noscript>
</section>

<section>
<h2 id="thin-title">‘바닥’ 토퍼 ${products.length}개 중 ${thin.length}개가 ${bar}cm 미달</h2>
<p>${data.weeks.length}주 동안 AI가 추천한 토퍼 가운데 이름에 ‘바닥’이 있고 두께가 적힌 것만 셌어요. ${thin.length}개 중 ${thin.filter((p) => p.bedToo).length}개는 이름에 ‘침대’도 함께 있어 침대 위에 까는 용도일 수 있어요.</p>
<details id="thin"><summary>${bar}cm 미달 ${thin.length}개 보기</summary>
<ul class="rows">
${rows(thin)}
</ul></details>
<h3>${bar}cm 이상 ${rest.length - mixed.length}개${mixed.length ? `, 두께를 고르는 것 ${mixed.length}개` : ''}</h3>
<ul class="rows">
${rows(rest)}
</ul>
<p class="note">출처: GenRank.com · 자체 분석, GenRank 공식 결과 아님 · 품질·판매 순위 아님. 두께는 AI 답변에 적힌 값이라 상품 페이지와 다를 수 있어요.</p>
</section>

<section id="mine">
<h2>내 토퍼 후보</h2>
<p id="picks-none">목록에서 ‘후보에 담기’를 누르거나, 보고 있는 상품을 직접 적어 두세요.</p>
<ul class="rows picks" id="picks"></ul>
<button type="button" class="wide" id="compare-open" disabled>2개 이상 담으면 겹쳐 볼 수 있어요</button>
<form class="own-form" id="own"><label>상품 이름<input type="text" id="own-name" maxlength="40" autocomplete="off" placeholder="보고 있는 토퍼"></label>
<label>두께<select id="own-cm">${Array.from({ length: 17 }, (_, i) => 5 + i / 2).map((c) => `<option value="${c}"${c === 8 ? ' selected' : ''}>${c}cm</option>`).join('')}</select></label><button type="submit">담기</button></form>
<p class="note"><span id="fit-saved">카드로 맞춘 값도 이 브라우저에 저장돼요.</span> 후보와 메모는 이 브라우저에만 남고 어디로도 보내지 않아요.</p>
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
<p class="note">${prevWeek} 주와 ${latestWeek} 주 비교 · 출처: GenRank.com · 자체 분석, GenRank 공식 결과 아님</p>
</section>

<section>
<h2>AI는 바닥용을 몇 cm부터라고 했을까요</h2>
<p>이번 주에는 AI ${data.weeks[0].answers}곳 중 ${current.length}곳이 숫자로 말했어요.${weekly === null ? '' : ` 가장 낮은 기준은 ${weekly}cm예요.`}</p>
<ul class="rows">
${current.map(guideRow).join('\n')}
</ul>
<p>지난 주까지 넓히면 기준은 ${Math.min(...guides.map((g) => g.cm))}cm부터 ${Math.max(...guides.map((g) => g.cm))}cm까지 갈려요. 7cm는 ${met(7)}편, 8cm는 ${met(8)}편, 10cm는 ${met(10)}편의 기준을 채워요.</p>
<details><summary>지난 ${data.weeks.length - 1}주 안내 ${past.length}편 펼치기</summary>
<p class="note">GenRank.com 질문 페이지에는 이번 주 답변만 나와요. 아래 문장은 GenRank API로 받은 그 주의 원문에서 옮겼어요.</p>
<ul class="rows">
${past.map(guideRow).join('\n')}
</ul></details>
<h3>두께별로 따로 보기</h3>
<p class="chips">${CMS.map((c) => `<a href="thickness/${c}cm/">${c}cm</a>`).join('')}</p>
<p class="note">출처: GenRank.com · 자체 분석, GenRank 공식 결과 아님</p>
</section>

<section>
<h2>이렇게 셌어요</h2>
<ul class="how">
<li>“${esc(data.question)}”라는 질문에 AI가 ${data.weeks.length}주 동안 내놓은 답변 ${totalAnswers}편을 읽었어요.</li>
<li>그중 맨바닥용 최소 두께를 숫자로 말한 ${n}편만 셌어요. “8~10cm 이상”은 낮은 쪽인 8cm로 봤어요.</li>
<li>같은 AI가 비슷한 말을 되풀이하기도 해서, 서로 다른 의견 ${n}개는 아니에요.</li>
<li>소재와 단단함, 몸무게에 따라 바닥이 느껴지는 정도는 달라요. 여기서는 두께만 볼 수 있어요.</li>
${anyAuto ? '<li>‘자동 분류’라고 적힌 줄은 매주 월요일에 규칙으로 읽은 것이라, 사람이 읽은 것보다 틀릴 수 있어요.</li>\n' : ''}</ul>
<a class="go" href="${answersUrl}">GenRank.com에서 AI 원본 답변 자세히 보기</a>
</section>

<footer>
<p>출처: GenRank.com · 측정 주 ${latestWeek} · 자체 분석, GenRank 공식 결과 아님 · 품질·판매 순위 아님</p>
<p>AI 답변은 사실과 다를 수 있어요. 제품을 추천하거나 보증하지 않아요.</p>
</footer>
</main>
<script type="application/json" id="data">${JSON.stringify({ latestWeek, url, guides: guides.map(({ cm }) => ({ cm })) }).replace(/</g, '\\u003c')}</script>
<script type="module" src="app.js"></script>
</body>
</html>
`;

/* 제품·두께별 페이지 */
const stage = (cm) => `<div class="stage" style="--cm:${cm}"><div class="wood"></div><div class="topper" id="topper" data-cm="${cm}"></div><ul class="ruler" aria-hidden="true">${Array.from({ length: Math.ceil(cm) }, (_, i) => `<li style="--n:${i + 1}"><span>${i + 1}</span></li>`).join('')}</ul></div>
<p class="note" id="scale">어림 크기</p>`;
const shops = (q) => `<div class="row shops"><a href="${shop.naver(q)}" target="_blank" rel="noopener">네이버쇼핑에서 검색</a><a href="${shop.coupang(q)}" target="_blank" rel="noopener">쿠팡에서 검색</a></div>
<p class="note">광고나 제휴 링크가 아니고, 검색 결과는 GenRank 자료와 관계없어요.</p>`;
const quotes = (list) => `<ul class="quotes">${list.map((g) => `<li><q>${esc(g.quote)}</q><p class="meta">${g.cm ? `${g.cm}cm부터 · ` : ''}${esc(g.ai)}, ${day(g.week)}${auto(g)} · ${link(g.week)}</p></li>`).join('\n')}</ul>`;
const foot = `<a class="go" href="${answersUrl}">GenRank.com에서 AI 원본 답변 자세히 보기</a>
<footer><p>출처: GenRank.com · 측정 주 ${firstWeek}~${latestWeek} · 자체 분석, GenRank 공식 결과 아님 · 품질·판매 순위 아님</p><p>AI 답변은 사실과 다를 수 있어요. 제품을 추천하거나 보증하지 않아요.</p></footer>
</main>
<script type="module" src="../../page.js"></script>
</body>
</html>
`;
const crumb = '<nav class="crumb"><a href="../../">맨바닥에 깔아도 돼?</a></nav>';
const write = async (path, html) => { await mkdir(at(`dist/${path}`), { recursive: true }); await writeFile(at(`dist/${path}index.html`), html); };
const list = (ps) => `<ul class="links">${[...ps].sort(byThick).map((p) => `<li><a href="../../products/${p.slug}/">${esc(p.short)}</a> <span>${range(p)}cm</span></li>`).join('')}</ul>`;

await rm(at('dist/'), { recursive: true, force: true });
await write('', html);
for (const p of products) {
  const ok = met(p.max), near = products.filter((x) => x !== p && Math.abs(x.max - p.max) <= 1).slice(0, 5), page = Math.min(13, Math.max(5, Math.round(p.max)));
  const t = `${p.short} ${p.short.includes(`${p.max}cm`) ? '' : `${range(p)}cm `}| 맨바닥에 깔아도 돼?`;
  const d = `${p.short} 두께는 ${range(p)}cm. ${p.min < p.max ? `가장 두꺼운 ${p.max}cm로 보면 ` : ''}AI 안내 ${n}편 중 ${ok}편의 맨바닥 기준을 채웁니다. 실물 두께로 보고 AI가 적은 문장과 원문을 확인하세요. 출처: GenRank.com`;
  await write(`products/${p.slug}/`, head({ path: `products/${p.slug}/`, title: t, desc: d, og: OG(p.slug) }) + `<body class="sub">
<main>
${crumb}
<h1>${esc(p.short)}</h1>
<p class="lead">두께 ${range(p)}cm. ${p.min < p.max ? `가장 두꺼운 ${p.max}cm로 봐도 ` : ''}AI 안내 ${n}편 중 <b>${ok}편</b>의 맨바닥 기준을 채워요.</p>
${stage(p.max)}
<div class="row">${pickButton(p)}<a class="chip" href="../../?cm=${p.max}">꾹 눌러 보기</a></div>
<section><h2>AI가 이렇게 적었어요</h2>
<p>${esc(p.name)}</p>
${p.bedToo ? '<p>이름에 ‘침대’도 함께 있어 침대 위에 까는 용도일 수 있어요.</p>' : ''}
${quotes(p.seen)}</section>
<section><h2>사기 전에 견줘 보기</h2>
${shops(p.short.includes('토퍼') ? p.short : p.short + ' 토퍼')}
${near.length ? `<h3>두께가 비슷한 추천</h3>\n${list(near)}` : ''}
<p class="chips"><a href="../../thickness/${page}cm/">${page}cm 토퍼는 어떨까</a></p></section>
${foot}`);
}
for (const c of CMS) {
  const ok = guides.filter((g) => g.cm <= c), no = guides.filter((g) => g.cm > c), same = products.filter((p) => p.max > c - 1 && p.max <= c), t = `${c}cm 토퍼, 맨바닥에 깔아도 돼? | AI 안내 ${n}편과 견주기`;
  const d = `${c}cm로 맨바닥 기준을 채우는 AI 안내는 ${n}편 중 ${ok.length}편입니다. ${c}cm 두께를 실물로 보고, 채우는 답과 못 채우는 답을 원문으로 확인하세요. 출처: GenRank.com`;
  await write(`thickness/${c}cm/`, head({ path: `thickness/${c}cm/`, title: t, desc: d, og: OG(`${c}cm`) }) + `<body class="sub">
<main>
${crumb}
<h1>${c}cm 토퍼, 맨바닥에 깔아도 돼?</h1>
<p class="lead">AI 안내 ${n}편 중 <b>${ok.length}편</b>의 맨바닥 기준을 채워요.</p>
${stage(c)}
<div class="row"><a class="chip" href="../../?cm=${c}">${c}cm 꾹 눌러 보기</a></div>
<section><h2>${c}cm로 채우는 기준 ${ok.length}편</h2>
${ok.length ? quotes(ok.slice(0, 5)) : '<p>없어요.</p>'}
${ok.length > 5 ? `<details><summary>나머지 ${ok.length - 5}편 펼치기</summary>${quotes(ok.slice(5))}</details>` : ''}</section>
<section><h2>${c}cm로 못 채우는 기준 ${no.length}편</h2>
${no.length ? quotes(no.slice(0, 5)) : '<p>없어요. 10주 동안의 안내를 모두 채워요.</p>'.replace('10주', `${data.weeks.length}주`)}
${no.length > 5 ? `<details><summary>나머지 ${no.length - 5}편 펼치기</summary>${quotes(no.slice(5))}</details>` : ''}</section>
<section><h2>이 두께로 추천된 제품</h2>
${same.length ? list(same) : `<p>이름에 ‘바닥’이 있는 추천 가운데 ${c}cm짜리는 없었어요.</p>`}
${shops(`바닥 토퍼 ${c}cm`)}
<p class="chips">${CMS.map((x) => (x === c ? `<span aria-current="page">${x}cm</span>` : `<a href="../${x}cm/">${x}cm</a>`)).join('')}</p></section>
${foot}`);
}
for (const f of ['style.css', 'app.js', 'slab.js', 'local.js', 'page.js']) await copyFile(at(`src/${f}`), at(`dist/${f}`));
await mkdir(at('dist/data/'), { recursive: true });
await copyFile(at('data/topper.json'), at('dist/data/topper.json'));
await writeFile(at('dist/icon.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#9c472b" d="M0 0h32v32H0z"/><path fill="#e2caa8" d="M0 25h32v7H0z"/><rect x="3" y="11" width="26" height="15" rx="5" fill="#fffaf0"/><path stroke="#c9b28e" stroke-dasharray="3 2" d="M4 16.5h24"/></svg>\n');
await writeFile(at('dist/robots.txt'), `User-agent: *\nAllow: /\n${site ? `Sitemap: ${site}sitemap.xml\n` : ''}`);
if (site) await writeFile(at('dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${site}${p}</loc><lastmod>${latestWeek}</lastmod></url>`).join('\n')}</urlset>\n`);
else console.warn('SITE_URL이 없어 canonical과 sitemap을 뺐습니다. 배포할 때 SITE_URL=https://주소/ 를 넣으세요.');
await copyFile(at('src/og.png'), at('dist/og.png')).catch(() => console.warn('src/og.png가 없습니다. npm run shots로 만드세요.'));
if (existsSync(at('src/og/'))) await cp(at('src/og/'), at('dist/og/'), { recursive: true });
console.log(`페이지 ${pages.length}개 · dist/index.html ${(html.length / 1024).toFixed(0)}KB`);
