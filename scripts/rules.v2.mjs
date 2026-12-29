// 규칙 v2. EXPLORE 답변만 읽고 고쳤고, HOLDOUT을 수집하기 전에 고정했다.
// v1과 다른 점
//  1. "저가"를 뺐다. "저가 커피"처럼 업종 이름으로 쓰인 경우가 섞였다.
//  2. 답변 끝의 출처 제목 목록([1] [제목])을 빼고 읽는다. 기사 제목의 낱말이 AI의 말로 세어졌다.
//  3. 확인을 넘긴 답변에서 무엇을 확인하라고 했는지 같은 문장 안에서만 찾는다.
import { RULES as V1, clean as cleanV1 } from './rules.mjs';

export const clean = (text) => cleanV1(text).replace(/\[\d+\]\s*\[[^\]\n]*\]/g, ' ');

const CHEAP = /가성비|저렴|(?:합리적|부담\s*없|착)[가-힣]*\s*가격|가격[이도은]?\s*(?:착하|착한|싸|싼|낮|합리적|부담\s*없)/;
const { AMOUNT } = V1[0].patterns;
const { HANDOFF } = V1[1].patterns;

const sentences = (t) => t.split(/(?<=[.!?。])\s+|\n+/);
export const TOPICS = {
  '가격·비용': /가격|요금|비용|금액|할인|견적/,
  '영업시간·휴무': /영업|휴무|운영\s*시간|예약/,
  '재고·판매 여부': /재고|품절|판매\s*여부|단종|출시/,
  '메뉴·구성·성분': /메뉴|구성|성분|원료|함량|영양/,
  '후기·평점': /후기|리뷰|평점|평가/,
  '크기·맞음새': /사이즈|크기|치수|착용|높이|규격|호환/,
};
export const handedOff = (t) => {
  const s = sentences(t).filter((x) => HANDOFF.test(x)).join('\n');
  return Object.keys(TOPICS).filter((k) => TOPICS[k].test(s));
};
const PRICE_ASK = (t) => handedOff(t).includes('가격·비용');

export const RULES = [
  {
    ...V1[0],
    title: '싸다·가성비 좋다고 하면서 금액은 한 번도 적지 않은 답변',
    patterns: { CHEAP, AMOUNT },
    base: (t) => CHEAP.test(t),
    hit: (t) => CHEAP.test(t) && !AMOUNT.test(t),
    evidence: CHEAP,
  },
  V1[1],
  {
    id: 'cheap-no-price-no-warning',
    title: '싸다고 하면서 금액도, 가격을 확인하라는 말도 없는 답변',
    criterion: 'CHEAP이 있고 AMOUNT가 없으며, HANDOFF가 든 문장에 가격·비용 낱말도 없다',
    patterns: { CHEAP, AMOUNT, HANDOFF },
    base: (t) => CHEAP.test(t),
    baseTitle: '가격이 낮다는 표현이 있는 답변',
    hit: (t) => CHEAP.test(t) && !AMOUNT.test(t) && !PRICE_ASK(t),
    evidence: CHEAP,
  },
];
