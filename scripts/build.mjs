// data/topper.json으로 정적 페이지를 만든다. API도 키도 쓰지 않는다.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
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
const thin = products.filter((p) => p.max < 8), thick = products.filter((p) => p.min >= 8), mixed = products.filter((p) => p.min < 8 && p.max >= 8);
const both = products.filter((p) => p.bedToo).length;

const productRows = [...products].sort((a, b) => a.max - b.max).map((p) => {
  const s = p.seen[0];
  return `<li><button type="button" class="num" data-cm="${p.max}" aria-label="${range(p)}cm 실물로 보기">${range(p)}cm</button><div><strong>${esc(p.short)}</strong>
<p class="full">${esc(p.name)}</p>
<p class="meta">${p.bedToo ? '이름에 ‘바닥’과 ‘침대’가 함께 있음 · ' : ''}${p.min !== p.max && p.max - p.min > 1 ? '두께 선택형 · ' : ''}${esc(s.ai)}, ${day(s.week)} · ${link(s.week)}</p></div></li>`;
}).join('\n');
const guideRow = (g) => `<li><button type="button" class="num" data-cm="${g.cm}" aria-label="${g.cm}cm 실물로 보기">${g.cm}cm~</button><div><q>${esc(g.quote)}</q>
<p class="meta">${esc(g.ai)}, ${day(g.week)} · ${link(g.week)}</p></div></li>`;
const current = guides.filter((g) => now(g.week)), past = guides.filter((g) => !now(g.week));

const title = '맨바닥에 깔아도 돼? | 폰 세워 봐, 원룸 바닥 토퍼 사기 전에 실물 높이 확인';
const desc = `자취방 바닥에 깔 토퍼를 사기 전에 폰을 방바닥에 세워 5~13cm 두께를 실물로 보세요. AI 안내 ${n}편 중 8cm로 기준을 채우는 것은 ${met(8)}편입니다. 출처: GenRank.com`;
const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${site}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${site ? `<link rel="canonical" href="${site}">\n<meta property="og:url" content="${site}">\n` : ''}<meta name="theme-color" content="#f7f5f0">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="style.css">
</head>
<body>
<div class="room" id="room">
<div class="wood"></div>
<div class="topper" id="topper"><div class="edge" id="edge"></div></div>
<div class="wall" id="wall">
<header>
<h1>맨바닥에 깔아도 돼?</h1>
<p><span class="long">AI가 추천한 바닥 토퍼, 사기 전에 </span>폰을 방바닥에 세워 실물 두께로 보세요.</p>
</header>
<div class="controls">
<input id="range" type="range" min="5" max="13" step="0.5" value="8" aria-label="토퍼 두께(cm)">
<button type="button" id="fit-open">카드로 실물 맞추기</button><button type="button" id="mute" aria-pressed="true">소리 켜짐</button>
</div>
<div class="tag">
<p class="cm num"><span id="cm">8</span><small>cm</small></p>
<p class="aside"><span id="scale">어림 크기</span><span class="hint">윗면을 끌어 보세요</span><span class="over" id="over" hidden></span></p>
<p class="said" id="said">AI 안내 ${n}편 중 <b>${met(8)}편</b> 충족</p>
<p class="src"><span>출처: GenRank.com</span><span class="week">측정 주 ${firstWeek}~${latestWeek}</span><i></i><span class="own">자체 분석, GenRank 공식 결과 아님</span><a href="${answersUrl}">원문 보기</a></p>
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

<main>
<section>
<h2>이 두께로 적어 가기</h2>
<div class="memo"><p id="memo">맨바닥에 깔 토퍼, 8cm로 봄. AI 안내 ${n}편 중 ${met(8)}편의 바닥용 기준을 채움.</p>
<div class="row"><button type="button" id="copy">쪽지 복사하기</button></div>
<p class="note" id="copied" role="status"></p></div>
<p class="note">폰 아래쪽 테두리만큼 토퍼가 바닥에서 떠 보여요. 자로 잴 때는 토퍼가 마루에 닿는 선부터 재세요.</p>
<p class="status" id="status" role="status"><span>${latestWeek} 주 자료까지 담겨 있어요.</span><button type="button" id="retry" hidden>다시 확인</button></p>
<p class="note" id="demo" hidden>상태 안내를 보여 주는 시험 화면입니다.</p>
<noscript><p class="note">두께를 바꾸려면 자바스크립트가 필요해요. 아래 답변과 원문 링크는 그대로 볼 수 있어요.</p></noscript>
</section>

<section>
<h2>이름에 ‘바닥’이 든 토퍼도 5cm부터 13cm까지 있어요</h2>
<p>AI가 추천한 ${products.length}개 가운데 8cm보다 얇은 것이 ${thin.length}개, 8cm 이상이 ${thick.length}개, 두께를 고르는 것이 ${mixed.length}개예요. ${both}개는 이름에 ‘침대’도 함께 있어 침대 위에 까는 용도일 수 있어요. 두께를 누르면 실물로 보여요.</p>
<ul class="rows">
${productRows}
</ul>
<p class="note">출처: GenRank.com · 자체 분석, GenRank 공식 결과 아님 · 품질·판매 순위 아님. 두께는 AI 답변에 적힌 값이라 상품 페이지와 다를 수 있어요.</p>
</section>

<section>
<h2>AI는 바닥용을 몇 cm부터라고 했을까요</h2>
<p>이번 주에는 AI 6곳 중 ${current.length}곳이 숫자로 말했어요. 가장 낮은 기준은 ${Math.min(...current.map((g) => g.cm))}cm예요.</p>
<ul class="rows">
${current.map(guideRow).join('\n')}
</ul>
<p>지난 주까지 넓히면 기준은 ${Math.min(...guides.map((g) => g.cm))}cm부터 ${Math.max(...guides.map((g) => g.cm))}cm까지 갈려요. 7cm는 ${met(7)}편, 8cm는 ${met(8)}편, 10cm는 ${met(10)}편의 기준을 채워요.</p>
<details><summary>지난 9주 안내 ${past.length}편 펼치기</summary>
<p class="note">GenRank.com 질문 페이지에는 이번 주 답변만 나와요. 아래 문장은 GenRank API로 받은 그 주의 원문에서 옮겼어요.</p>
<ul class="rows">
${past.map(guideRow).join('\n')}
</ul></details>
<p class="note">출처: GenRank.com · 자체 분석, GenRank 공식 결과 아님</p>
</section>

<section>
<h2>이렇게 셌어요</h2>
<ul class="how">
<li>“${esc(data.question)}”라는 질문에 AI가 ${data.weeks.length}주 동안 내놓은 답변 ${totalAnswers}편을 읽었어요.</li>
<li>그중 맨바닥용 최소 두께를 숫자로 말한 ${n}편만 셌어요. “8~10cm 이상”은 낮은 쪽인 8cm로 봤어요.</li>
<li>같은 AI가 비슷한 말을 되풀이하기도 해서, 서로 다른 의견 ${n}개는 아니에요.</li>
<li>소재와 단단함, 몸무게에 따라 바닥이 느껴지는 정도는 달라요. 여기서는 두께만 볼 수 있어요.</li>
</ul>
<a class="go" href="${answersUrl}">GenRank.com에서 AI 원본 답변 자세히 보기</a>
</section>

<footer>
<p>출처: GenRank.com · 측정 주 ${latestWeek} · 자체 분석, GenRank 공식 결과 아님 · 품질·판매 순위 아님</p>
<p>AI 답변은 사실과 다를 수 있어요. 제품을 추천하거나 보증하지 않아요.</p>
</footer>
</main>
<script type="application/json" id="data">${JSON.stringify({ latestWeek, url, guides: guides.map(({ cm }) => ({ cm })), products: [] })}</script>
<script type="module" src="app.js"></script>
</body>
</html>
`;
await mkdir(at('dist/'), { recursive: true });
await writeFile(at('dist/index.html'), html);
for (const f of ['style.css', 'app.js', 'slab.js']) await copyFile(at(`src/${f}`), at(`dist/${f}`));
await copyFile(at('data/topper.json'), at('dist/topper.json'));
await writeFile(at('dist/icon.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#9c472b" d="M0 0h32v32H0z"/><path fill="#e2caa8" d="M0 25h32v7H0z"/><rect x="3" y="11" width="26" height="15" rx="5" fill="#fffaf0"/><path stroke="#c9b28e" stroke-dasharray="3 2" d="M4 16.5h24"/></svg>\n');
await writeFile(at('dist/robots.txt'), `User-agent: *\nAllow: /\n${site ? `Sitemap: ${site}sitemap.xml\n` : ''}`);
if (site) await writeFile(at('dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}</loc><lastmod>${latestWeek}</lastmod></url></urlset>\n`);
else console.warn('SITE_URL이 없어 canonical과 sitemap을 뺐습니다. 배포할 때 SITE_URL=https://주소/ 를 넣으세요.');
await copyFile(at('src/og.png'), at('dist/og.png')).catch(() => console.warn('src/og.png가 없습니다. npm run shots로 만드세요.'));
console.log(`dist/index.html ${(html.length / 1024).toFixed(0)}KB`);
