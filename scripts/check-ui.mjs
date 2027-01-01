// dist/를 띄워 Playwright Chromium으로 검사한다. --shots를 붙이면 스크린샷과 공유 그림도 만든다.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
const shots = process.argv.includes('--shots');
const { base, close } = await serve();
const data = JSON.parse(await readFile(new URL('../data/topper.json', import.meta.url)));
const N = data.guides.length, met = (t) => data.guides.filter((g) => g.cm <= t).length;
const said = (t) => new RegExp(`${N}개 중 ${met(t)}개`);
// 원자료에서 직접 센 투표: 3편 이상 말한 AI의 가운데값
const mids = Object.values(Object.groupBy(data.guides, (g) => g.ai)).filter((l) => l.length >= 3).map((l) => l.map((g) => g.cm).sort((a, b) => a - b)).map((c) => c[(c.length - 1) >> 1]).sort((a, b) => a - b);
const yes = (t) => mids.filter((c) => c <= t).length, vote = (t) => `${yes(t)} 대 ${mids.length - yes(t)}`, passes = (t) => yes(t) * 2 > mids.length;
const browser = await chromium.launch();
const phone = (w, h, extra = {}) => ({ viewport: { width: w, height: h }, screen: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 1000, deviceScaleFactor: 2, ...extra });
let ok = 0;
const pass = (t) => { ok++; console.log('통과', t); };
// 화면을 한꺼번에 너무 많이 열면 느려져 엉뚱한 시간 초과가 난다. 5개까지만 같이 연다
let free = 5; const queue = [];
/* tool: 줄자 화면으로 시작하고 접힌 칸을 편다(두께·카드·이불 검사용). false면 AI 투표 화면, 'line'이면 처음 온 사람의 화면 */
const open = async (opt, path = '', tool = true) => {
  if (free) free--; else await new Promise((r) => queue.push(r));
  const ctx = await browser.newContext(opt); ctx.setDefaultTimeout(8000); ctx.setDefaultNavigationTimeout(20000); ctx.on('close', () => { const next = queue.shift(); if (next) next(); else free++; }); if (tool === false) await ctx.addInitScript(() => { try { sessionStorage.setItem('mode', 'receipt'); } catch { /* */ } }); if (tool === true) await ctx.addInitScript(() => { try { sessionStorage.setItem('mode', 'ruler'); } catch { /* */ } addEventListener('DOMContentLoaded', () => document.querySelectorAll('details').forEach((d) => { d.open = true; })); }); const page = await ctx.newPage(), errors = [];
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
    for (const cm of [5, 8, 12.5, 13]) {
      await page.locator('#range').fill(String(cm));
      const m = await page.evaluate(() => {
        const vis = (e) => { const r = e.getBoundingClientRect(); return r.width && r.height ? r : null; };
        const R = (s) => document.querySelector(s).getBoundingClientRect(), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        return {
          over: document.documentElement.scrollWidth - innerWidth,
          small: [...document.querySelectorAll('button,summary,input,select,.go,.find,.name,.shops a,.acts a,.chips a,.meta a,.src a')].filter((e) => { const r = vis(e); return r && r.height < 43.5; }).map((e) => (e.id || e.className || e.textContent) + ' ' + vis(e).height),
          font: Math.min(...[...document.querySelectorAll('input,select')].map((e) => parseFloat(getComputedStyle(e).fontSize))),
          clash: hit(R('.tag'), R('.controls')) || hit(R('header'), R('.controls')) || hit(R('.tag'), R('header')) || hit(R('.find'), R('.controls')) || hit(R('.find'), R('header')) || hit(R('#press'), R('.src')) || hit(R('#press'), R('#cm')) || hit(R('#press'), R('.aside')) || hit(R('#press'), R('#fit-open')),
          low: document.querySelector('#topper').innerText.trim() !== '' || !!document.querySelector('#topper button, #topper input, #topper a'),
          tag: [R('.tag').top, R('.tag').left, R('.src').bottom], gap: R('#topper').top - R('.tag').bottom, wide: R('#topper').width / innerWidth,
          slab: Math.abs(document.querySelector('#topper svg path[data-p="hem"]').getBoundingClientRect().bottom - R('#topper').bottom) < 6,
          h1: R('h1').height / parseFloat(getComputedStyle(document.querySelector('h1')).lineHeight),
          split: [...document.querySelectorAll('.ruler span')].filter((e) => vis(e) && e.getBoundingClientRect().height > 16).length,
          cut: [...document.querySelectorAll('.cm,.said,.aside,.controls button,.row button')].filter((e) => vis(e) && e.scrollWidth > e.clientWidth + 1).map((e) => `${e.id || e.className} ${e.scrollWidth}/${e.clientWidth} ${e.textContent}`),
        };
      });
      assert.equal(m.over, 0, `${w}×${h} ${cm}cm 가로 넘침 ${m.over}`); assert.deepEqual(m.small, [], `${w}×${h} 작은 터치 영역`);
      assert.ok(m.font >= 16, `${w} 입력 글자 ${m.font}`); assert.ok(!m.clash && !m.low, `${w}×${h} ${cm}cm 겹침 ${JSON.stringify(m)}`); spots.push(m.tag); assert.ok(m.wide > 0.92, `토퍼 폭 ${m.wide}`); assert.ok(m.slab); if (cm <= 8 && h >= 660) assert.ok(m.gap >= 0, `${w}×${h} ${cm}cm 토퍼가 글씨를 ${-m.gap}px 가림`);
      assert.ok(m.h1 < 1.5, `${w} 제목이 두 줄`); assert.equal(m.split, 0, '눈금 숫자가 두 줄'); assert.deepEqual(m.cut, [], `${w} 잘린 글자`);
    }
    assert.deepEqual(new Set(spots.map(String)).size, 1, `${w}×${h} 두께에 따라 글씨가 움직임 ${spots.join(' / ')}`); assert.deepEqual(errors, []); await ctx.close(); pass(`${w}×${h}: 넘침 0, 터치 44px, 겹침 0, 콘솔 오류 0`);
  }));
  await Promise.all([
    (async () => {
      const { ctx, page } = await open(phone(390, 844));
      assert.ok(Math.abs(await slabCm(page) - 8) < 0.02); assert.match(await page.locator('#said').innerText(), said(8));
      for (const v of [5, 13, 8]) { await page.locator('#range').fill(String(v)); const d = await drawnCm(page); assert.ok(Math.abs(d - v) < 0.03, `${v}cm가 ${d}cm로 그려짐`); }
      const b = await page.locator('#edge').boundingBox();
      await page.mouse.move(195, b.y + 20); await page.mouse.down(); await page.mouse.move(195, b.y + 20 - 60.4 * 2, { steps: 8 }); await page.mouse.up();
      assert.equal(await page.locator('#cm').innerText(), '10'); assert.match(await page.locator('#said').innerText(), said(10));
      assert.match(await page.locator('#memo').innerText(), new RegExp(`10cm.*${met(10)}개`)); await page.reload(); assert.equal(await page.locator('#cm').innerText(), '10');
      await page.locator('#range').focus(); await page.keyboard.press('ArrowLeft'); assert.equal(await page.locator('#cm').innerText(), '9.5');
      const low = page.locator('#thin [data-cm]').first(), lowCm = await low.getAttribute('data-cm'); await low.click(); assert.equal(await page.locator('#cm').innerText(), lowCm); assert.match(await page.locator('#said').innerText(), said(Number(lowCm)));
      const lid = () => page.evaluate(() => { const p = document.querySelector('#topper svg > path[data-p="out"]'); let y = -1e9; for (let i = 0; i <= 200; i++) { const q = p.getPointAtLength(i * 1.4); if (q.x > 120 && q.x < 230) y = Math.max(y, q.y); } return y; });
      await page.waitForTimeout(700); const rest = await lid(), t = await page.locator('#topper').boundingBox();
      await page.mouse.move(180, t.y + 150); await page.mouse.down(); await page.waitForTimeout(350); const down = await lid(); await page.mouse.up(); await page.waitForTimeout(1500); const back = await lid();
      assert.ok(down - rest > 6, `눌림 ${down - rest}`); assert.ok(Math.abs(back - rest) < 0.5, `복원 ${back - rest}`); assert.equal(await page.locator('#cm').innerText(), lowCm);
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
          full: r.top === 0 && r.left === 0 && r.height === innerHeight, bg: getComputedStyle(f).backgroundColor, over: document.documentElement.scrollWidth - innerWidth, line: c.top >= 0 && (f.classList.contains('flat') ? c.top >= B('#fit-less').bottom : c.right <= B('#fit-grip').left + 1) && Math.abs(c.bottom - B('#fit-area').bottom) <= 3.1 };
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
          await page.evaluate(() => { const c = document.createElement('div'); c.id = 'real'; c.style.cssText = `position:fixed;left:0;right:0;bottom:${innerHeight - document.querySelector('#fit-area').getBoundingClientRect().bottom}px;top:${document.querySelector('#card').getBoundingClientRect().top + 2}px;z-index:99999`; document.body.append(c); });
          const free = await page.evaluate(() => ['#fit-less', '#fit-grip', '#fit-more', '#fit-reset', '#fit-turn', '#fit-cancel', '#fit-save', '#fit-how'].filter((q) => { const e = document.querySelector(q), b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !e.contains(t) && !t.contains(e); }));
          assert.deepEqual(free, [], `${name} 눕힌 카드에 가려지는 조작`);
          const y0 = (await box('#card')).y; const up = Math.min(10, await page.evaluate(() => { const r = document.querySelector('#fit-range'); return r.max - document.querySelector('#card').getBoundingClientRect().height; })); assert.ok(up > 2, `${name} 눕힌 카드 위 여유 ${up}px`); const gx = await box('#fit-grip'), px = gx.x + gx.width / 2; assert.ok(gx.y + gx.height <= y0 + 1, '손잡이가 눕힌 카드에 가림'); await page.mouse.move(px, y0 - 12); await page.mouse.down(); await page.mouse.move(px, y0 - 22, { steps: 3 }); await page.mouse.up(); assert.ok(Math.abs((await box('#card')).y - (y0 - up)) < 1.1, `${name} 카드 위쪽 손잡이로 끌기`);
          await page.evaluate(() => document.querySelector('#real').remove());
        }
        const y = (await box('#card')).y; await page.mouse.move(100, y + 20); await page.mouse.down(); await page.mouse.move(100, y + 20 + 24, { steps: 4 }); await page.mouse.up(); await $('#fit-more').click();
        const c = await box('#card'); await $('#fit-save').click();
        const ppc = await page.evaluate(() => Number(localStorage.getItem('ppc'))); assert.ok(Math.abs(c.height - s * ppc) < 0.1 && ppc >= 20 && ppc <= 70, `${name} ${c.height} / ${s * ppc}`);
        await page.reload(); assert.ok(Math.abs(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc'))) - ppc) < 0.01); assert.equal(await $('#scale').innerText(), '실물 크기');
      }
      await ctx.close(); pass(`${name}: 보정 겹침 0, 선 최대 ${Math.round(max.height)}px(${(max.height / g * 10).toFixed(0)}mm), 세로·가로 모두 cm에 그대로 저장`);
    }),
    // 곰돌이: 두께와 누르기에 따라 표정이 바뀌고, 글자·출처·버튼을 가리지 않고, 읽어 주지 않는다
    ...[[390, 844], [390, 664], [320, 568], [1280, 800]].map(async ([w, h]) => {
      const { ctx, page } = await open(phone(w, h));
      const see = () => page.evaluate(() => { const b = document.querySelector('#bear'), r = b.getBoundingClientRect(); return { pose: b.dataset.pose, src: b.getAttribute('src'), on: r.width > 60 && b.naturalWidth > 0, hush: b.alt === '' && b.getAttribute('aria-hidden') === 'true' && getComputedStyle(b).pointerEvents === 'none',
        hit: ['h1', 'header p', '.find', '#cm', '#said', '.aside', '.src', '.controls'].filter((q) => { const e = document.querySelector(q), t = e.getBoundingClientRect(); return t.width && t.height && Math.min(r.right, t.right) - Math.max(r.left, t.left) > 1 && Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top) > 1; }) }; });
      for (const [cm, rest, down] of [[5, 'cry', 'cry'], [6, 'cry', 'cry'], [7, 'puzzled', 'cry'], [8, 'puzzled', 'puzzled'], [10, 'sleep', 'sleep'], [13, 'sleep', 'sleep']]) {
        await page.goto(`${base}?cm=${cm}`); await page.waitForFunction((p) => document.querySelector('#bear').dataset.pose === p && document.querySelector('#bear').complete, rest); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(60);
        assert.deepEqual(await see(), { pose: rest, src: `assets/bear-${rest}.png`, on: true, hush: true, hit: [] }, `${w}×${h} ${cm}cm 곰돌이`);
        await page.locator('#press').dispatchEvent('pointerdown'); assert.equal((await see()).pose, down, `${cm}cm 누른 표정`);
      }
      await ctx.close(); pass(`${w}×${h}: 곰돌이 표정 전환, 글자·출처와 겹침 0`);
    }),
    // 재는 화면: 눈금은 실제 간격, 기준선은 자료의 기준 높이, 곰돌이는 글자와 겹치지 않는다
    ...[[390, 844], [390, 664], [320, 480]].map(async ([w, h]) => {
      const { ctx, page } = await open(phone(w, h)); await page.locator('#gauge-open').click();
      for (const v of [0.5, 3, 5.5, 7.6, 8, 8.4, 10.5]) {
        const m = await page.evaluate((v) => {
          const r = document.querySelector('#gauge-range'); if (v > +r.max) return null; r.value = v; r.dispatchEvent(new Event('input'));
          const B = (q) => document.querySelector(q).getBoundingClientRect(), ppc = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc')), floor = B('#gauge-body').bottom, bear = B('#gauge-bear');
          const hit = (a, b) => a.width && b.width && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
          const one = [...document.querySelectorAll('#gauge-ruler text')].find((t) => t.textContent === '1'), bar = document.querySelector('#gauge-bar');
          return { pose: document.querySelector('#gauge-bear').dataset.pose, tick: Math.abs(floor - (+one.getAttribute('y') - 4) - ppc - B('#gauge-body').top) < 0.1, bar: bar.hidden || Math.abs(floor - B('#gauge-bar').top - JSON.parse(document.querySelector('#data').textContent).bar * ppc) < 0.6,
            hit: ['#gauge-cm', '#gauge-say', '#gauge-bar-say', '#gauge-tip', '#gauge-less', '#gauge-more', '#gauge-grip'].filter((q) => hit(bear, B(q))), clash: ['#gauge-close', '#gauge-more', '#gauge-save'].filter((q) => hit(B('#gauge-grip'), B(q))) };
        }, v);
        if (m) assert.deepEqual(m, { pose: v < 7 ? 'cry' : v < 10 ? 'puzzled' : 'sleep', tick: true, bar: true, hit: [], clash: [] }, `${w}×${h} 이불 ${v}cm`);
      }
      if (shots && h === 844) { await page.locator('#gauge-range').fill('5.4'); await page.waitForTimeout(300); await page.screenshot({ path: new URL('../docs/screenshots/12-measure-bed.png', import.meta.url).pathname }); }
      await page.locator('#gauge-save').click(); await page.waitForFunction(() => document.querySelector('#bed-card').naturalWidth === 1080);
      assert.match(await page.locator('#bed-card').getAttribute('alt'), /결과 카드/); if (shots && h === 844) await page.locator('#bed-card').screenshot({ path: new URL('../docs/screenshots/13-bed-card.png', import.meta.url).pathname }); await ctx.close(); pass(`${w}×${h}: 줄자 눈금·기준선·곰돌이·결과 카드`);
    }),
    (async () => {
      const { ctx, page } = await open(phone(390, 664)); await page.locator('#fit-open').click(); await page.locator('#fit-turn').click();
      await page.locator('#fit-range').focus(); await page.keyboard.press('End');
      assert.match(await page.locator('#fit-how').innerText(), /세웠다면/); assert.ok(await page.locator('#fit-save').isDisabled());
      await page.evaluate(() => localStorage.setItem('ppc', '78')); await page.reload(); assert.equal(await page.locator('#scale').innerText(), '어림 크기');
      await ctx.close(); pass('방향을 헷갈려 7.0px/mm를 넘으면 저장을 막고 알려 줌, 예전에 잘못 저장된 값은 버림');
    })(),
    (async () => {
      const { ctx, page } = await open(phone(390, 844), '?demo=error', false), $ = (q) => page.locator(q);
      const only = async (state) => { await page.waitForFunction((s) => document.querySelector('#status').dataset.state === s, state, { timeout: 8000 }); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#status .state')].filter((e) => e.offsetParent !== null || e.getClientRects().length).map((e) => e.dataset.for)), state === 'ok' ? [] : [state]); };
      const inView = () => page.evaluate(() => { const r = [...document.querySelectorAll('#status .state')].find((e) => e.getClientRects().length).getBoundingClientRect(); return r.top > 0 && r.bottom <= innerHeight && scrollY === 0; });
      await only('error'); assert.match(await $('#error-text').innerText(), /HTTP 503/); assert.ok(await $('#retry').isVisible());
      await page.goto(base + '?demo=empty'); await only('empty'); assert.ok(await $('#empty-reset').isVisible()); assert.match(await $('#said').innerText(), /안내가 없어요/); await $('#empty-reset').click(); await only('ok');
      // 늦음: 1.5초 뒤에 뜨고, 기다리거나 취소할 수 있다
      let t0 = Date.now(); await page.goto(base + '?demo=slow'); await only('slow'); assert.ok(Date.now() - t0 >= 1400, '늦음 안내가 너무 빠름'); await $('#slow-wait').click(); await only('ok');
      await page.goto(base + '?demo=slow'); await only('slow'); await $('#slow-stop').click(); await only('ok'); assert.match(await $('#status-text').textContent(), /멈췄어요/); await page.waitForTimeout(5000); await only('ok');
      let late; await page.route('**/topper.json', async (r) => { late = r; }); await page.goto(base); await only('slow'); assert.ok(await inView()); await late.continue(); await only('ok'); await page.unroute('**/topper.json');
      await page.route('**/topper.json', (r) => r.fulfill({ status: 500 })); await page.goto(base); await only('error'); assert.match(await $('#error-text').innerText(), /HTTP 500/); assert.ok(await inView(), '오류 안내가 첫 화면에 안 보임');
      await page.unroute('**/topper.json'); await $('#retry').click(); await only('ok');
      const alter = (f) => page.route('**/topper.json', (r) => r.fulfill({ json: f(structuredClone(data)) }));
      await alter((d) => ({ ...d, guides: [] })); await page.goto(base); await only('empty'); await page.unroute('**/topper.json');
      await alter((d) => ({ ...d, latestWeek: '2099-01-04' })); await page.goto(base); await only('new'); assert.match(await $('#new-text').innerText(), /2099-01-04/); assert.equal(await $('#reload').innerText(), '새로 고치기'); await page.unroute('**/topper.json');
      await page.route('**/topper.json', (r) => r.fulfill({ body: '{깨짐' })); await page.goto(base); await only('error'); assert.match(await $('#error-text').innerText(), /깨져/); await page.unroute('**/topper.json');
      await page.route('**/topper.json', (r) => r.abort()); await page.goto(base); await only('error'); assert.match(await $('#error-text').innerText(), /연결/); assert.ok(await $('.rows .name').count() >= data.products.length);
      await ctx.close(); pass('불러오는 중·느림·빈 결과·새 주 안내, 실제 HTTP 500·끊김·깨진 자료와 다시 시도');
    })(),
    (async () => {
      const { ctx, page, errors } = await open(phone(390, 844)); const $ = (q) => page.locator(q);
      const gap = () => page.evaluate(() => { const p = document.querySelector('#topper svg > path[data-p="out"]'), W = innerWidth; let y = -1e9; for (let i = 0; i <= 300; i++) { const q = p.getPointAtLength(i * 3); if (q.x > W * .3 && q.x < W * .7 && q.y < -2) y = Math.max(y, q.y); } return -y / parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc')); });
      const left = {};
      for (const v of [5, 8, 13]) {
        await $('#range').fill(String(v)); await page.waitForTimeout(900); const b = await $('#press').boundingBox();
        await page.mouse.move(b.x + 20, b.y + 20); await page.mouse.down(); await page.waitForTimeout(900); left[v] = await gap();
        assert.match(await $('#feel').innerText(), new RegExp(`${v}cm면[\\s\\S]*${N}개 중 ${met(v)}개 통과[\\s\\S]*참고용[\\s\\S]*실측값이 아니에요`)); await page.mouse.up(); await page.waitForTimeout(1600);
      }
      assert.ok(left[5] < 0.8 && Math.abs(left[8] - 3.6) < 0.2 && Math.abs(left[13] - 8.6) < 0.2, `남은 두께 ${JSON.stringify(left)}`);
      await page.waitForTimeout(1500); assert.ok(Math.abs(await gap() - 13) < 0.15, '누른 뒤 돌아오지 않음'); await $('#feel').waitFor({ state: 'hidden' });
      await $('#range').fill('5'); await page.waitForTimeout(700); const t = await $('#topper').boundingBox();
      await page.mouse.move(150, t.y + 30); await page.mouse.down(); await page.waitForTimeout(900); assert.ok(await gap() < 0.8, '윗면을 꾹 눌러도 안 꺼짐'); assert.ok(await $('#feel').isVisible()); await page.mouse.up();
      await $('#press').focus(); await page.keyboard.press('Enter'); assert.ok(await $('#feel').isVisible()); assert.equal(await $('#cm').innerText(), '5'); assert.deepEqual(errors, []);
      await ctx.close(); pass(`꾹 눌러 보기: 남은 두께 5cm→${left[5].toFixed(1)}, 8cm→${left[8].toFixed(1)}, 13cm→${left[13].toFixed(1)}, 버튼·윗면·키보드 모두 동작`);
    })(),
    (async () => {
      const { ctx, page, errors } = await open(phone(390, 844)); const $ = (q) => page.locator(q);
      const want = data.products.filter((p) => !passes(p.max)).length, thinSay = (await $('#thin-title').innerText()).match(/(\d+)개 중 (\d+)개\((\d+)%\)/).slice(1).map(Number);
      assert.deepEqual(thinSay, [data.products.length, want, Math.round(want / data.products.length * 100)]);
      // AI별 기둥: 원자료의 가운데값과 같고, 그려진 높이가 실제 cm다
      const g0 = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc')));
      const cols = await page.evaluate(() => [...document.querySelectorAll('#ais button')].map((e) => [Number(e.dataset.cm), e.getBoundingClientRect().height, e.scrollWidth > e.clientWidth]));
      assert.deepEqual(cols.map((c) => c[0]), mids); for (const [c, h, cut] of cols) { assert.ok(Math.abs(h - c * g0) < 0.5, `${c}cm 기둥 높이 ${h}`); assert.ok(!cut); }
      assert.equal(await $('#thin li:visible').count(), want); assert.equal(await $('#thin li .meta a[href*="genrank.com/ko-kr/e/"]').count(), want);
      await page.evaluate(() => scrollTo(0, 0)); assert.ok(await $('#compare-open').isDisabled());
      for (const i of [0, want]) await $('.pick').nth(i).click();
      await $('#own-name').fill(shots ? '보고 있는 토퍼' : '<b>내가 본</b> 토퍼'); await $('#own-cm').selectOption('9.5'); await $('#own button').click();
      await $('#picks input').first().fill('배송 3일'); await page.reload();
      assert.equal(await $('#picks > li').count(), 3); assert.equal(await $('#picks input').first().inputValue(), '배송 3일'); assert.equal(await $('#picks b').count(), 0); assert.equal(await $('.pick[aria-pressed=true]').count(), 2);
      assert.match(await $('#picks a').first().getAttribute('href'), /^https:\/\/search\.shopping\.naver\.com\/search\/all\?query=[\w%]+$/);
      await $('#compare-open').click(); const ppc = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc')));
      const hs = await page.evaluate(() => [...document.querySelectorAll('#stack li')].map((e) => [parseFloat(e.querySelector('b').textContent), e.getBoundingClientRect().height, Math.round(e.getBoundingClientRect().bottom)]));
      assert.ok(hs.length >= 2); for (const [c, h] of hs) assert.ok(Math.abs(h - c * ppc) < 0.5, `${c}cm 비교 높이`); assert.equal(new Set(hs.map((h) => h[2])).size, 1); assert.ok(hs[0][2] <= 844);
      if (shots) await page.screenshot({ path: new URL('../docs/screenshots/8-compare.png', import.meta.url).pathname });
      await page.keyboard.press('Escape'); assert.ok(await $('#compare').isHidden()); await $('#picks .acts button:not(.see)').first().click(); assert.equal(await $('#picks > li').count(), 2);
      await page.locator('#range').fill('10'); assert.equal(decodeURIComponent(await $('#naver').getAttribute('href')).split('=')[1], '바닥 토퍼 10cm'); assert.equal(decodeURIComponent(await $('#coupang').getAttribute('href')), 'https://www.coupang.com/np/search?q=바닥 토퍼 10cm');
      const [file] = await Promise.all([page.waitForEvent('download'), $('#remind').click()]), ics = await readFile(await file.path(), 'utf8'), at = ics.match(/DTSTART:(\d{4})(\d\d)(\d\d)T020000Z/);
      const d = new Date(Date.UTC(+at[1], at[2] - 1, +at[3])); assert.equal(d.getUTCDay(), 1); assert.ok(d - Date.now() < 8 * 864e5 && d > Date.now() - 864e5); assert.ok(ics.split('\r\n').every((l) => Buffer.byteLength(l) <= 75)); assert.ok(!ics.includes('@gmail'));
      await page.evaluate(() => localStorage.setItem('week', '2026-01-04')); await page.reload(); assert.match(await $('#since').innerText(), /2026-01-04/);
      await page.evaluate(() => localStorage.setItem('picks', '{깨짐')); await page.reload(); assert.ok(await $('#picks-none').isVisible()); assert.deepEqual(errors, []);
      await ctx.close(); pass('첫 화면 발견 → 목록 펼침, 후보 담기·메모·직접 입력·겹쳐 비교, 쇼핑 검색, 월요일 .ics, 지난 방문 안내');
    })(),
    (async () => {
      const { ctx, page, errors } = await open(phone(390, 844)); const $ = (q) => page.locator(q); for (const q of ['#gauge-open', '#gauge-again', '#bed h2']) assert.equal(await $(q).innerText(), '내 이불 두께 재기');
      assert.match(await $('#bed .sub-line').innerText(), /가로·세로 크기가 아니라.*옆면 높이\(cm\)만/); await $('#gauge-open').click(); assert.equal(await $('#gauge-title').innerText(), '내 이불 두께 재기');
      const ppc = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc'))), mat = async () => (await $('#gauge-mat').boundingBox()).height / ppc;
      await $('#gauge-range').fill('3.4'); assert.ok(Math.abs(await mat() - 3.4) < 0.03); assert.match(await $('#gauge-say').innerText(), said(3.4));
      const y = (await $('#gauge-mat').boundingBox()).y; await page.mouse.move(150, y + 40); await page.mouse.down(); await page.mouse.move(150, y + 40 - ppc, { steps: 6 }); await page.mouse.up(); assert.equal(await $('#gauge-cm').innerText(), '4.4');
      await $('#gauge-less').click(); await $('#gauge-save').click(); assert.match(await $('#bed-say').innerText(), /지금 4\.3cm/); await page.reload(); assert.match(await $('#intro').innerText(), /4\.3cm/);
      const [line, floor] = [await $('#now').boundingBox(), await $('#topper').boundingBox()]; assert.ok(Math.abs((floor.y + floor.height - line.y) / ppc - 4.3) < 0.08, '지금 두께 선 위치');
      if (shots) { await $('#ai-title').scrollIntoViewIfNeeded(); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(500); await page.screenshot({ path: new URL('../docs/screenshots/9-my-bed.png', import.meta.url).pathname }); }
      const [img] = await Promise.all([page.waitForEvent('download'), $('#bed-share').click()]); assert.ok((await readFile(await img.path())).length > 20000);
      // 카드 단면: 모두 1cm = 10px, 기준선 높이가 같고, 미달만 빗금이 있고, 내 이불 선과 차이가 맞다
      const figs = await page.evaluate(() => [...document.querySelectorAll('.tops > li')].map((li) => { const f = li.querySelector('.fig'), R = (q) => f.querySelector(q)?.getBoundingClientRect(), s = R('svg'), p = li.querySelector('.plus');
        return { t: Number(f.dataset.cm), h: s.height / 10, bar: (s.bottom - R('.line').top) / 10, mine: (s.bottom - R('.mine').top) / 10, lack: (R('.lack')?.height ?? 0) / 10, plus: p.innerText, min: Number(p.dataset.min), cut: li.scrollWidth > li.clientWidth + 1 }; }));
      const bar = await page.evaluate(() => JSON.parse(document.querySelector('#data').textContent).bar); assert.equal(figs.length, data.products.length);
      for (const f of figs) { assert.ok(Math.abs(f.h - f.t) < 0.05 && Math.abs(f.bar - bar) < 0.25 && Math.abs(f.mine - 4.3) < 0.25, JSON.stringify(f)); assert.ok(Math.abs(f.lack - Math.max(0, bar - f.t)) < 0.05); assert.ok(!f.cut); if (f.min === f.t) assert.ok(f.plus.includes(`${+(f.t - 4.3).toFixed(1)}cm 두꺼워져요`), f.plus); }
      if (shots) { await $('#thin-title').evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 20)); await page.waitForTimeout(300); await page.screenshot({ path: new URL('../docs/screenshots/11-cards-my-bed.png', import.meta.url).pathname }); }
      await $('.pick').first().click(); assert.ok(await $('#compare-open').isEnabled()); await $('#compare-open').click(); assert.match(await $('#stack').innerText(), /내 이불/); assert.deepEqual(errors, []); await ctx.close();
      for (const [w, h] of [[320, 480], [390, 600]]) { const o = await open(phone(w, h)); await o.page.locator('#gauge-open').click(); await o.page.locator('#gauge-range').focus(); await o.page.keyboard.press('End');
        assert.deepEqual(await o.page.evaluate(() => [...document.querySelectorAll('#gauge button,#gauge input')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < 0 || b.right > innerWidth || b.bottom > innerHeight || Math.min(b.width, b.height) < 43.5; }).map((e) => e.id)), [], `${w}×${h} 재기 화면`); assert.ok((await o.page.locator('#gauge-mat').boundingBox()).y >= 0); await o.ctx.close(); }
      const ip = await open(phone(390, 844, { deviceScaleFactor: 3, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' })); assert.equal(await ip.page.locator('#scale').innerText(), '아이폰 규격 크기');
      assert.ok(Math.abs(await ip.page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc'))) - 460 / 3 / 2.54) < 0.01); await ip.ctx.close();
      pass('내 이불 두께 재기: 선 높이 = 표시 cm, 저장·결과 그림·비교에 반영, 작은 화면에서도 조작 가능, 아이폰은 카드 없이 규격으로 맞춤');
    })(),
    // 첫 화면: 기준선은 실물 높이에 있고, 글·버튼·손잡이·곰돌이가 서로 겹치지 않는다
    ...[[390, 844], [390, 664], [360, 740], [360, 640], [320, 568], [768, 1024], [1280, 800]].map(async ([w, h]) => {
      const { ctx, page, errors } = await open(phone(w, h), '', 'line'), $ = (q) => page.locator(q), bar = await page.evaluate(() => JSON.parse(document.querySelector('#data').textContent).bar);
      const see = () => page.evaluate(() => { const box = (q) => document.querySelector(q).getBoundingClientRect(), vis = (e) => e.getClientRects().length, hit = (a, b) => a.width && b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1, k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc')), floor = box('#topper').bottom, line = document.querySelector('#line'), y = line.getBoundingClientRect().top, chip = line.firstElementChild.getBoundingClientRect(), texts = ['#head', '.controls', '#reach-who', '#reach-gap', '#why9', '.scale-row', '.src'];
        return { over: document.documentElement.scrollWidth - innerWidth, on: !line.hidden, goal: (floor - y) / k, off: document.querySelector('#line-out').textContent, mat: box('#topper').height / k, room: floor / k, say: document.querySelector('#reach-gap').textContent,
          clash: [...texts.flatMap((a, i) => texts.slice(i + 1).map((b) => [a, b])), ...texts.map((a) => [a, '#bed-grip']), ['#bear', '.src'], ['#bear', '#bed-grip'], ['#stand', '#bear'], ['#mode', 'h1'], ['#mode', '.controls']].filter(([a, b]) => hit(box(a), box(b))).map(String), crossed: line.hidden ? [] : [...texts, '#mode'].filter((q) => { const b = box(q); return b.width && b.top < y + 8 && b.bottom > y - 4 || hit(b, chip); }),
          cut: [...document.querySelectorAll('#reach-gap,#why9,.scale-row>*,#intro,#press,.stand span,.goal span')].filter((e) => vis(e) && (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' || e.getBoundingClientRect().right > innerWidth)).map((e) => e.textContent), small: [...document.querySelectorAll('.room button,.room select')].filter((e) => vis(e) && e.getBoundingClientRect().height < 43.5).map((e) => e.id), week: vis(document.querySelector('.src .week')) > 0 }; });
      assert.match(await $('#intro').innerText(), /자취방/); assert.equal(await $('#choose').inputValue(), 'bed'); assert.ok(await $('#stand').isVisible()); await page.waitForTimeout(900);
      for (const cm of [3, 0.5, 5.5, 7, +(bar - 0.1).toFixed(1), bar, 12.4]) {
        await $('#bed-range').fill(String(cm)); await page.waitForTimeout(700); const m = await see(), gap = +(bar - cm).toFixed(1), at = `${w}×${h} ${cm}cm`;
        assert.equal(m.over, 0, at); assert.ok(Math.abs(m.mat - Math.min(cm, m.room)) < 0.06, `${at} 그린 높이 ${m.mat}`); assert.equal(m.say, gap > 0 ? `${gap}cm 모자라요` : gap ? `${-gap}cm 넘었어요` : '기준선에 딱!'); assert.deepEqual([m.clash, m.crossed, m.cut, m.small], [[], [], [], []], at); assert.ok(m.week);
        if (m.on) assert.ok(Math.abs(m.goal - bar) < 0.08, `${at} 기준선 ${m.goal}`); else assert.match(m.off, /기준선은 화면/); if (h >= 640) assert.ok(m.on, `${at} 기준선이 안 보임`);
      }
      // 손잡이를 끌면 실물 cm만큼 바뀌고 저장된다. 다음 할 일은 기준선을 넘는 토퍼
      await $('#bed-range').fill('3'); const k = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc'))), g = await $('#bed-grip').boundingBox(); await page.mouse.move(g.x + 20, g.y + 30); await page.mouse.down(); await page.mouse.move(g.x + 20, g.y + 30 - k, { steps: 6 }); await page.mouse.up();
      assert.equal(await $('#reach-who').innerText(), '내 이불 4cm'); assert.ok(await $('#stand').isHidden()); await page.reload(); assert.equal(await $('#reach-who').innerText(), '내 이불 4cm');
      const p = data.products.reduce((a, b) => (b.max < a.max ? b : a)); await $('#choose').selectOption(p.slug); assert.match(await $('#reach-who').innerText(), new RegExp(`${p.max}cm$`)); assert.equal(await $('#reach-gap').innerText(), `${+(bar - p.max).toFixed(1)}cm 모자라요`); assert.ok(await $('#bed-grip').isHidden());
      await $('#why9').click(); assert.equal(await $('#tally').innerText(), vote(p.max)); assert.equal(await $('.v').count(), mids.length); await $('#mode').click(); assert.equal(await $('#choose').inputValue(), 'bed');
      await $('#fit-line').click(); await $('#fit-cancel').click(); await $('#press').click(); await page.waitForFunction(() => Math.abs(document.querySelector('#thin-title').getBoundingClientRect().top) < 60); assert.equal(await $('#filter-t').inputValue(), 'ok');
      assert.deepEqual(errors, []); await ctx.close(); pass(`${w}×${h} 첫 화면: 기준선 ${bar}cm가 실물 높이, 이불을 대면 모자란 cm, 겹침 0, 투표·통과 토퍼로 이어짐`);
    }),
    // AI 투표 화면: 한 가지 선택 → 눌러서 판정 → 영수증 → 다음 할 일
    ...[[390, 844], [390, 664], [320, 568], [1280, 800]].map(async ([w, h]) => {
      const { ctx, page, errors } = await open(phone(w, h), '', false), $ = (q) => page.locator(q); await page.waitForTimeout(1000);
      const m = await page.evaluate(() => { const R = (q) => document.querySelector(q).getBoundingClientRect(), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1, vis = (e) => e.getClientRects().length;
        return { over: document.documentElement.scrollWidth - innerWidth, picks: [...document.querySelectorAll('.controls>*')].filter(vis).map((e) => e.id), clash: [['.src', '.controls'], ['.score', '.controls'], ['#tally', '.find'], ['.board', '.src'], ['#bear', '.board'], ['.score', 'header'], ['#mode', 'h1'], ['#mode', '.controls']].filter(([a, b]) => hit(R(a), R(b))),
          small: [...document.querySelectorAll('button,summary,input:not([type=radio]),select,.ask label,.bar4 a,.go,.find,.name,.shops a,.acts a,.chips a,.links a,.meta a,.src a')].filter((e) => vis(e) && e.getBoundingClientRect().height < 43.5).map((e) => e.id || e.className || e.textContent), h1: R('h1').height < 45 || innerWidth > 700, find: R('.find').height, cut: [...document.querySelectorAll('.board b,.board em,.board small,#intro,#tally,.vote .src span')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.closest('.src') || e.getBoundingClientRect().right > innerWidth).map((e) => e.textContent), spill: [...document.querySelectorAll('.board>*,.strip li>*')].filter((e) => { const a = e.getBoundingClientRect(), b = e.parentElement; return e.getClientRects().length && (a.width > b.clientWidth + 1 || e.scrollWidth > e.clientWidth + 1); }).map((e) => e.textContent), src: R('.vote .src').height, week: document.querySelector('.vote .src').innerText.includes('측정 주') && R('.src .week').width > 0, boards: [...document.querySelectorAll('.board')].map((e) => [e.getBoundingClientRect().top >= 0 && e.getBoundingClientRect().bottom < innerHeight, e.querySelector('b').textContent]), folded: [...document.querySelectorAll('.fold')].every((d) => !d.open), first: document.querySelector('#choose').value }; });
      assert.equal(m.over, 0); assert.deepEqual(m.picks, ['choose', 'press']); assert.deepEqual(m.clash, [], `${w}×${h} 첫 화면 겹침`); assert.deepEqual(m.small, []); assert.ok(m.h1 && m.folded && m.find < 60 && m.src < 50 && m.week, JSON.stringify(m)); assert.deepEqual(m.cut, []); assert.deepEqual(m.spill, [], `${w}×${h} 팻말 글자가 넘침`);
      const start = data.products.find((p) => p.slug === m.first); assert.match(await $('#intro').innerText(), /자취방/); assert.equal(await $('#tally').innerText(), vote(start.max));
      assert.deepEqual(m.boards, mids.map((c) => [true, c <= start.max ? '돼' : '안 돼']), '팻말이 첫 화면에 없거나 표가 틀림');
      // 팻말을 누르면 그 AI가 실제로 쓴 문장과 원문 링크가 나온다
      for (const v of await $('.v').all()) { await v.click(); const say = (await $('#why q').innerText()).trim(), g = data.guides.find((x) => x.quote === say); assert.ok(g, say); assert.ok((await v.getAttribute('aria-label')).includes(`${g.cm}cm부터`)); assert.ok((await $('#why').innerText()).includes(g.week)); assert.equal(await $('#why a').last().getAttribute('href'), `${data.url}#model-answers`); const b = await $('#why').boundingBox(); assert.ok(b.y >= (await v.locator('.board').boundingBox()).y + 40 && b.y + b.height <= h, '근거 카드가 화면 밖'); }
      await $('.why-x').click(); assert.ok(await $('#why').isHidden());
      // 두께만 아는 토퍼도 투표한다. 가장 두꺼운 토퍼에서도 곰돌이와 팻말이 겹치지 않는다
      for (const t of [5, 8, 9, 13]) { await $('#choose').selectOption(`cm-${t}`); assert.equal(await $('#tally').innerText(), vote(t)); assert.equal(await $('.v.yes').count(), yes(t)); await page.waitForTimeout(900); assert.ok(await page.evaluate(() => { const a = document.querySelector('#bear').getBoundingClientRect(), t = document.querySelector('#topper').getBoundingClientRect(); return [...document.querySelectorAll('.board')].every((b) => b.getBoundingClientRect().bottom <= a.top + 6) && a.bottom <= t.top + 14; }), `${w}×${h} ${t}cm 곰돌이 자리`); }
      const thinOne = data.products.reduce((a, b) => (b.max < a.max ? b : a)), thick = data.products.reduce((a, b) => (b.max > a.max ? b : a)), bar = await page.evaluate(() => JSON.parse(document.querySelector('#data').textContent).bar);
      for (const p of [thinOne, thick]) {
        await page.evaluate(() => scrollTo(0, 0)); await $('#choose').selectOption(p.slug); assert.equal(await $('#tally').innerText(), vote(p.max)); await $('#press').click(); await page.waitForFunction(() => { const y = document.querySelector('#receipt').getBoundingClientRect().top; return Math.abs(y) < 60; });
        const text = await $('#paper').innerText();
        for (const s of [p.short, `${p.max}cm`, `${N}개 중 ${met(p.max)}개 통과`, p.seen[0].quote, data.latestWeek, vote(p.max), passes(p.max) ? '통과' : '탈락', `${bar}cm부터`, '실측값이 아니에요', '출처: GenRank.com', 'GenRank 공식 결과 아님']) assert.ok(text.includes(s), `영수증에 ‘${s}’ 없음`);
        // 고른 만큼 실제로 눌린다: 그림의 가운데 높이와 영수증의 숫자가 같다
        const seen = [];
        for (const [kg, pose] of [['light', 'back'], ['mid', 'side'], ['heavy', 'side']]) {
          await page.locator(`#receipt input[value=${kg}]`).check(); await page.locator(`#receipt input[value=${pose}]`).check(); await page.waitForTimeout(1300);
          const v = await page.evaluate(() => { const e = document.querySelector('#r-slab path[data-p="out"]'), W = document.querySelector('#r-slab').clientWidth; let y = -1e9; for (let i = 0; i <= 500; i++) { const q = e.getPointAtLength(i); if (q.x > W * .4 && q.x < W * .6 && q.y < -2) y = Math.max(y, q.y); } return [-y / 16, parseFloat(document.querySelector('.r-rows').innerText.match(/약 ([\d.]+)cm/)[1])]; });
          assert.ok(Math.abs(v[0] - v[1]) < 0.3, `그림 ${v[0]}cm, 글 ${v[1]}cm`); seen.push(v[1]);
        }
        assert.ok(seen[0] > seen[1] && seen[1] >= seen[2], `눌림 순서 ${seen}`); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
      }
      // 다음 할 일: 통과했으면 가격, 떨어졌으면 통과한 토퍼 목록
      assert.match(await $('#act-next').getAttribute('href'), /^https:\/\/search\.shopping\.naver\.com/); await $('#choose').selectOption(thinOne.slug); await $('#act-next').click(); await page.waitForTimeout(900);
      const left = await page.evaluate(() => [...document.querySelectorAll('#list .tops>li')].filter((e) => e.getClientRects().length).map((e) => +e.querySelector('.pick').dataset.max)); assert.equal(left.length, data.products.filter((p) => passes(p.max)).length); assert.ok(left.every(passes)); assert.ok(Math.abs((await $('#thin-title').boundingBox()).y) < 60); await $('#choose').selectOption(thick.slug);
      assert.match(await $('#act-more').getAttribute('href'), new RegExp(`^products/${thick.slug}/`)); assert.equal(await $('#act-source').getAttribute('href'), `${data.url}#model-answers`);
      await $('#act-save').click(); assert.match(await $('#picks-count').innerText(), /1\/5/); assert.equal(await $('#picks > li').count(), 1); assert.match(await $('.news').innerText(), /이번 주/);
      // 링크: 복사가 막혀도 주소가 보이고, 열면 같은 조건의 영수증이 나온다
      await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copied = t; } }, configurable: true }); }); await $('#act-copy').click(); const link = await page.evaluate(() => window.copied); assert.match(link, new RegExp(`/products/${thick.slug}/\\?w=heavy&p=side$`));
      await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error(); }; }); await $('#act-copy').click(); assert.equal(await $('#act-link').inputValue(), link);
      const other = await open(phone(w, h), link.slice(base.length), false); assert.ok(await other.page.locator('#receipt input[value=heavy]').isChecked()); assert.equal(await other.page.locator('#r-body').innerText(), await $('#r-body').innerText()); assert.equal(await other.page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0); assert.deepEqual(other.errors, []); await other.ctx.close();
      // 다시 열면 마지막 토퍼와 비교함이 남아 있다
      await page.goto(base); assert.equal(await $('#choose').inputValue(), thick.slug); assert.equal(await $('#picks > li').count(), 1); assert.equal(await $('#recent button').first().innerText(), thinOne.short); await $('#recent button').first().click(); assert.ok((await $('#r-head').innerText()).includes(thinOne.short));
      assert.deepEqual(errors, []); await ctx.close(); pass(`${w}×${h}: 토퍼 고르기 → 눌림 → 영수증 → 저장·링크·상세·원문, 다시 열어도 그대로`);
    }),
    // 다시 온 사람: 새 주에 표가 달라지면 첫 줄에서 알리고, 내 두께 링크도 같은 결과로 열린다
    (async () => {
      const { ctx, page, errors } = await open(phone(390, 844), '', false), $ = (q) => page.locator(q), p = data.products[0], put = (n) => page.evaluate(([p, n]) => localStorage.setItem('picks', JSON.stringify([{ id: p.slug, name: p.short, min: p.min, cm: p.max, memo: '', v: { week: '2020-01-05', yes: n, was: null } }])), [p, n]);
      await put(yes(p.max) + 1); await page.reload(); assert.equal(await $('#intro').innerText(), `${p.short} ‘돼’ ${yes(p.max) + 1}표 → ${yes(p.max)}표`); await page.reload(); assert.match(await $('#intro').innerText(), /표 →/);
      await put(yes(p.max)); await page.reload(); assert.match(await $('#intro').innerText(), /표는 그대로예요/);
      await page.evaluate(() => localStorage.removeItem('picks')); await page.goto(base + '?t=cm-9&w=heavy&p=back'); assert.equal(await $('#tally').innerText(), vote(9)); assert.ok(await $('#receipt input[value=heavy]').isChecked()); assert.match(await $('#paper').innerText(), /내 9cm 토퍼/);
      await $('#act-save').click(); assert.match(await $('#intro').innerText(), /저장한 토퍼 1개/); await page.goto(base + '?show=pass'); assert.equal(await $('#filter-t').inputValue(), 'ok');
      // 10주 도장과 AI별 표는 원자료와 같다
      const first0 = await page.evaluate(() => JSON.parse(document.querySelector('#data').textContent).first), top = data.products.find((x) => x.slug === first0), weeks = new Set(top.seen.map((s) => s.week)); assert.equal(await $('.weeks .on').count(), weeks.size); assert.equal(await $('.weeks li').count(), data.weeks.length);
      const rows = await page.evaluate(() => [...document.querySelectorAll('.split tbody tr')].map((r) => [...r.querySelectorAll('b')].map((b) => parseInt(b.textContent)))); assert.equal(rows.reduce((a, r) => a + r[1], 0), N); assert.equal(rows[0][0], Math.max(...Object.values(Object.groupBy(data.products.flatMap((x) => [...new Set(x.seen.map((s) => s.ai))]), (a) => a)).map((l) => l.length)));
      assert.deepEqual(errors, []); await ctx.close(); pass('다시 열면 바뀐 표를 알림, 내 두께로 투표·공유, 10주 도장과 AI별 표가 원자료와 같음');
    })(),
    (async () => {
      const { ctx, page, errors } = await open(phone(390, 844), '', false), $ = (q) => page.locator(q), shown = () => page.evaluate(() => [...document.querySelectorAll('#list .tops>li')].filter((e) => e.getClientRects().length).length);
      assert.equal(await shown(), data.products.length); await $('#filter-t').selectOption('10'); assert.equal(await shown(), data.products.filter((p) => p.max >= 10).length);
      await $('#filter-q').fill('없는이름'); assert.equal(await shown(), 0); assert.equal(await $('#list').getAttribute('data-state'), 'empty'); assert.ok(await $('#filter-empty').isVisible()); await $('#filter-reset').click(); assert.equal(await shown(), data.products.length); assert.ok(await $('#filter-empty').isHidden());
      for (let i = 0; i < 6; i++) await $('#list .pick').nth(i).click(); assert.equal(await $('#picks > li').count(), 5); assert.match(await $('#list .pick').nth(5).innerText(), /꽉 찼어요/); await page.waitForTimeout(2400); assert.equal(await $('#list .pick').nth(5).innerText(), '비교함에 넣기');
      await $('#act-save').click(); assert.match(await $('#act-say').innerText(), /비교함(은 5개까지|에서 뺐)/);
      const src = await $('#source').innerText(); for (const s of [data.data_source.endpoint, data.data_source.week, data.data_source.raw_cache_path]) assert.ok(src.includes(s), s); assert.equal(await $('#source time').getAttribute('datetime'), data.data_source.fetched_at);
      assert.deepEqual(errors, []); await ctx.close(); pass('목록 거르기와 빈 결과·초기화, 비교함 5개까지, 자료 출처 표시');
    })(),
    (async () => {
      const paths = [...data.products.map((p) => `products/${p.slug}/`), ...Array.from({ length: 9 }, (_, i) => `thickness/${i + 5}cm/`), ...(await (await fetch(base + 'sitemap.xml')).text()).match(/ai\/[\w-]+\//g) ?? []], seen = { title: new Set(), desc: new Set() };
      const { ctx, page, errors } = await open(phone(390, 844)); const linked = await page.evaluate(() => [...document.querySelectorAll('main a')].map((a) => a.getAttribute('href')));
      for (const p of paths) {
        assert.ok(linked.includes(p), `메인에서 ${p}로 가는 링크 없음`);
        await page.goto(base + p);
        const m = await page.evaluate(() => ({ title: document.title, desc: document.querySelector('meta[name=description]').content, over: document.documentElement.scrollWidth - innerWidth, source: document.body.innerText.includes('출처: GenRank.com') && document.body.innerText.includes('GenRank 공식 결과 아님'), gen: document.querySelectorAll('a[href*="genrank.com"]').length, small: [...document.querySelectorAll('button,summary,.go,.crumb a,.chip,.shops a,.chips a,.links a,.meta a,.bar4 a,.ask label')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.className || e.textContent), slab: document.querySelector('#topper svg path[data-p="out"]').getBBox().height / parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ppc')), cm: +document.querySelector('#topper').dataset.cm, bad: [...document.querySelectorAll('a[href^="../"]')].map((a) => a.href) }));
        assert.equal(m.over, 0, p); assert.ok(m.source && m.gen >= 1, p); assert.deepEqual(m.small, [], p); assert.ok(Math.abs(m.slab - m.cm) < 0.03, `${p} ${m.slab}`); seen.title.add(m.title); seen.desc.add(m.desc);
        for (const u of new Set(m.bad)) if (!open[u]) { open[u] = 1; assert.equal((await page.request.get(u)).status(), 200, `${p} → ${u}`); }
      }
      assert.equal(seen.title.size, paths.length); assert.equal(seen.desc.size, paths.length); assert.deepEqual(errors, []);
      await page.goto(base + `products/${data.products[0].slug}/`); await page.locator('#act-save').click(); await page.goto(base); assert.equal(await page.locator('#picks > li').count(), 1);
      await ctx.close(); pass(`제품·두께·AI 페이지 ${paths.length}개: 고유 제목·설명, 메인 연결, 깨진 링크 0, 넘침 0`);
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
    await page.locator('#range').fill('5'); await drawnCm(page); await page.locator('#press').dispatchEvent('pointerdown'); await page.waitForTimeout(900); await page.screenshot({ path: S('7-press-5cm') }); await page.evaluate(() => dispatchEvent(new Event('pointerup')));
    await page.locator('#ai-title').evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 20)); await page.waitForTimeout(1500); await page.screenshot({ path: S('10-ai-thickness') }); await page.locator('#thin-title').evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 20)); await page.waitForTimeout(300); await page.screenshot({ path: S('4-products') });
    await page.getByRole('heading', { name: 'AI는 바닥용을' , includeHidden: true }).evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 20)); await page.screenshot({ path: S('5-answers') }); await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.screenshot({ path: S('6-source-button') }); await ctx.close();
    // README의 휴대폰 화면 2장: 첫 화면, 영수증과 비교함
    const D = (n) => new URL(`../docs/${n}.png`, import.meta.url).pathname, f = await open(phone(390, 844), '', 'line'); await f.page.waitForTimeout(1200); await f.page.screenshot({ path: D('mobile-390-first') }); await f.ctx.close();
    const m = await open(phone(390, 844), '', false); await m.page.waitForTimeout(1200);
    await m.page.locator('#press').click(); await m.page.waitForTimeout(2600); await m.page.locator('#act-save').click(); await m.page.locator('#list .pick').first().click(); await m.page.locator('#paper').evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 12)); await m.page.waitForTimeout(500); await m.page.screenshot({ path: D('mobile-390-receipt') });
    await m.page.locator('#odd').evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY + 30)); await m.page.waitForTimeout(300); await m.page.screenshot({ path: S('15-ten-weeks') });
    for (const [n, q] of [['16-slow', '?demo=slow'], ['17-error', '?demo=error'], ['18-empty', '']]) { const s = await open(phone(390, 844), q, 'line'); if (q) await s.page.locator('#status .state:visible').waitFor(); else { await s.page.locator('#filter-q').fill('없는 토퍼'); await s.page.locator('#thin-title').evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 20)); } await s.page.waitForTimeout(900); await s.page.screenshot({ path: S(n) }); await s.ctx.close(); }
    { const s = await open(phone(390, 844), '', false); await s.page.locator('.v').nth(3).click(); await s.page.waitForTimeout(900); await s.page.screenshot({ path: S('19-why') }); await s.ctx.close(); }
    await m.page.locator('#mine').evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY)); await m.page.waitForTimeout(300); await m.page.screenshot({ path: S('14-my-picks') }); await m.ctx.close();
  }
  console.log(`${ok}개 묶음 통과`);
} finally { await browser.close(); close(); }
