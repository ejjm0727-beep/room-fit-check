// dist/를 띄워 Playwright Chromium으로 검사한다. --shots를 붙이면 스크린샷과 공유 그림도 만든다.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const dist = new URL('../dist/', import.meta.url), shots = process.argv.includes('--shots');
const TYPE = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png' };
const server = createServer(async (q, r) => {
  const p = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html';
  try { const b = await readFile(new URL(p, dist)); r.writeHead(200, { 'content-type': TYPE[p.split('.').pop()] ?? 'text/plain' }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(0);
await new Promise((r) => server.once('listening', r));
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const phone = (w, h, extra = {}) => ({ viewport: { width: w, height: h }, screen: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 1000, deviceScaleFactor: 2, ...extra });
let ok = 0;
const pass = (t) => { ok++; console.log('통과', t); };
const open = async (opt, path = '') => {
  const ctx = await browser.newContext(opt), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(base + path); await page.evaluate(() => document.fonts.ready);
  return { ctx, page, errors };
};
// 그려진 단면이 멈춘 뒤의 실제 높이(cm)
const drawnCm = async (page) => { await page.waitForTimeout(1200); return page.evaluate(() => { const b = document.querySelector('#topper svg > path[data-p="out"]').getBBox(); return b.height / parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc')); }); };
const slabCm = (page) => page.evaluate(() => document.querySelector('#topper').getBoundingClientRect().height / parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc')));
try {
  await Promise.all([[320, 568], [360, 740], [390, 844], [390, 664], [768, 1024], [1280, 800]].map(async ([w, h]) => {
    const { ctx, page, errors } = await open(phone(w, h));
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    const spots = [];
    for (const cm of [5, 8, 13]) {
      await page.locator('#range').fill(String(cm));
      const m = await page.evaluate(() => {
        const vis = (e) => { const r = e.getBoundingClientRect(); return r.width && r.height ? r : null; };
        const R = (s) => document.querySelector(s).getBoundingClientRect(), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        return {
          over: document.documentElement.scrollWidth - innerWidth,
          small: [...document.querySelectorAll('button,summary,input,.go,.meta a,.src a')].filter((e) => { const r = vis(e); return r && r.height < 43.5; }).map((e) => (e.id || e.className || e.textContent) + ' ' + vis(e).height),
          font: Math.min(...[...document.querySelectorAll('input')].map((e) => parseFloat(getComputedStyle(e).fontSize))),
          clash: hit(R('.tag'), R('.controls')) || hit(R('header'), R('.controls')) || hit(R('.tag'), R('header')),
          low: document.querySelector('#topper').innerText.trim() !== '' || !!document.querySelector('#topper button, #topper input, #topper a'),
          tag: [R('.tag').top, R('.tag').left, R('.src').bottom], gap: R('#topper').top - R('.tag').bottom, wide: R('#topper').width / innerWidth,
          slab: Math.abs(document.querySelector('#topper svg path[data-p="hem"]').getBoundingClientRect().bottom - R('#topper').bottom) < 6,
          h1: R('h1').height / parseFloat(getComputedStyle(document.querySelector('h1')).lineHeight),
          split: [...document.querySelectorAll('.ruler span')].filter((e) => vis(e) && e.getBoundingClientRect().height > 16).length,
          cut: [...document.querySelectorAll('.cm,.said,.aside,.controls button,.row button')].filter((e) => vis(e) && e.scrollWidth > e.clientWidth + 1).map((e) => e.id || e.className),
        };
      });
      assert.equal(m.over, 0, `${w}×${h} ${cm}cm 가로 넘침 ${m.over}`); assert.deepEqual(m.small, [], `${w}×${h} 작은 터치 영역`);
      assert.ok(m.font >= 16, `${w} 입력 글자 ${m.font}`); assert.ok(!m.clash && !m.low, `${w}×${h} ${cm}cm 겹침 ${JSON.stringify(m)}`); spots.push(m.tag); assert.ok(m.wide > 0.92, `토퍼 폭 ${m.wide}`); assert.ok(m.slab); if (cm <= 8 && h >= 660) assert.ok(m.gap >= 0, `${w}×${h} ${cm}cm 토퍼가 글씨를 ${-m.gap}px 가림`);
      assert.ok(m.h1 < 1.5, `${w} 제목이 두 줄`); assert.equal(m.split, 0, '눈금 숫자가 두 줄'); assert.deepEqual(m.cut, [], `${w} 잘린 글자`);
    }
    assert.deepEqual(spots[0], spots[1], '두께에 따라 글씨가 움직임'); assert.deepEqual(errors, []); await ctx.close(); pass(`${w}×${h}: 넘침 0, 터치 44px, 겹침 0, 콘솔 오류 0`);
  }));
  await Promise.all([
    (async () => {
      const { ctx, page } = await open(phone(390, 844));
      assert.ok(Math.abs(await slabCm(page) - 8) < 0.02); assert.match(await page.locator('#said').innerText(), /33편 중 19편/);
      for (const v of [5, 13, 8]) { await page.locator('#range').fill(String(v)); const d = await drawnCm(page); assert.ok(Math.abs(d - v) < 0.03, `${v}cm가 ${d}cm로 그려짐`); }
      const b = await page.locator('#edge').boundingBox();
      await page.mouse.move(195, b.y + 20); await page.mouse.down(); await page.mouse.move(195, b.y + 20 - 60.4 * 2, { steps: 8 }); await page.mouse.up();
      assert.equal(await page.locator('#cm').innerText(), '10'); assert.match(await page.locator('#said').innerText(), /32편/);
      assert.match(await page.locator('#memo').innerText(), /10cm.*32편/); await page.reload(); assert.equal(await page.locator('#cm').innerText(), '10');
      await page.locator('#range').focus(); await page.keyboard.press('ArrowLeft'); assert.equal(await page.locator('#cm').innerText(), '9.5');
      await page.locator('[data-cm="7"]').first().click(); assert.equal(await page.locator('#cm').innerText(), '7'); assert.match(await page.locator('#said').innerText(), /10편/);
      const lid = () => page.evaluate(() => { const p = document.querySelector('#topper svg > path[data-p="out"]'); let y = -1e9; for (let i = 0; i <= 200; i++) { const q = p.getPointAtLength(i * 1.4); if (q.x > 120 && q.x < 230) y = Math.max(y, q.y); } return y; });
      await page.waitForTimeout(700); const rest = await lid(), t = await page.locator('#topper').boundingBox();
      await page.mouse.move(180, t.y + 150); await page.mouse.down(); await page.waitForTimeout(350); const down = await lid(); await page.mouse.up(); await page.waitForTimeout(1500); const back = await lid();
      assert.ok(down - rest > 6, `눌림 ${down - rest}`); assert.ok(Math.abs(back - rest) < 0.5, `복원 ${back - rest}`); assert.equal(await page.locator('#cm').innerText(), '7');
      await ctx.close(); pass('그림 높이 = 표시 cm, 누르면 꺼졌다 돌아옴, 끌기·키보드·목록으로 두께가 바뀌고 다시 열어도 남음');
    })(),
    ...[[390, 844, 8.56], [390, 664, 8.56], [390, 600, 8.56], [360, 640, 8.56], [430, 932, 8.56], [1280, 800, 8.56], [375, 553, 8.56], [320, 480, 5.398]].map(async ([w, h, side]) => {
      const { ctx, page } = await open(phone(w, h)), $ = (q) => page.locator(q), box = async (q) => (await $(q).boundingBox()), name = `${w}×${h}`;
      const at = await page.evaluate(() => { scrollTo(0, 60); document.querySelector('#fit-open').click(); return 60; });
      const look = () => page.evaluate(() => {
        const f = document.querySelector('#fit'), r = f.getBoundingClientRect(), outside = [];
        for (let x = 4; x < innerWidth; x += 12) for (let y = 4; y < innerHeight; y += 12) { const e = document.elementFromPoint(x, y); if (!f.contains(e)) outside.push([x, y, e?.id || e?.className]); }
        const B = (q) => document.querySelector(q).getBoundingClientRect(), c = B('#card');
        return { outside, seen: [...document.querySelectorAll('.room *, main *')].filter((e) => getComputedStyle(e).visibility !== 'hidden').length,
          cut: [...f.querySelectorAll('button,input,p')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight || (e.tagName !== 'P' && Math.min(b.width, b.height) < 43.5); }).map((e) => e.id),
          full: r.top === 0 && r.left === 0 && r.height === innerHeight, bg: getComputedStyle(f).backgroundColor, over: document.documentElement.scrollWidth - innerWidth, line: c.top >= 0 && (f.classList.contains('flat') ? c.top >= B('.rail').bottom : c.right <= B('.rail').left + 1) };
      });
      const clean = { outside: [], seen: 0, cut: [], full: true, bg: 'rgb(247, 245, 240)', over: 0, line: true };
      assert.deepEqual(await look(), clean, `${name} 보정 화면`);
      assert.match(await $('#fit-turn').innerText(), side === 8.56 ? /눕혀/ : /세워/, `${name} 시작 방향`);
      // 슬라이더 끝까지: 화면 안에 있고, 이 기기의 85.6mm보다 높고, 요청한 최소 높이 이상
      const g = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc')));
      await $('#fit-range').focus(); await page.keyboard.press('End'); await page.waitForTimeout(50);
      const max = await box('#card'); assert.ok(max.y >= 0, `${name} 최대에서 잘림`); if (side === 8.56) assert.ok(max.height >= Math.max(Math.min(480, h - 24), Math.round(h * 0.72)), `${name} 최대 ${max.height}px`);
      assert.ok(max.height >= side * g, `${name} 최대 ${max.height}px < 카드 ${side * 10}mm`);
      assert.deepEqual(await look(), clean, `${name} 최대에서 보정 화면`);
      const perMm = max.height / side / 10; assert.equal(await $('#fit-save').isDisabled(), perMm > 7, `${name} ${perMm}px/mm`);
      assert.equal(await page.evaluate(() => scrollY), 0, '보정 중 스크롤됨');
      await $('#fit-cancel').click();
      assert.deepEqual(await page.evaluate(() => [scrollY, document.body.getAttribute('style') || '', getComputedStyle(document.querySelector('h1')).visibility, localStorage.getItem('ppc')]), [at, '', 'visible', null], '닫기 뒤 복구');
      // 두 방향 모두, 선을 끌어 맞춘 길이가 그대로 토퍼 cm가 된다
      for (const s of [8.56, 5.398]) {
        await page.evaluate(() => { localStorage.clear(); }); await page.reload(); await $('#fit-open').click();
        if (/눕혀/.test(await $('#fit-turn').innerText()) !== (s === 8.56)) await $('#fit-turn').click();
        if (s === 5.398) {
          assert.deepEqual(await look(), clean, `${name} 눕힌 화면`);
          // 눕힌 카드를 실제로 댄 것처럼 선 아래를 전부 가려도, 남은 곳만 눌러 맞출 수 있어야 한다
          await page.evaluate(() => { const c = document.createElement('div'); c.id = 'real'; c.style.cssText = `position:fixed;left:0;right:0;bottom:0;top:${document.querySelector('#card').getBoundingClientRect().top + 2}px;z-index:99999`; document.body.append(c); });
          const free = await page.evaluate(() => ['#fit-less', '#fit-range', '#fit-more', '#fit-turn', '#fit-cancel', '#fit-save', '#fit-how'].filter((q) => { const e = document.querySelector(q), b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !e.contains(t) && !t.contains(e); }));
          assert.deepEqual(free, [], `${name} 눕힌 카드에 가려지는 조작`);
          const y0 = (await box('#card')).y; const up = Math.min(10, await page.evaluate(() => { const r = document.querySelector('#fit-range'); return r.max - document.querySelector('#card').getBoundingClientRect().height; })); assert.ok(up > 2, `${name} 눕힌 카드 위 여유 ${up}px`); await page.mouse.move(w / 2, y0 - 12); await page.mouse.down(); await page.mouse.move(w / 2, y0 - 22, { steps: 3 }); await page.mouse.up(); assert.ok(Math.abs((await box('#card')).y - (y0 - up)) < 1.1, `${name} 카드 위쪽 손잡이로 끌기`);
          await page.evaluate(() => document.querySelector('#real').remove());
        }
        const y = (await box('#card')).y; await page.mouse.move(100, y + 20); await page.mouse.down(); await page.mouse.move(100, y + 20 + 24, { steps: 4 }); await page.mouse.up(); await $('#fit-more').click();
        const c = await box('#card'); await $('#fit-save').click();
        const ppc = await page.evaluate(() => Number(localStorage.getItem('ppc'))); assert.ok(Math.abs(c.height - s * ppc) < 0.1 && ppc >= 20 && ppc <= 70, `${name} ${c.height} / ${s * ppc}`);
        await page.reload(); assert.ok(Math.abs(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc'))) - ppc) < 0.01); assert.equal(await $('#scale').innerText(), '실물 크기');
      }
      await ctx.close(); pass(`${name}: 보정 겹침 0, 선 최대 ${Math.round(max.height)}px(${(max.height / g * 10).toFixed(0)}mm), 세로·가로 모두 cm에 그대로 저장`);
    }),
    (async () => {
      const { ctx, page } = await open(phone(390, 664)); await page.locator('#fit-open').click(); await page.locator('#fit-turn').click();
      await page.locator('#fit-range').focus(); await page.keyboard.press('End');
      assert.match(await page.locator('#fit-how').innerText(), /세웠다면/); assert.ok(await page.locator('#fit-save').isDisabled());
      await page.evaluate(() => localStorage.setItem('ppc', '78')); await page.reload(); assert.equal(await page.locator('#scale').innerText(), '어림 크기');
      await ctx.close(); pass('방향을 헷갈려 7.0px/mm를 넘으면 저장을 막고 알려 줌, 예전에 잘못 저장된 값은 버림');
    })(),
    (async () => {
      const { ctx, page } = await open(phone(390, 844), '?demo=error'); await page.locator('#retry').waitFor(); assert.match(await page.locator('#status').innerText(), /HTTP 503/);
      await page.goto(base + '?demo=empty'); await page.getByText('두께를 말한 답변이 없어요').waitFor(); assert.match(await page.locator('#said').innerText(), /안내가 없어요/);
      await page.goto(base + '?demo=slow'); await page.getByText('확인이 늦어지고 있어요').waitFor({ timeout: 4500 }); await page.getByText('까지 담겨 있어요').waitFor({ timeout: 5000 });
      await page.route('**/topper.json', (r) => r.fulfill({ status: 500 })); await page.goto(base); await page.getByText('HTTP 500').waitFor(); await page.unroute('**/topper.json'); await page.locator('#retry').click(); await page.getByText('까지 담겨 있어요').waitFor();
      await ctx.close(); pass('빈 결과·느림·오류 안내, 실제 HTTP 500과 다시 확인');
    })(),
    (async () => {
      const { ctx, page } = await open(phone(390, 844, { javaScriptEnabled: false }));
       assert.ok(await page.locator('h1').isVisible()); assert.equal(await page.locator('main a[href*="genrank.com"]').count() >= 20, true); await ctx.close(); pass('자바스크립트 없이도 답변과 원문 링크가 보임');
    })(),
  ]);
  if (shots) {
    const S = (n) => new URL(`../docs/screenshots/${n}.png`, import.meta.url).pathname;
    const { ctx, page } = await open(phone(390, 844)); await page.getByText('까지 담겨 있어요').waitFor();
    await page.screenshot({ path: S('1-first-8cm') });
    await page.locator('#range').fill('5'); await drawnCm(page); await page.locator('#range').blur(); await page.screenshot({ path: S('2-5cm') });
    await page.locator('#range').fill('8'); await page.locator('#fit-open').click(); await page.screenshot({ path: S('3-card-fit') }); await page.setViewportSize({ width: 390, height: 664 }); await page.waitForTimeout(200); await page.screenshot({ path: S('3b-card-fit-inapp') }); await page.locator('#fit-range').focus(); await page.keyboard.press('End'); await page.locator('#fit-range').blur(); await page.screenshot({ path: S('3c-card-fit-max') }); await page.locator('#fit-turn').click(); await page.screenshot({ path: S('3d-card-fit-flat') }); await page.setViewportSize({ width: 390, height: 844 }); await page.locator('#fit-cancel').click();
    await page.locator('h2').nth(1).evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 20)); await page.screenshot({ path: S('4-products') });
    await page.locator('h2').nth(2).evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 20)); await page.screenshot({ path: S('5-answers') }); await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.screenshot({ path: S('6-source-button') }); await ctx.close();
    const og = await open({ viewport: { width: 1200, height: 630 } }); await og.page.evaluate(() => localStorage.setItem('ppc', '42')); await og.page.reload(); await og.page.evaluate(() => document.fonts.ready); await og.page.addStyleTag({ content: ':root{--ppc:42px!important}.room{height:630px!important}.controls,.aside{display:none!important}.wall{padding:44px 90px 0 56px}h1{font-size:64px!important}.wall header p{font-size:24px!important}.long{display:none}.tag{min-width:0}.cm{font-size:124px}.cm small{font-size:44px}.said{font-size:25px}.src{font-size:14px}' });
    await og.page.evaluate(() => dispatchEvent(new Event('resize'))); await og.page.screenshot({ path: new URL('../src/og.png', import.meta.url).pathname }); await og.ctx.close();
  }
  console.log(`${ok}개 묶음 통과`);
} finally { await browser.close(); server.close(); }
