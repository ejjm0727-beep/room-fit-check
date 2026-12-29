// 공유 그림(1200×630)을 만든다. 페이지마다 한 장. --all이 없으면 첫 화면 그림과 아직 없는 그림만.
import { mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { ais, highAi, lowAi, gap } from './shared.mjs';
import { serve } from './serve.mjs';
const at = (p) => new URL(`../${p}`, import.meta.url);
const data = JSON.parse(await readFile(at('data/topper.json'))), all = process.argv.includes('--all');
const n = data.guides.length, met = data.guides.filter((g) => g.cm <= 8).length;
const range = (p) => (p.min === p.max ? `${p.min}` : `${p.min}~${p.max}`);
const jobs = [
  { file: 'src/og.png', cm: 8, big: '맨바닥에 깔아도 돼?', small: gap ? `AI마다 말이 달라요 · ${lowAi.name} ${lowAi.cm}cm vs ${highAi.name} ${highAi.cm}cm` : `8cm 토퍼, AI 바닥 기준 ${n}개 중 ${met}개 통과`, tag: '8cm', always: true },
  ...data.products.map((p) => ({ file: `src/og/${p.slug}.png`, cm: p.max, big: p.short, small: '맨바닥에 깔아도 돼?', tag: `${range(p)}cm` })),
  // 두께·제품 그림에는 주마다 바뀌는 숫자를 넣지 않는다
  ...Array.from({ length: 9 }, (_, i) => i + 5).map((c) => ({ file: `src/og/${c}cm.png`, cm: c, big: `${c}cm 토퍼`, small: '맨바닥에 깔아도 돼?', tag: `${c}cm` })),
  ...ais.map((a) => ({ file: `src/og/ai-${a.slug}.png`, cm: 8, big: a.name, small: '바닥 토퍼는 몇 cm부터라고 했을까', tag: '' })),
].filter((j) => all || j.always || !existsSync(at(j.file)));
await mkdir(at('src/og/'), { recursive: true });
const { base, close } = await serve(), browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(base);
  await page.setContent(`<!doctype html><base href="${base}"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><link rel="stylesheet" href="style.css">
<style>:root{--ppc:34px;--floor:34px}.room{height:630px;min-height:0}.wall{display:block;padding:34px 60px 0 56px}h1{font-size:62px;letter-spacing:-.04em}.o{display:flex;justify-content:space-between;align-items:baseline}.o b{font-size:62px;letter-spacing:-.04em;background:linear-gradient(transparent 68%,rgba(239,164,158,.6) 68%)}.p{font-size:27px;font-weight:600;margin-top:2px}.s{font-size:18px;color:var(--soft)}.topper{left:48px;right:48px}</style>
<div class="room"><div class="wood"></div><div class="topper" id="topper"></div><div class="wall"><div class="o"><h1 id="big"></h1><b id="tag"></b></div><p class="p" id="small"></p><p class="s">출처: GenRank.com · 자체 분석, GenRank 공식 결과 아님</p></div></div>`);
  await page.evaluate(async () => { const { slab } = await import('/slab.js'); window.foam = slab(document.getElementById('topper')); });
  for (const j of jobs) {
    await page.evaluate(async (j) => { for (const k of ['big', 'small', 'tag']) document.getElementById(k).textContent = j[k]; document.documentElement.style.setProperty('--cm', j.cm); window.foam.size(j.cm * 34, true); await document.fonts.ready; }, j);
    await page.waitForLoadState('networkidle'); await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: at(j.file).pathname });
  }
  console.log(`공유 그림 ${jobs.length}장`);
} finally { await browser.close(); close(); }
