// 공유 그림(1200×630)을 만든다. 페이지마다 한 장. --all이 없으면 첫 화면 그림과 아직 없는 그림만.
import { mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { ais, bar, judges, score } from './shared.mjs';
import { face, stripHTML } from '../src/votes.js';
import { serve } from './serve.mjs';
const at = (p) => new URL(`../${p}`, import.meta.url);
const data = JSON.parse(await readFile(at('data/topper.json'))), all = process.argv.includes('--all');
const range = (p) => (p.min === p.max ? `${p.min}` : `${p.min}~${p.max}`);
const jobs = [
  { file: 'src/og.png', cm: 3, k: 35, goal: bar, pose: 'cry', big: '맨바닥에 깔아도 돼?', small: '폰을 이불 옆에 세워 보세요. 3cm 이불이라면', tag: `${bar - 3}cm 모자라요`, always: true },
  ...data.products.map((p) => ({ file: `src/og/${p.slug}.png`, cm: p.max, big: p.short, small: `적힌 두께 ${range(p)}cm, 맨바닥에 깔아도 돼?`, tag: score(p.max, judges), vote: p.max })),
  // 표는 주마다 바뀔 수 있어 매주 --all로 다시 그린다
  ...Array.from({ length: 9 }, (_, i) => i + 5).map((c) => ({ file: `src/og/${c}cm.png`, cm: c, big: `${c}cm 토퍼`, small: '맨바닥에 깔아도 돼?', tag: score(c, judges), vote: c })),
  ...ais.map((a) => ({ file: `src/og/ai-${a.slug}.png`, cm: 8, big: a.name, small: '바닥 토퍼는 몇 cm부터라고 했을까', tag: '' })),
].map((j) => ({ ...j, strip: j.vote ? stripHTML(j.vote, judges) : '', k: j.k ?? 14, pose: j.pose ?? (j.vote && judges.length ? face(j.vote, judges) : 'puzzled') })).filter((j) => all || j.always || !existsSync(at(j.file)));
await mkdir(at('src/og/'), { recursive: true });
const { base, close } = await serve(), browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(base);
  await page.setContent(`<!doctype html><base href="${base}"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><link rel="stylesheet" href="style.css">
<style>:root{--ppc:14px;--floor:34px}.room{height:630px;min-height:0}.wall{display:block;padding:34px 60px 0 56px}h1{font-size:62px;letter-spacing:-.04em}.o{display:flex;justify-content:space-between;align-items:baseline}.o b{font-size:62px;letter-spacing:-.04em;background:linear-gradient(transparent 68%,rgba(239,164,158,.6) 68%)}.p{font-size:27px;font-weight:600;margin-top:2px}.s{font-size:18px;color:var(--soft)}.topper{left:48px;right:48px}#lie{position:absolute;left:50%;transform:translateX(-50%);z-index:3}.o b:empty{display:none}.strip{gap:14px;margin-top:16px;flex-wrap:nowrap!important}.strip li{flex:1 1 0!important;padding:8px 4px}.strip b{font-size:38px}.strip span{font-size:21px}.strip small{font-size:18px}.goal[hidden]{display:none}.goal span{left:56px;font-size:24px;line-height:36px;padding:0 14px}</style>
<div class="room"><div class="wood"></div><div class="topper" id="topper"></div><img id="lie" alt=""><div class="goal" id="goal" hidden><span></span></div><div class="wall"><div class="o"><h1 id="big"></h1><b id="tag"></b></div><p class="p" id="small"></p><p class="s">출처: GenRank.com · 자체 분석, GenRank 공식 결과 아님</p><div id="strip"></div></div></div>`);
  await page.evaluate(async () => { const { slab } = await import('/slab.js'); window.foam = slab(document.getElementById('topper')); });
  for (const j of jobs) {
    await page.evaluate(async (j) => { for (const k of ['big', 'small', 'tag']) document.getElementById(k).textContent = j[k]; document.getElementById('strip').innerHTML = j.strip; document.documentElement.style.setProperty('--cm', j.cm);
      // 곰돌이는 표 띠와 토퍼 윗면 사이에 들어가는 크기로 눕힌다
      const lie = document.getElementById('lie'), top = 630 - 34 - j.cm * j.k, free = top - document.getElementById('strip').getBoundingClientRect().bottom - 4; lie.src = `assets/bear-${j.pose}.png`; await lie.decode(); lie.style.width = Math.min(230, free / (lie.naturalHeight / lie.naturalWidth)) + 'px'; lie.style.bottom = 34 + j.cm * j.k - 6 + 'px'; document.documentElement.style.setProperty('--ppc', j.k + 'px'); const goal = document.getElementById('goal'); goal.hidden = !j.goal; if (j.goal) { goal.style.top = 630 - 34 - j.goal * j.k + 'px'; goal.firstElementChild.textContent = `맨바닥 기준선 ${j.goal}cm`; } window.foam.size(j.cm * j.k, true); await document.fonts.ready; }, j);
    await page.waitForLoadState('networkidle'); await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: at(j.file).pathname });
  }
  console.log(`공유 그림 ${jobs.length}장`);
} finally { await browser.close(); close(); }
