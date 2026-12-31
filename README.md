<div align="center">

# 맨바닥에 깔아도 돼?

<a href="https://ejjm0727-beep.github.io/room-fit-check/"><img src="docs/buttons/try.svg" height="56" alt="🚀 지금 바로 써 보기"></a>
<a href="https://www.youtube.com/watch?v=73c1gVlw8X8"><img src="docs/buttons/video.svg" height="56" alt="▶️ 50초 시연 영상"></a>

### AI가 추천한 ‘바닥’ 토퍼 15개 중 9개(60%)가 8cm 미달

토퍼를 고르면 곰돌이가 누워 얼마나 꺼지는지 보여 주고, AI가 한 말을 근거로 **판정 영수증**을 끊어 줍니다.<br>설치도 가입도 없습니다.

<sub>2026-12-27 주 AI 답변의 가장 낮은 바닥용 기준 · 출처: GenRank.com · 자체 분석, GenRank 공식 결과 아님</sub>

| 첫 화면 (390×844) | 판정 영수증 (390×844) |
|:---:|:---:|
| <img src="docs/mobile-390-first.png" width="300" alt="토퍼를 고르고 눌러서 판정을 받는 첫 화면"> | <img src="docs/mobile-390-receipt.png" width="300" alt="적힌 두께, 누우면 남는 높이, AI가 적은 말, 측정 주가 적힌 판정 영수증과 다음 할 일 버튼"> |

</div>

## 찾은 것

**같은 질문을 해도 AI마다 바닥용 두께가 다릅니다.** Gemini는 7cm, ChatGPT는 10cm로 3cm 차이가 납니다. 답 하나만 보면 알 수 없고, GenRank.com처럼 여러 AI의 답을 매주 모아야 보이는 차이입니다.

| AI | 바닥용 최소 두께(가운데값) | 범위 | 숫자로 말한 답 |
|---|---|---|---|
| [Gemini](https://ejjm0727-beep.github.io/room-fit-check/ai/gemini/) | 7cm | 7~10cm | 10편 |
| [구글 AI 개요](https://ejjm0727-beep.github.io/room-fit-check/ai/google-ai-overview/) | 8cm | 5~10cm | 10편 |
| [구글 AI 모드](https://ejjm0727-beep.github.io/room-fit-check/ai/google-ai-mode/) | 9cm | 7~9cm | 3편 |
| [ChatGPT](https://ejjm0727-beep.github.io/room-fit-check/ai/chatgpt/) | 10cm | 10~11cm | 4편 |
| [Copilot](https://ejjm0727-beep.github.io/room-fit-check/ai/copilot/) | 10cm | 9~10cm | 3편 |

3편 이상 답한 AI만 견줬습니다. 편수가 적은 AI는 답이 더 모이면 값이 달라질 수 있습니다.

GenRank.com의 질문 “[토퍼 매트리스 추천해 줘](https://www.genrank.com/ko-kr/q/home-mattresses-best-topper)”([매트리스 카테고리](https://www.genrank.com/ko-kr/c/products-home-mattresses))에 대한 10주 치(2026-10-25 주~2026-12-27 주) AI 답변 72편을 읽었습니다.

- 맨바닥용 최소 두께를 숫자로 말한 답은 33편이고, 기준은 5cm부터 11cm까지 갈립니다. 7cm는 10편, **8cm는 19편**, 10cm는 32편의 기준을 채웁니다.
- 추천 제품 가운데 이름에 ‘바닥’이 든 것은 15개입니다. 8cm보다 얇은 것이 9개, 8cm 이상이 5개, 두께를 고르는 것이 1개입니다. 9개는 이름에 ‘침대’도 함께 있어 침대 위에 까는 용도일 수 있습니다.
- 2026-12-27 주에 AI가 말한 바닥용 최소 두께 가운데 가장 낮은 값이 8cm였습니다. ‘바닥’ 토퍼 15개 중 9개(60%)가 여기에 못 미칩니다.

출처: GenRank.com. 자체 분석, GenRank 공식 결과 아님. 품질·판매 순위 아님.

## 할 수 있는 일

- **판정 영수증**: 토퍼를 고르고 ‘눌러서 판정 받기’를 누르면 제품명, 적힌 두께, 누우면 남는 높이, AI 바닥 기준 통과 수, AI가 적은 말, 측정 주가 한 장에 나옵니다. 체중 3단계와 자세(똑바로·옆으로)를 바꾸면 토퍼와 곰돌이가 그만큼 눌립니다.
- **영수증마다 다른 주소**: `/products/{slug}/?w=heavy&p=side`처럼 제품과 조건이 주소에 담깁니다. ‘결과 링크 복사’로 보내면 받은 사람도 같은 영수증을 봅니다.
- **바로 다음 할 일**: 영수증 아래에서 비교함 저장, 링크 복사, 제품 상세, GenRank.com 원문으로 이어집니다.
- **내 방 후보 비교함**: 5개까지 저장합니다. 다시 열면 마지막에 본 토퍼와 최근 본 토퍼가 남아 있고, 저장한 토퍼가 이번 주에도 추천됐는지 빠졌는지 알려 줍니다.
- **AI마다 말한 두께 견주기**: 다섯 AI의 두께를 실제 cm 높이의 기둥으로 세웁니다. 기둥을 누르면 그 두께의 토퍼가 실물로 보입니다.
- **내 이불 두께 재기**: 가로·세로 크기가 아니라, 바닥에 깐 이불·요 옆면 높이(cm)만 잽니다. 모서리를 살짝 들어 밑면을 검은 선에 대고, 분홍 선을 윗면에 맞춥니다. 손잡이는 선 옆에 있어 손가락이 선을 가리지 않고, 0.1cm씩 고칠 수 있습니다. 8cm 기준선까지 남은 높이가 바로 나오고, 결과는 카드 한 장으로 저장하거나 보냅니다. 잰 값은 토퍼 위에 선으로 남아 다음에 열어도 바로 견줄 수 있습니다.
- **실물 줄자**: 첫 화면 오른쪽 위 버튼으로 엽니다. 5~13cm를 실물 크기로 바꿔 보고 카드로 크기를 맞춥니다. 토퍼 윗면이나 버튼을 누르면 푹 꺼집니다. 5cm는 바닥 가까이, 13cm는 한참 남습니다. 눌리는 깊이는 가정이고 압축률 실측값이 아닙니다. 토퍼에 누운 곰돌이는 얇으면 울고, 7~9cm대면 어리둥절하고, 10cm부터 잡니다. 이 표정은 장식이며 AI 답변이나 품질 평가가 아닙니다.
- **제품 카드**: 토퍼 단면을 모두 같은 비율로 그리고 8cm 기준선을 그었습니다. 모자라면 빗금이 남고, 넘으면 선 위로 올라옵니다. 내 이불을 재면 카드마다 이불 높이 선과 몇 cm 두꺼워지는지가 함께 나옵니다. 제품마다 AI가 한 말, 질문 원문, GenRank.com 제품 페이지로 가는 링크를 함께 둡니다.
- **겹쳐 비교**: 비교함에 2개 이상 있으면 실물 두께로 겹쳐 봅니다. 직접 적은 상품과 메모도 넣을 수 있습니다. 모두 브라우저의 localStorage에만 저장합니다.
- **바로 찾기**: 고른 두께를 검색어로 네이버쇼핑과 쿠팡을 엽니다. 광고나 제휴 링크가 아닙니다.
- **지난주와 달라진 추천**: 새로 보인 제품과 빠진 제품을 보여 주고, 다음 월요일 알림(.ics)을 만듭니다.
- **따로 열리는 주소**: 제품은 `/products/{slug}/`, 두께는 `/thickness/5cm/`~`/thickness/13cm/`, AI는 `/ai/gemini/`처럼 열립니다. 주소마다 제목, 설명, 공유 그림이 다릅니다.

## 눌림은 어떻게 정했나

보통 체중(55~75kg)이 옆으로 누우면 4.4cm 꺼진다고 **가정**하고, 체중은 ±20%, 똑바로 누우면 20% 덜 꺼지게 했습니다(`src/receipt.js`). 소재와 밀도를 모르므로 실측값이 아니며, 영수증에도 그렇게 적습니다. **통과·미달 판정에는 이 가정을 쓰지 않습니다.** 판정은 GenRank.com에 모인 AI 답변의 두께 기준과 제품에 적힌 두께만 견줍니다.

## 자료가 나온 곳

`data/topper.json`은 아래 API 응답을 정리한 파일입니다. 같은 내용이 파일의 `data_source`와 사이트 아래쪽 ‘이 자료가 나온 곳’에 있고, 주간 갱신 때 함께 바뀝니다.

| 항목 | 2026-12-27 주 값 |
|---|---|
| `endpoint` | `GET https://www.genrank.com/api/v2/questions/home-mattresses-best-topper/results?language=ko&week=2026-12-27` |
| `week` | `2026-12-27` (2026-10-25 주부터 10주 치를 같은 경로에서 주마다 받음) |
| `fetched_at` | `2026-12-29T13:43:20+09:00` |
| `raw_cache_path` | `data/cache/2026-12-27/questions/home-mattresses-best-topper.json` (GenRank 원본이라 저장소에는 올리지 않음) |

첫 화면의 개수와 비율은 빌드할 때 이 파일에서 셉니다. 코드에 적어 둔 값이 아닙니다.

## 늦음·오류·빈 결과

| `data-state` | 언제 | 화면 |
|---|---|---|
| `slow` | 1.5초 넘게 답이 없을 때 | 움직이는 줄, 계속 기다리기·취소 |
| `error` | 연결 끊김, HTTP 오류, 깨진 자료 | 원인 한 줄, 다시 시도 |
| `empty` | 조건에 맞는 토퍼가 없을 때 | 점선 칸, 조건 초기화 |

`/?demo=slow`, `/?demo=error`, `/?demo=empty`에서 볼 수 있습니다. 본문은 처음 HTML에 들어 있어 어느 상태에서도 그대로 읽힙니다.

## 실행

Node.js 22 이상이 필요합니다. 저장소에 든 `data/topper.json`으로 키 없이 만들 수 있습니다.

```bash
npm install
npm run build
npx playwright install chromium
npm run check
npm test
```

결과는 `dist/`에 정적 파일로 나옵니다. canonical, 공유 그림 주소, `sitemap.xml`도 함께 만듭니다. 다른 주소에 올릴 때는 `SITE_URL=https://주소/ npm run build`로 바꿉니다.

답변을 다시 받으려면 `.env.example`을 `.env`로 복사해 키를 넣고 `npm run collect:weeks`, `npm run curate`를 차례로 실행합니다. 받은 원본은 `data/cache/`에만 두고 저장소에는 올리지 않습니다.

## 코드 위치

| 파일 | 하는 일 |
|---|---|
| `scripts/build.mjs` | 메인 페이지, sitemap.xml, robots.txt |
| `scripts/page-product.mjs`, `page-thickness.mjs`, `page-ai.mjs` | 제품 15개, 두께 9개, AI 5개의 주소와 제목·설명·공유 그림 |
| `scripts/card.mjs` | 제품 카드의 두께 단면과 기준선 |
| `scripts/shared.mjs` | 집계와 GenRank.com 질문·제품·카테고리 링크 |
| `src/receipt.js`, `src/receipt-ui.js` | 판정 영수증의 계산과 글(빌드와 브라우저가 함께 씀), 체중·자세·저장·링크 복사 |
| `scripts/source.mjs` | API 주소와 `data_source` 기록 |
| `src/style.css` | 휴대폰 화면 배치와 색 |
| `src/status.js` | 느린 응답, 실패, 빈 결과, 새 자료 안내와 다시 시도 |
| `src/gauge.js`, `src/ruler.js` | 내 이불 두께 재기와 결과 카드, 두 측정 화면의 줄자 눈금과 손잡이 |
| `src/bear.js`, `assets/` | 두께와 누르기에 따라 바뀌는 곰돌이 |
| `src/app.js`, `src/slab.js` | 두께 조절, 비교, 토퍼 단면 그리기 |

## 매주 자동 갱신

`.github/workflows/weekly.yml`이 매주 월요일 10:17(한국 시간)에 돕니다. Actions 탭에서 직접 실행할 수도 있습니다.

1. `scripts/weekly.mjs`가 새로 끝난 측정 주를 찾아 토퍼 질문의 답변만 받습니다. 요청은 보통 2건입니다.
2. `scripts/auto.mjs`가 규칙으로 두께와 제품을 읽고, 인용문이 원문에 그대로 있는지 대조해 `data/topper.json`에 더합니다.
3. 빌드와 검사를 통과하면 정리한 표만 커밋하고 GitHub Pages에 배포합니다. 원본(`data/cache/`)은 커밋하지 않습니다.

키는 저장소의 Settings > Secrets and variables > Actions에 `GENRANK_API_KEY`로 넣습니다. 없으면 이 작업은 실패로 표시되고, 올라가 있는 사이트는 그대로입니다.

자동으로 읽은 줄에는 화면에 ‘자동 분류’라고 적습니다. 사람이 읽은 10주에 같은 규칙을 돌려 보니 안내 33편 중 29편을 똑같이 찾았고, 잘못 넣은 것이 5편이었습니다. 5~13cm 밖의 두께는 넣지 않습니다.

## 쓰는 API

| 경로 | 쓰는 곳 |
|---|---|
| `GET /api/v2/runs` | 측정이 끝난 주 찾기 |
| `GET /api/v2/categories/{key}/questions` | 질문 목록 |
| `GET /api/v2/questions/results` | 이번 주 답변 원문 |
| `GET /api/v2/questions/{slug}/results?week=` | 지난 주 답변 원문 |

키는 내 컴퓨터와 GitHub Actions에서 답변을 받을 때만 씁니다. 방문자의 브라우저는 GenRank API를 부르지 않습니다.

## 실물 크기

브라우저는 화면의 실제 cm를 알려 주지 않습니다. 아이폰은 기종별 화면 규격(1인치 픽셀 수)으로 맞춰 카드 없이 바로 쓰고 ‘아이폰 규격 크기’라고 적습니다. 화면 확대를 켰거나 규격을 구별할 수 없는 기종은 카드로 맞추는 편이 정확합니다. 그 밖의 기기는 종류로 어림하고 ‘어림 크기’라고 적습니다. 신용카드(85.60 × 53.98mm)를 화면에 대고 맞추면 그 값을 기기에 저장하고 ‘실물 크기’로 바꿉니다. 카드를 세로로 세워 맞추는 것이 기본이고, 눕혀서 짧은 변으로 맞출 수도 있습니다.

## 데이터의 한계

- 질문 하나의 결과입니다. 같은 AI가 여러 주에 비슷한 답을 되풀이해, 33편이 서로 다른 의견 33개는 아닙니다.
- “8~10cm 이상”처럼 범위로 말하면 낮은 쪽으로 셌습니다. 사람이 읽고 가려냈고, `scripts/curate.mjs`가 인용문을 원문과 글자 그대로 대조합니다.
- 제품 두께는 AI 답변에 적힌 값입니다. 상품 페이지와 다를 수 있습니다.
- GenRank.com 질문 페이지에는 최신 주 답변만 나옵니다. 지난 주 인용은 API로 받은 원문에서 옮겼습니다.
- 2026-12-27 주까지는 사람이 읽었습니다. 그 뒤로 자동으로 더해지는 주는 규칙으로 읽어 틀릴 수 있습니다.
- 주간 변동은 이름에 ‘바닥’이 있고 두께를 아는 추천만 견줍니다.

## 화면

| AI마다 말한 두께 | 내 이불 두께 재기 | 카드로 맞추기 | 제품 카드 | AI 안내 |
|---|---|---|---|---|
| ![AI마다 말한 두께](docs/screenshots/10-ai-thickness.png) | ![내 이불 두께 재기](docs/screenshots/12-measure-bed.png) | ![카드](docs/screenshots/3-card-fit.png) | ![제품](docs/screenshots/11-cards-my-bed.png) | ![안내](docs/screenshots/5-answers.png) |

<img src="docs/screenshots/13-bed-card.png" width="260" alt="내 이불 두께 결과 카드">

Playwright Chromium 390×844에서 찍었습니다.

## AI 도구

Claude Code(Claude Opus 5.6)로 답변 분류, 코드, 문구, 검사를 만들었습니다. 글꼴은 Pretendard(SIL OFL 1.1)입니다.

---

자취방 토퍼 고를 때 도움 됐다면 오른쪽 위 ⭐ Star 한 번 눌러 주세요!
