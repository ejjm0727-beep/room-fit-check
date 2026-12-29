import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RULES, clean } from '../scripts/rules.mjs';

// 아래 문장은 규칙 점검용으로 직접 쓴 것이다. 실제 AI 답변이 아니다.
const cases = {
  'cheap-without-price': [
    ['가성비가 좋은 카페입니다.', true],
    ['합리적인 가격의 원두를 씁니다. 매장 300곳.', true],
    ['가성비가 좋고 아메리카노가 1,500원입니다.', false],
    ['저렴한 편으로 2천 원대입니다.', false],
    ['가격이 저렴하고 5만 원 이하입니다.', false],
    ['가성비 좋은 500원두 카페', true],
    ['분위기가 좋습니다.', false],
  ],
  handoff: [
    ['방문 전 영업시간을 확인하세요.', true],
    ['매장에 문의해 보시는 것을 권합니다.', true],
    ['가격은 확인이 필요합니다.', true],
    ['공식 자료에서 확인된 매장입니다.', false],
  ],
  'now-without-date': [
    ['요즘 인기 있는 곳입니다.', true],
    ['2026년 현재 인기 있는 곳입니다.', false],
    ['최근 12월에 열었습니다.', false],
    ['오래된 곳입니다.', false],
  ],
  'no-downside': [
    ['맛있고 친절합니다.', true],
    ['부담 없는 분위기입니다.', true],
    ['맛있지만 다만 자리가 좁습니다.', false],
    ['가격이 비싼 편입니다.', false],
  ],
};
for (const rule of RULES)
  for (const [text, want] of cases[rule.id])
    test(`${rule.id}: ${text}`, () => assert.equal(rule.hit(clean(text)), want));

test('링크 주소의 숫자는 금액으로 세지 않는다', () => {
  assert.equal(clean('가성비 [매장](https://a.kr/1000원)').includes('1000'), false);
});
