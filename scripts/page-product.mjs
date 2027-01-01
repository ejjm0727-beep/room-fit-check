// 제품별 페이지: /products/{slug}/ (제목, 설명, 공유 그림, canonical을 제품마다 따로 단다)
import { receiptHTML } from '../src/receipt.js';
import { brief, judges, score, tally, json, receiptData, OG, crumb, data, entityLink, esc, foot, guides, head, list, met, n, products, quotes, range, shops, source, stage } from './shared.mjs';

export const productPath = (p) => `products/${p.slug}/`;
export function productPage(p) {
  const ok = met(p.max), near = products.filter((x) => x !== p && Math.abs(x.max - p.max) <= 1).slice(0, 5), page = Math.min(13, Math.max(5, Math.round(p.max)));
  const t = `${p.short} ${p.short.includes(`${p.max}cm`) ? '' : `${range(p)}cm `}AI 투표 ${score(p.max, judges)} | 맨바닥에 깔아도 돼?`, c = receiptData('../../');
  const d = `${p.short} 두께는 ${range(p)}cm. ${p.min < p.max ? `가장 두꺼운 ${p.max}cm로 보면 ` : ''}자취방 바닥에 깔아도 되는지 AI 투표는 ${score(p.max, judges)}, ${tally(p.max, judges).result}. AI 바닥 기준 ${n}개 중 ${ok}개를 통과합니다. AI가 적은 문장과 원문을 확인하세요. 출처: GenRank.com`;
  return head({ path: `products/${p.slug}/`, title: t, desc: d, og: OG(p.slug) }) + `<body class="sub">
<main>
${crumb}
<h1>${esc(p.short)}</h1>
<p class="lead">두께 ${range(p)}cm. ${p.min < p.max ? `가장 두꺼운 ${p.max}cm로 봐도 ` : ''}AI 투표 <b>${score(p.max, judges)}</b>, ${tally(p.max, judges).result}${tally(p.max, judges).result === '통과' ? '예요' : '이에요'}.</p>
<section id="receipt">
${receiptHTML(brief(p), c, { href: `../../thickness/${page}cm/`, text: `${page}cm 두께 상세 보기` })}
${json('receipt-data', { c, p: brief(p) })}
<a class="wide-link" href="../../?t=${p.slug}">다른 토퍼도 투표해 보기</a>
</section>
<section><h2>실물 두께로 보기</h2>
${stage(p.max)}</section>
<section><h2>AI가 이렇게 적었어요</h2>
<p>${esc(p.name)}</p>
${p.bedToo ? '<p>이름에 ‘침대’도 함께 있어 침대 위에 까는 용도일 수 있어요.</p>' : ''}
<p class="meta">${source.split(' · ')[0]} · ${entityLink(p)}</p>
${quotes(p.seen)}</section>
<section><h2>사기 전에 견줘 보기</h2>
${shops(p.short.includes('토퍼') ? p.short : p.short + ' 토퍼')}
${near.length ? `<h3>두께가 비슷한 추천</h3>\n${list(near)}` : ''}
<p class="chips"><a href="../../thickness/${page}cm/">${page}cm 토퍼는 어떨까</a></p></section>
${foot}`;
}
