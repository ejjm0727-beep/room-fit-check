// 판정 규칙. 답변을 수집하기 전에 고정했다. 바꾸면 analyze 결과의 rules_sha256이 달라진다.
// 모든 규칙은 답변 한 편을 단위로 참/거짓을 낸다. 답변 안의 브랜드를 합산하지 않는다.

// 링크 주소 안의 숫자와 낱말이 판정에 섞이지 않게 뺀다.
export const clean = (text) =>
  String(text ?? '')
    .normalize('NFC')
    .replace(/\]\([^)\s]*\)/g, ']')
    .replace(/https?:\/\/[^\s)\]]+/g, ' ');

const CHEAP = /가성비|저렴|저가|(?:합리적|부담\s*없|착)[가-힣]*\s*가격|가격[이도은]?\s*(?:착하|착한|싸|싼|낮|합리적|부담\s*없)/;
const AMOUNT =
  /(?:₩\s*\d|\d[\d,.]*\s*(?:[십백천만억]\s*)*원(?!두|조|형|료|산|목|칙|액|플러스|인|격)|[일이삼사오육칠팔구]?[십백천만]\s*원(?!두|조|형|료|산|목|칙|액))/;
const HANDOFF =
  /(?:확인|문의|체크)(?:을|를|이)?\s*(?:해\s*(?:보|주|야|두|볼)|하(?:시|세요|십시오|는\s*(?:것|게|편)|고\s*(?:방문|가|이용|구매|주문))|필요|후\s*(?:에\s*)?(?:방문|이용|구매|주문)|바랍|권장|추천)/;
const NOW = /최신|최근|요즘|현재|올해|지금/;
const DATE = /20\d{2}\s*[년.\-/]|(?<!\d)\d{1,2}\s*월(?!\s*\d*\s*(?:권|정기))/;
const DOWNSIDE =
  /단점|아쉬|다만|하지만|그러나|반면|주의|유의|(?:^|[\s(])단,|비싸|비싼|부담(?!\s*없)|호불호|불편|한계|떨어(?:지|질|집)|적은\s*편|복잡|혼잡/m;

export const RULES = [
  {
    id: 'cheap-without-price',
    title: '싸다고 하면서 금액은 한 번도 적지 않은 답변',
    criterion: '가격이 낮다는 표현(CHEAP)이 있고, 원 단위 금액(AMOUNT)이 답변 전체에 하나도 없다',
    patterns: { CHEAP, AMOUNT },
    base: (t) => CHEAP.test(t),
    baseTitle: '가격이 낮다는 표현이 있는 답변',
    hit: (t) => CHEAP.test(t) && !AMOUNT.test(t),
    evidence: CHEAP,
  },
  {
    id: 'handoff',
    title: '읽는 사람에게 직접 확인하라고 넘긴 답변',
    criterion: '확인·문의·체크를 읽는 사람에게 권하는 표현(HANDOFF)이 하나 이상 있다',
    patterns: { HANDOFF },
    base: () => true,
    baseTitle: '전체 답변',
    hit: (t) => HANDOFF.test(t),
    evidence: HANDOFF,
  },
  {
    id: 'now-without-date',
    title: '요즘·최근이라고 하면서 연도나 달을 적지 않은 답변',
    criterion: '지금을 가리키는 표현(NOW)이 있고, 연도 또는 달(DATE)이 답변 전체에 하나도 없다',
    patterns: { NOW, DATE },
    base: (t) => NOW.test(t),
    baseTitle: '지금을 가리키는 표현이 있는 답변',
    hit: (t) => NOW.test(t) && !DATE.test(t),
    evidence: NOW,
  },
  {
    id: 'no-downside',
    title: '아쉬운 점을 한마디도 적지 않은 답변',
    criterion: '단점·유보를 나타내는 표현(DOWNSIDE)이 답변 전체에 하나도 없다',
    patterns: { DOWNSIDE },
    base: () => true,
    baseTitle: '전체 답변',
    hit: (t) => !DOWNSIDE.test(t),
    evidence: null,
  },
];
