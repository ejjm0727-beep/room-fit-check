// 모든 페이지가 함께 쓰는 계산과 조각: 집계, 출처 링크, 머리말, 단면 그림 자리, 꼬리말
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { figure, verdict } from './card.mjs';
import { day, range } from '../src/receipt.js';
import { passLine, score, tally } from '../src/votes.js';
const at = (p) => new URL(`../${p}`, import.meta.url);
const data = JSON.parse(await readFile(at('data/topper.json'), 'utf8'));
/* 배포 주소. 다른 곳에 올릴 때만 SITE_URL로 바꾼다 */
const site = (process.env.SITE_URL || 'https://ejjm0727-beep.github.io/room-fit-check').replace(/\/?$/, '/');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const { guides, products, latestWeek, firstWeek, totalAnswers, url } = data;
const n = guides.length, met = (t) => guides.filter((g) => g.cm <= t).length;
const answersUrl = `${url}#model-answers`;
const now = (w) => w === latestWeek;
/* 자료마다 맞는 GenRank.com 페이지: AI 문장은 질문, 제품은 제품 페이지, 집계는 질문과 카테고리 */
const link = (w) => `<a href="${answersUrl}">${now(w) ? 'GenRank.com 원문' : 'GenRank.com 질문'}</a>`;
const entityUrl = (p) => (p.entity ? `https://www.genrank.com/ko-kr/e/${encodeURIComponent(p.entity)}` : url);
const entityLink = (p) => `<a href="${entityUrl(p)}">GenRank.com 제품 페이지</a>`;
const source = `출처: <a href="${url}">GenRank.com 질문</a> · <a href="${data.category.url}">${data.category.name} 카테고리</a>`;
const both = products.filter((p) => p.bedToo).length;
const current = guides.filter((g) => now(g.week)), past = guides.filter((g) => !now(g.week));
const lowest = (list) => (list.length ? Math.min(...list.map((g) => g.cm)) : null);
/* AI마다 말한 바닥용 최소 두께. 답이 3편 이상인 AI만, 가운데값(짝수면 낮은 쪽)으로 견준다 */
const AI = { Gemini: ['gemini', 'Gemini'], GPT: ['chatgpt', 'ChatGPT'], 'Google AI Overviews': ['google-ai-overview', '구글 AI 개요'], 'Google AI Mode': ['google-ai-mode', '구글 AI 모드'], 'Bing Copilot': ['copilot', 'Copilot'], Claude: ['claude', 'Claude'], 'Naver AI Tab': ['naver-ai-tab', '네이버 AI탭'], 'Naver AI Briefing': ['naver-ai-briefing', '네이버 AI 브리핑'] };
const ais = Object.entries(AI).map(([ai, [slug, name]]) => {
  const said = guides.filter((g) => g.ai === ai), cms = said.map((g) => g.cm).sort((a, b) => a - b);
  return { slug, name, said, cms, cm: cms[(cms.length - 1) >> 1] };
}).filter((a) => a.said.length >= 3).sort((a, b) => a.cm - b.cm || b.said.length - a.said.length);
/* 투표하는 AI. 근거 문장은 가운데값과 같은 두께를 말한 가장 최근 답변에서 가져온다 */
const judges = ais.map((a) => { const g = a.said.filter((x) => x.cm === a.cm).sort((x, y) => (x.week < y.week ? 1 : -1))[0]; return { slug: a.slug, name: a.name, cm: a.cm, n: a.said.length, quote: g.quote, week: g.week }; });
/* 사이트 전체의 기준선: AI 과반이 ‘돼’라고 하는 두께. 투표할 AI가 없으면 안내 절반을 넘기는 값 */
const half = [...new Set(guides.map((g) => g.cm))].sort((a, b) => a - b).find((t) => met(t) > n / 2);
const weekly = lowest(current), bar = passLine(judges) ?? half;
const thin = products.filter((p) => p.max < bar), rest = products.filter((p) => p.max >= bar), mixed = rest.filter((p) => p.min < bar);
const share = Math.round((thin.length / products.length) * 100);
const anyAuto = guides.some((g) => g.auto) || products.some((p) => p.seen.some((s) => s.auto));
const auto = (x) => (x.auto ? ' · 자동 분류' : '');
const often = ais.filter((a) => a.said.length >= 4), lowAi = often[0], highAi = [...often].reverse().find((a) => a.cm === often.at(-1)?.cm);
const gap = highAi && highAi.cm > lowAi.cm ? +(highAi.cm - lowAi.cm).toFixed(1) : 0;
/* 더 두꺼워도 채우는 안내가 거의 늘지 않는 두께 */
const enough = [...new Set(guides.map((g) => g.cm))].sort((a, b) => a - b).find((t) => met(t) >= n * 0.9);
/* 영수증에 쓰는 값만 추린다 */
const brief = (p) => { const s = p.seen[0], seen = new Set(p.seen.map((x) => x.week)); return { slug: p.slug, short: p.short, min: p.min, max: p.max, bedToo: p.bedToo, ai: AI[s.ai]?.[1] ?? s.ai, week: s.week, quote: s.quote, auto: !!s.auto, count: seen.size, now: seen.has(latestWeek) }; };
/* 처음 보여 줄 토퍼: 이번 주에 추천된 것 가운데 가장 여러 주 나온 것 */
const first = [...products].sort((a, b) => brief(b).now - brief(a).now || brief(b).count - brief(a).count || a.max - b.max)[0];
const receiptData = (up) => ({ bar, cms: guides.map((g) => g.cm), latest: latestWeek, weeks: data.weeks.length, answersUrl, up, judges, passes: rest.length });
const json = (id, o) => `<script type="application/json" id="${id}">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const byThick = (a, b) => a.max - b.max || a.min - b.min;
/* AI마다: 알려 준 ‘바닥’ 토퍼 수와 바닥 두께를 숫자로 말한 답변 수 */
const anyAi = Object.entries(AI).map(([ai, [slug, name]]) => ({ slug, name, gave: products.filter((p) => p.seen.some((x) => x.ai === ai)).length, said: guides.filter((g) => g.ai === ai).length })).filter((a) => a.gave || a.said).sort((a, b) => b.gave - a.gave || b.said - a.said);
const pickButton = (p) => `<button type="button" class="pick" data-pick="${esc(p.slug)}" data-name="${esc(p.short)}" data-min="${p.min}" data-max="${p.max}" aria-pressed="false">비교함에 넣기</button>`;
const productRow = (p, up = '') => {
  const s = p.seen[0];
  return `<li><button${figure(p, bar, `${esc(p.short)} ${range(p)}cm, 실물로 보기`).slice(7)}<div><a class="name" href="${up}products/${p.slug}/">${esc(p.short)}</a>
<p class="size"><b>${range(p)}cm</b> ${verdict(p, bar)}<br>${p.min < p.max ? `${p.max}cm면 ` : ''}AI 투표 ${score(p.max, judges)}</p>
<p class="plus" data-min="${p.min}" data-max="${p.max}" hidden></p>
${pickButton(p)}</div>
<p class="meta">${p.bedToo ? '이름에 ‘침대’도 있음 · ' : ''}${esc(AI[s.ai]?.[1] ?? s.ai)}, ${day(s.week)}${auto(s)}<span class="to">${link(s.week)} · <a href="${entityUrl(p)}" aria-label="GenRank.com 제품 페이지, ${esc(p.short)}">제품 페이지</a></span></p></li>`;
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
  pages.push({ path, title, desc, og });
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

/* 제품·두께·AI별 페이지가 함께 쓰는 조각 */
const stage = (cm) => `<div class="stage" style="--cm:${cm}"><div class="wood"></div><div class="topper" id="topper" data-cm="${cm}"></div><ul class="ruler" aria-hidden="true">${Array.from({ length: Math.ceil(cm) }, (_, i) => `<li style="--n:${i + 1}"><span>${i + 1}</span></li>`).join('')}</ul></div>
<p class="note" id="scale">어림 크기</p>`;
const shops = (q) => `<div class="row shops"><a href="${shop.naver(q)}" target="_blank" rel="noopener">네이버쇼핑에서 검색</a><a href="${shop.coupang(q)}" target="_blank" rel="noopener">쿠팡에서 검색</a></div>
<p class="note">광고나 제휴 링크가 아니고, 검색 결과는 GenRank 자료와 관계없어요.</p>`;
const quotes = (list) => `<ul class="quotes">${list.map((g) => `<li><q>${esc(g.quote)}</q><p class="meta">${g.cm ? `${g.cm}cm부터 · ` : ''}${esc(g.ai)}, ${day(g.week)}${auto(g)} · ${link(g.week)}</p></li>`).join('\n')}</ul>`;
const foot = `<a class="go" href="${answersUrl}">GenRank.com에서 AI 원본 답변 자세히 보기</a>
<footer><p>${source} · 측정 주 ${firstWeek}~${latestWeek} · 자체 분석, GenRank 공식 결과 아님 · 품질·판매 순위 아님</p><p>AI 답변은 사실과 다를 수 있어요. 제품을 추천하거나 보증하지 않아요.</p></footer>
</main>
<script type="module" src="../../page.js"></script>
</body>
</html>
`;
const crumb = '<nav class="crumb"><a href="../../">맨바닥에 깔아도 돼?</a></nav>';
const list = (ps) => `<ul class="links">${[...ps].sort(byThick).map((p) => `<li><a href="../../products/${p.slug}/">${esc(p.short)}</a> <span>${range(p)}cm</span></li>`).join('')}</ul>`;

export { brief, byThick, first, judges, score, tally, anyAi, json, receiptData, AI, CMS, OG, ais, answersUrl, anyAuto, at, auto, bar, both, crumb, current, data, day, enough, entityLink, entityUrl, esc, foot, gap, gone, guideRow, guides, came, half, head, highAi, latestWeek, firstWeek, link, list, lowAi, lowSay, met, mixed, n, names, nowList, pages, past, pickButton, prevList, prevWeek, products, quotes, range, rest, rows, share, shop, shops, shortWeek, site, source, stage, stay, thin, totalAnswers, url, weekly };
