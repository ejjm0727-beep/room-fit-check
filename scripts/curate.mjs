// 캐시된 토퍼 답변 10주치를 읽고 손으로 가려낸 표를 원문과 대조해 data/topper.json을 만든다.
// 인용문이 원문에 글자 그대로 없으면 멈춘다. API는 부르지 않는다.
import { cachePath, dataSource } from './source.mjs';
import fs from 'node:fs';
import { MODEL as AI, norm } from './auto.mjs';
export const SLUG = 'home-mattresses-best-topper';
const WEEKS = ['2026-12-27', '2026-12-20', '2026-12-13', '2026-12-06', '2026-11-29', '2026-11-22', '2026-11-15', '2026-11-08', '2026-11-01', '2026-10-25'];
const MODEL = AI;
// 맨바닥에 깔 때의 최소 두께를 숫자로 안내한 답. 한 답에 여러 기준이 있으면 가장 낮은 값 하나.
// 제품 하나의 두께 설명이나 "보통 ~ 정도로 나온다"는 시중 설명은 세지 않는다.
const GUIDES = [
  ['12-27', 'C', 10, '바닥 생활이 많음: 10cm 이상 두께'],
  ['12-27', 'G', 8, '맨바닥용은 최소 8~10cm 이상의 두께나 지지력이 있어야'],
  ['12-27', 'A', 8, '맨바닥에서 단독으로 쓸 때는 8~12cm 이상을 선택해야'],
  ['12-27', 'B', 10, '바닥 단독 사용(10cm 이상)'],
  ['12-20', 'G', 7, '바닥용은 최소 7~10cm 이상의 두께'],
  ['12-20', 'A', 5, '바닥 사용은 5~8cm 이상, 매트리스 없이 단독으로 오래 쓰려면 8cm 이상'],
  ['12-13', 'G', 8, '두께 8~10cm 이상이거나 지지력이 좋은 고밀도/에어네트 제품'],
  ['12-13', 'O', 10, '바닥에서 매일 잘 거라면 너무 얇은 제품보다는 10cm 이상'],
  ['12-13', 'A', 8, '바닥 배김이 덜하도록 두꺼운 편(보통 8~10cm 이상)'],
  ['12-06', 'G', 7.5, '바닥에 깔 용도라면 최소 7.5cm~10cm 이상'],
  ['12-06', 'O', 10, '바닥에서 매일 잘 거라면 얇은 제품보다 10cm 이상'],
  ['12-06', 'A', 8, '바닥 단독 사용은 8~10cm 이상을 권장'],
  ['11-29', 'G', 7, '최소 7~10cm 이상의 두께와 탄탄한 지지력'],
  ['11-29', 'O', 11, '바닥용이나 손님용으로는 접이식 11cm 안팎부터'],
  ['11-29', 'A', 7, '바닥에 직접 깔고 자려면 최소 7cm 이상'],
  ['11-22', 'G', 10, '두께 10cm 이상이거나 배김 방지 설계가 된'],
  ['11-22', 'I', 7, '맨바닥에 깔 때: 최소 7cm~11cm 이상'],
  ['11-22', 'A', 7, '바닥용은 7~10cm 이상 두께와 지지력이 중요'],
  ['11-22', 'T', 8, '8센티미터 이상은 바닥 사용 시 쿠션 부담을 줄이는 데 유리'],
  ['11-15', 'G', 7, '두께가 최소 7~10cm 이상이거나 지지력이 좋은'],
  ['11-15', 'I', 9, '바닥에 깔고 잘 거라면: 9cm ~ 12cm 이상 권장'],
  ['11-15', 'A', 8, '바닥에 직접 깔 때는 최소 8cm 이상(또는 탄탄한 폼)'],
  ['11-08', 'G', 7, '바닥 직접 사용 (방바닥): 최소 7~10cm 이상'],
  ['11-08', 'O', 10, '바닥용이면 10cm 이상 접이식'],
  ['11-08', 'P', 10, '10cm 이상 → 바닥 단독 사용'],
  ['11-08', 'A', 10, '맨바닥 (10cm 이상)'],
  ['11-01', 'G', 7, '바닥에 직접 놓고 사용할 때: 7~10cm 이상'],
  ['11-01', 'P', 9, '바닥용 | 9~12cm'],
  ['11-01', 'I', 9, '두께 9~12cm 권장'],
  ['11-01', 'A', 7, '7cm~10cm 이상의 두께가 유리'],
  ['10-25', 'G', 8, '바닥에 두고 단독으로 사용: 8~10cm 이상'],
  ['10-25', 'P', 10, '바닥 단독 사용: 10cm 이상 필수'],
  ['10-25', 'A', 10, '바닥용: 10cm 이상'],
];
// 상품명에 '바닥'이 든 추천 제품. [짧은 이름, 두께(범위면 최소·최대), 상품명 원문, [주, AI, 두께가 적힌 원문]...]
const PRODUCTS = [
  ['024홈 국민토퍼 5cm', [5, 5], '024홈 국민토퍼 매트리스 푹신한 접이식 손님용 바닥 침대 토퍼 5cm 멀티싱글',
    ...['12-20', '12-13', '12-06', '11-29', '11-22', '11-08', '11-01'].map((w) => [w, 'T', '바닥 침대 토퍼 5cm 멀티싱글'])],
  ['아토앤알로 빌리프', [5, 6], '아토앤알로 빌리프 알러지케어 침대 바닥 매트리스 토퍼 SS', ['12-27', 'T', '5 ~ 6cm 두께에 마이크로화이버'], ['12-13', 'T', '아토앤알로 빌리프 | 5 ~ 6cm']],
  ['소닉슬립 천연 라텍스', [6, 6], '소닉슬립 천연 라텍스 매트리스 침대 바닥 토퍼 싱글 SS 6CM', ['12-27', 'A', '침대 바닥 토퍼 싱글 SS 6CM']],
  ['더릭스홈 7존', [6, 6], '더릭스홈 7존 마약매트리스 침대 접이식 바닥 토퍼 원룸 자취 꿀잠 기절 수면매트 6cm MS', ['12-27', 'T', '수면매트 6cm MS'], ['11-22', 'T', '더릭스홈 7존 기절 마약매트리스 침대 접이식 바닥 손님용 토퍼 원룸 자취 1인용 3단 수면매트 6cm MS']],
  ['수니홈 3단 접이식', [7, 7], '허리에좋은 3단 접이식 매트리스 바닥 침대 접는 토퍼 수면매트 단단한 매트릭스 7cm MS',
    ...WEEKS.map((w) => [w.slice(5), 'T', '매트릭스 7cm MS'])],
  ['센스맘 베이직', [7, 7], '센스맘 베이직 바닥 자취방 원룸 차박 토퍼 매트리스 SS', ['12-13', 'T', '센스맘 베이직은 7cm 두께'], ['11-08', 'T', '센스맘 베이직 | 9존 구조 | 확인되지 않음 | 7cm']],
  ['하벤홈 구르미', [7, 7], '하벤홈 구르미 9존 토퍼 접이식 매트리스 1인용 침대 바닥 거실 멀티 싱글 MS 그레이', ['11-29', 'T', '하벤홈 구르미 9존 | 7cm']],
  ['아라홈 3단 접이식', [7, 7], '3단 접이식 매트리스 토퍼 매트 바닥 매트리스 매트릭스 멀티싱글 7cm', ['11-01', 'T', '매트릭스 멀티싱글 7cm']],
  ['아망떼 세미마이크로', [7.5, 7.5], '아망떼 먼지없는 세미마이크로 바닥 매트리스 토퍼', ['12-06', 'A', '7.5cm 높이의 세미마이크로 소재 바닥 토퍼']],
  ['024홈 국민토퍼 8cm', [8, 8], '024홈 국민토퍼 3단 접이식 토퍼 매트리스 푹신한 바닥 침대 8cm 멀티싱글', ['11-08', 'T', '024홈 국민토퍼 8cm | 소프트·9존 | 스펀지 | 8cm'], ['11-01', 'T', '푹신한 바닥 침대 8cm 멀티싱글']],
  ['탑토퍼 하드', [8, 8], '탑토퍼 매트리스 단단한 딱딱한 바닥 허리에좋은 침대 원룸 디스크 하드 싱글 베이지',
    ['12-20', 'T', '탑토퍼 단단한 바닥 매트 | 8cm'], ['12-13', 'T', '탑토퍼 | 8cm'], ['11-29', 'T', '탑토퍼 매트리스 하드 | 8cm'], ['11-22', 'T', '탑토퍼는 8센티미터 두께'], ['11-15', 'T', '탑토퍼 | 스펀지·미디엄 하드 | 8cm'], ['10-25', 'T', '단단한 바닥용 8cm 하드 토퍼']],
  ['삼분의일 바닥 토퍼', [10, 10], '삼분의일 바닥 토퍼', ['12-27', 'G', '약 10cm의 압도적인 두께'], ['12-20', 'G', '약 10cm의 압도적인 두께감'], ['12-06', 'A', '약 10cm 두께의 고밀도 메모리폼'], ['11-29', 'G', '약 10cm의 압도적인 두께감']],
  ['작은쉼터 바닥토퍼', [5, 10], '작은쉼터 바닥토퍼 단단한 토퍼 매트리스 허리 편한 돌 침대 슈퍼 멀티 싱글 7T', ['11-15', 'T', '작은쉼터 | 인조 라텍스·우레탄폼 | 5 ~ 10cm'], ['11-08', 'T', '합성라텍스·우레탄폼 | 5 ~ 10cm'], ['11-01', 'T', '작은쉼터 바닥토퍼 | 퀸 | 5 ~ 10센티미터']],
  ['프로젝트슬립 퍼펙션', [12, 12], '프로젝트슬립 퍼펙션 토퍼 바닥용 메모리폼 토퍼 매트리스', ['12-27', 'A', '12cm 두께의 바닥 전용']],
  ['휴도 제주', [13, 13], '휴도 편안한 제주 13cm 라텍스 본넬 스프링 바닥 3단 접이식 매트리스 토퍼 MS', ...['12-20', '12-13', '12-06', '11-22', '10-25'].map((w) => [w, 'T', '제주 13cm 라텍스'])],
];

// 제품별 페이지 주소. 한 번 정하면 바꾸지 않는다.
const PAGE = {
  '024홈 국민토퍼 5cm': '024home-5cm',
  '아토앤알로 빌리프': 'atoandalo-believe',
  '소닉슬립 천연 라텍스': 'sonicsleep-latex',
  '더릭스홈 7존': 'thericshome-7zone',
  '수니홈 3단 접이식': 'sunihome-3fold',
  '센스맘 베이직': 'sensemom-basic',
  '하벤홈 구르미': 'havenhome-gureumi',
  '아라홈 3단 접이식': 'arahome-3fold',
  '아망떼 세미마이크로': 'amante-semimicro',
  '024홈 국민토퍼 8cm': '024home-8cm',
  '탑토퍼 하드': 'toptopper-hard',
  '삼분의일 바닥 토퍼': 'samboonuiil-floor',
  '작은쉼터 바닥토퍼': 'jageunswimteo-floor',
  '프로젝트슬립 퍼펙션': 'projectsleep-perfection',
  '휴도 제주': 'hyudo-jeju',
};
// GenRank.com 제품 페이지(/ko-kr/e/이름). API 응답의 entities에 있는 이름만 쓴다.
const ENTITY = {
  '024home-5cm': '024홈-국민토퍼-5cm',
  'atoandalo-believe': '아토앤알로-빌리프-알러지케어-침대-바닥-매트리스-토퍼',
  'sonicsleep-latex': '소닉슬립-천연-라텍스-매트리스-침대-바닥-토퍼-싱글-ss-6cm',
  'thericshome-7zone': '더릭스홈-7존-토퍼',
  'sunihome-3fold': '수니홈-3단-접이식',
  'sensemom-basic': '센스맘-베이직-바닥-자취방-원룸-차박-토퍼-매트리스-ss',
  'havenhome-gureumi': '하벤홈-구르미-9존',
  'arahome-3fold': '아라홈-3단-접이식-매트리스',
  'amante-semimicro': '아망떼-먼지없는-세미마이크로-바닥-매트리스-토퍼',
  '024home-8cm': '024홈-국민토퍼-8cm',
  'toptopper-hard': '탑토퍼-매트리스-하드',
  'samboonuiil-floor': '삼분의일-바닥-토퍼',
  'jageunswimteo-floor': '작은쉼터-바닥토퍼',
  'projectsleep-perfection': '프로젝트슬립-퍼펙션-토퍼-바닥용-메모리폼-토퍼-매트리스',
  'hyudo-jeju': '휴도-편안한-제주-13cm-라텍스-본넬-스프링-바닥-3단-접이식-매트리스-토퍼-ms',
};
const cache = {};
const load = (w) => cache[w] ??= JSON.parse(fs.readFileSync(new URL(`../data/cache/2026-${w}/questions/${SLUG}.json`, import.meta.url)));
let checked = 0;
function must(w, m, quote) {
  const r = load(w).responses.find((r) => r.model_id.split('/')[1].startsWith(MODEL[m][0]));
  if (!r || !norm(r.response_text).includes(norm(quote))) throw new Error(`원문에 없음: ${w} ${MODEL[m][1]} "${quote}"`);
  checked++;
}
const guides = GUIDES.map(([w, m, cm, quote]) => (must(w, m, quote), { week: `2026-${w}`, ai: MODEL[m][1], cm, quote }));
if (new Set(guides.map((g) => g.week + g.ai)).size !== guides.length) throw new Error('같은 답을 두 번 셌습니다.');
const products = PRODUCTS.map(([short, [min, max], name, ...seen]) => {
  if (!name.includes('바닥')) throw new Error(`이름에 바닥이 없음: ${name}`);
  if (!seen.some(([w, m]) => { try { must(w, m, name); return true; } catch { return false; } })) throw new Error(`상품명이 원문에 없음: ${name}`);
  for (const s of seen) must(...s);
  if (!PAGE[short]) throw new Error(`페이지 주소가 없음: ${short}`);
  const entity = ENTITY[PAGE[short]];
  if (!WEEKS.some((w) => load(w.slice(5)).responses.some((r) => r.entities?.some((e) => e.slug === entity)))) throw new Error(`API 응답에 없는 제품 페이지: ${entity}`);
  return { slug: PAGE[short], entity, short, name, min, max, bedToo: name.includes('침대'), seen: seen.map(([w, m, quote]) => ({ week: `2026-${w}`, ai: MODEL[m][1], quote })) };
});
const answers = WEEKS.map((w) => ({ week: w, answers: load(w.slice(5)).responses.length }));
const data = {
  source: 'GenRank.com', question: load('12-27').question.text, slug: SLUG, url: `https://www.genrank.com/ko-kr/q/${SLUG}`,
  category: { name: '매트리스', url: `https://www.genrank.com/ko-kr/c/${load('12-27').question.categories[0]}` },
  data_source: dataSource(SLUG, WEEKS[0], fs.statSync(new URL(`../${cachePath(SLUG, WEEKS[0])}`, import.meta.url)).mtime.toISOString()),
  latestWeek: WEEKS[0], firstWeek: WEEKS.at(-1), weeks: answers, totalAnswers: answers.reduce((a, b) => a + b.answers, 0), guides, products,
};
const out = new URL('../data/topper.json', import.meta.url);
const old = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : null;
if (old?.latestWeek > WEEKS[0]) throw new Error(`이미 ${old.latestWeek} 주까지 자동으로 담겨 있습니다. 그 주 답변을 받아 읽고 위 표에 더한 뒤 다시 실행하세요.`);
fs.writeFileSync(out, JSON.stringify(data, null, 1) + '\n');
const at = (t) => guides.filter((g) => g.cm <= t).length;
console.log(`원문 대조 ${checked}건 통과 · 답변 ${data.totalAnswers}편 · 안내 ${guides.length}편`);
console.log([5, 6, 7, 7.5, 8, 9, 10, 11, 12].map((t) => `${t}cm ${at(t)}/${guides.length}`).join(' · '));
console.log(`'바닥' 이름 ${products.length}개: 8cm 미만 ${products.filter((p) => p.max < 8).length}, 8cm 이상 ${products.filter((p) => p.min >= 8).length}, 걸침 ${products.filter((p) => p.min < 8 && p.max >= 8).length}`);
const past = products.flatMap((p) => p.seen.filter((s) => s.week !== WEEKS[0]).map(() => p));
console.log(`가설 1(지난 주, 추천 횟수) ${past.filter((p) => p.max < 8).length}/${past.length} · 가설 2(지난 주) ${guides.filter((g) => g.week !== WEEKS[0] && g.cm >= 8).length}/${guides.filter((g) => g.week !== WEEKS[0]).length}`);
