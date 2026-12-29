export const LANGUAGE = 'ko';
// 규칙을 다듬는 데 쓴 카테고리. 답변을 읽기 전에 정했다.
export const EXPLORE = [
  'places-cafes',
  'services-restaurant-brands',
  'services-retail-convenience',
  'products-health-sleep',
];
// 규칙 v2를 고정한 뒤 처음 수집하는 카테고리. 규칙을 고치는 데 쓰지 않는다.
// 고른 기준: 집에서 되풀이해 사거나 들르는 것. 답변 내용은 보지 않고 이름만 보고 골랐다.
export const HOLDOUT = [
  'products-food-snacks',
  'products-food-instant',
  'products-beauty-skincare',
  'products-home-bedding',
  'products-home-cleaning',
  'products-home-appliances-small',
  'products-home-vacuums',
  'products-fashion-shoes',
  'products-baby-diapering',
  'products-pets-dog-food',
  'services-retail-supermarkets',
  'services-food',
  'services-beauty-hair',
  'places-dining-korean',
];
// 가설(hypothesis.mjs)을 고정한 뒤 처음 수집하는 확인용 카테고리. 이름만 보고 골랐다.
export const CONFIRM = [
  'products-food-coffee', 'products-food-tea', 'products-food-dairy', 'products-food-frozen',
  'products-food-softdrinks', 'products-beauty-cleansing', 'products-beauty-masks', 'products-beauty-makeup',
  'products-beauty-suncare', 'products-electronics-audio', 'products-electronics-power', 'products-home-cookware',
  'products-home-storage', 'products-home-mattresses', 'products-home-lighting', 'products-fashion-bags',
  'products-fashion-underwear', 'products-baby-toys', 'products-baby-feeding', 'products-pets-toys',
  'products-pets-cat-food', 'products-health-vitamins', 'products-sports-running', 'products-office-pens',
];
export const CATEGORIES = [...EXPLORE, ...HOLDOUT, ...CONFIRM];
// 질문 1개가 하루 한도 1건으로 계산된다. 예상 건수가 이 값을 넘으면 수집을 시작하지 않는다.
export const MAX_QUESTIONS = 360;
