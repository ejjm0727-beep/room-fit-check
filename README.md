<div align="center">

# 맨바닥에 깔아도 돼?

<a href="https://ejjm0727-beep.github.io/room-fit-check/"><img src="docs/buttons/try.svg" height="56" alt="🚀 지금 바로 써 보기"></a>
<a href="https://www.youtube.com/watch?v=73c1gVlw8X8"><img src="docs/buttons/video.svg" height="56" alt="▶️ 50초 시연 영상"></a>

### 폰을 이불 옆에 세우면, 맨바닥 기준선까지 몇 cm 모자란지 보입니다

화면 속 분홍 점선은 실제로 바닥에서 9cm 높이입니다. 손잡이를 내 이불 윗면에 맞추면<br>“6cm 모자라요”가 나오고, 그만큼 두꺼운 토퍼로 이어집니다. 설치도 가입도 없습니다.

<sub>9cm는 AI 다섯 중 과반이 바닥에 깔아도 된다고 말한 두께입니다. 높이만 견주고 푹신함은 재지 않습니다.<br>측정 주 2026-10-25~2026-12-27 · 출처: GenRank.com · 자체 분석, GenRank 공식 결과 아님</sub>

| 첫 화면 (390×844) | 왜 9cm? | 판정 영수증 (390×844) |
|:---:|:---:|:---:|
| <img src="docs/mobile-390-first.png" width="250" alt="실물 크기 9cm 기준선 아래에 3cm 이불이 놓이고 6cm 모자라요라고 나오는 첫 화면"> | <img src="docs/screenshots/19-why.png" width="250" alt="AI 다섯이 돼, 안 돼 팻말을 들고, 누른 AI의 실제 문장이 나온 화면"> | <img src="docs/mobile-390-receipt.png" width="250" alt="적힌 두께, 누우면 남는 높이, AI가 적은 말, 측정 주가 적힌 판정 영수증과 다음 할 일 버튼"> |

</div>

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

## 쓰는 API

| 경로 | 쓰는 곳 |
|---|---|
| `GET /api/v2/runs` | 측정이 끝난 주 찾기 |
| `GET /api/v2/categories/{key}/questions` | 질문 목록 |
| `GET /api/v2/questions/results` | 이번 주 답변 원문 |
| `GET /api/v2/questions/{slug}/results?week=` | 지난 주 답변 원문 |

키는 내 컴퓨터와 GitHub Actions에서 답변을 받을 때만 씁니다. 방문자의 브라우저는 GenRank API를 부르지 않습니다.

## 코드 위치

| 파일 | 하는 일 |
|---|---|
| `scripts/shared.mjs`의 `head()` | 주소마다 다른 title, meta description, og:image ([30개 목록](docs/pages.md)) |
| `scripts/build.mjs` | 메인 페이지, sitemap.xml, robots.txt |
| `scripts/page-product.mjs`, `page-thickness.mjs`, `page-ai.mjs` | 제품 15개, 두께 9개, AI 5개의 주소와 제목·설명·공유 그림 |
| `scripts/card.mjs` | 제품 카드의 두께 단면과 기준선 |
| `scripts/shared.mjs` | 집계와 GenRank.com 질문·제품·카테고리 링크 |
| `src/app.js`의 `drawLine()` | 첫 화면: 실물 높이 기준선, 이불 윗면 손잡이, 모자란 cm |
| `src/votes.js` | AI 다섯의 표 세기와 팻말(빌드와 브라우저가 함께 씀) |
| `src/receipt.js`, `src/receipt-ui.js` | 판정 영수증의 계산과 글(빌드와 브라우저가 함께 씀), 체중·자세·저장·링크 복사 |
| `scripts/weekly.mjs`, `.github/workflows/weekly.yml` | 매주 월요일 새 주 답변 받기, 검사, 배포 |
| `scripts/source.mjs` | API 주소와 `data_source` 기록 |
| `src/style.css` | 휴대폰 화면 배치와 색 |
| `src/status.js` | 느린 응답, 실패, 빈 결과, 새 자료 안내와 다시 시도 |
| `src/gauge.js`, `src/ruler.js` | 내 이불 두께 재기와 결과 카드, 두 측정 화면의 줄자 눈금과 손잡이 |
| `src/bear.js`, `assets/` | 두께와 누르기에 따라 바뀌는 곰돌이 |
| `src/app.js`, `src/slab.js` | 두께 조절, 비교, 토퍼 단면 그리기 |

## 누가, 언제 여나

원룸에서 침대 없이 지내는 자취생이 **토퍼를 사기 전날 밤** 엽니다. 장바구니에 ‘바닥 토퍼’를 담아 두었는데, 맨바닥에 깔아도 등이 안 배길지 모르는 때입니다.

1. 폰을 바닥에 세우고 손잡이를 지금 까는 이불 윗면에 맞춥니다. 기준선까지 모자란 cm가 나옵니다.
2. ‘9cm 넘는 토퍼’를 누르면 기준선을 넘는 추천 토퍼만 나오고, 내 이불보다 몇 cm 두꺼워지는지 함께 보입니다.
3. 사려던 토퍼가 있으면 첫 화면에서 골라 같은 자리에 실물 높이로 세워 봅니다.
4. ‘왜 9cm?’를 누르면 AI 다섯의 ‘돼, 안 돼’와 실제 문장이 나옵니다.
5. 비교함에 저장해 두면, 새 주에 표가 바뀌었을 때 첫 줄에서 알려 줍니다.

## 찾은 것

**10주 내내 추천된 바닥 토퍼를 두께로 따지면 넷이 ‘안 돼’입니다.** 이름에 ‘바닥’이 든 추천 토퍼 15개 가운데 한 주도 빠지지 않은 것은 수니홈 3단 접이식 7cm 하나입니다. 그런데 바닥에는 더 두꺼워야 한다고 말한 AI가 다섯 중 넷입니다. 여러 AI의 답을 매주 모은 GenRank.com 자료가 있어야 나란히 놓을 수 있습니다.

**토퍼를 골라 준 AI와 두께를 말해 준 AI도 달랐습니다.** 바닥 토퍼를 가장 많이(11개) 알려 준 네이버 AI탭은 바닥용 두께를 1편에서만 숫자로 말했습니다. 10편에서 두께를 말한 Gemini가 알려 준 바닥 토퍼는 1개입니다.

이 결과가 AI의 잘못을 뜻하지는 않습니다. 추천한 답과 두께를 말한 답은 서로 다른 답이고, 수니홈 3단 접이식은 이름에 ‘침대’도 있어 침대 위에 까는 용도일 수 있습니다.

### 투표는 어떻게 세나

- 바닥용 두께를 3편 이상에서 숫자로 말한 AI만 한 표씩 가집니다. 지금은 다섯입니다.
- AI마다 말한 두께의 가운데값을 구합니다. 토퍼가 그 두께 이상이면 ‘돼’, 얇으면 ‘안 돼’입니다.
- ‘돼’가 과반이면 통과입니다. 지금은 **9cm부터** 과반이 됩니다(7cm 1 대 4, 8cm 2 대 3, 9cm 3 대 2, 10cm 5 대 0).
- AI에게 제품을 보여 주고 물은 것이 아닙니다. 팻말마다 두께와 답변 편수를 적었습니다.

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
- 추천 제품 가운데 이름에 ‘바닥’이 든 것은 15개입니다. 9cm 기준으로 11개(73%)가 탈락하고 4개가 통과합니다. 두께를 고르는 제품은 가장 두꺼운 것으로 셌습니다. 탈락한 11개 중 8개는 이름에 ‘침대’도 있습니다.

출처: GenRank.com. 자체 분석, GenRank 공식 결과 아님. 품질·판매 순위 아님.

## 할 수 있는 일

- **기준선에 대 보기**: 이불이나 토퍼를 실제 cm로 세우고 9cm 선과 견줍니다. 신용카드로 화면 크기를 맞추면 더 정확하고, 아이폰은 기종 규격으로 바로 맞춥니다.
- **투표 보기**: 토퍼나 두께를 고르면 팻말과 점수가 바뀝니다. 팻말을 누르면 그 AI가 쓴 문장, 측정 주, GenRank.com 원문 링크가 나옵니다.
- **판정 영수증**: 점수, 적힌 두께, 누우면 남는 높이, AI의 말이 한 장에 나옵니다. 체중과 자세를 바꿀 수 있고, 조건마다 주소가 달라 그대로 보낼 수 있습니다.
- **다음 할 일**: 탈락이면 통과한 토퍼 목록으로, 통과면 네이버쇼핑 가격으로 갑니다.
- **비교함**: 저장한 토퍼의 표가 새 주에 바뀌면 첫 줄에서 ‘2표 → 1표’처럼 알려 줍니다.
- **0.1cm까지 재기**: 큰 화면으로 이불 높이를 재고, 결과를 카드 한 장으로 저장하거나 보냅니다.

기능별 설명, 눌림 가정, 자료가 나온 곳, 주간 갱신, 화면을 정한 방법은 [docs/details.md](docs/details.md)에 있습니다.

## 늦음·오류·빈 결과

| `data-state` | 언제 | 화면 |
|---|---|---|
| `slow` | 1.5초 넘게 답이 없을 때 | 움직이는 줄, 계속 기다리기·취소 |
| `error` | 연결 끊김, HTTP 오류, 깨진 자료 | 원인 한 줄, 다시 시도 |
| `empty` | 조건에 맞는 토퍼가 없을 때 | 점선 칸, 조건 초기화 |

| 느린 응답 | 오류 | 빈 결과 |
|---|---|---|
| ![1.5초 넘게 답이 없을 때의 안내와 취소 버튼](docs/screenshots/16-slow.png) | ![자료를 받지 못했을 때의 원인과 다시 시도 버튼](docs/screenshots/17-error.png) | ![조건에 맞는 토퍼가 없을 때의 안내와 조건 초기화 버튼](docs/screenshots/18-empty.png) |

`/?demo=slow`, `/?demo=error`, `/?demo=empty`에서 볼 수 있습니다. 본문은 처음 HTML에 들어 있어 어느 상태에서도 그대로 읽힙니다.

## 데이터의 한계

- 표가 다섯뿐이고, 세 AI는 3~4편으로 셌습니다. 답이 더 모이면 표가 달라질 수 있습니다.
- 질문 하나의 결과입니다. 같은 AI가 여러 주에 비슷한 답을 되풀이해, 33편이 서로 다른 의견 33개는 아닙니다.
- “8~10cm 이상”처럼 범위로 말하면 낮은 쪽으로 셌습니다. 사람이 읽고 가려냈고, `scripts/curate.mjs`가 인용문을 원문과 글자 그대로 대조합니다.
- 제품 두께는 AI 답변에 적힌 값입니다. 상품 페이지와 다를 수 있습니다.
- GenRank.com 질문 페이지에는 최신 주 답변만 나옵니다. 지난 주 인용은 API로 받은 원문에서 옮겼습니다.
- 2026-12-27 주까지는 사람이 읽었습니다. 그 뒤로 자동으로 더해지는 주는 규칙으로 읽어 틀릴 수 있습니다.
- 주간 변동은 이름에 ‘바닥’이 있고 두께를 아는 추천만 견줍니다.

## 화면

| 10주 도장 | AI마다 말한 두께 | 내 이불 두께 재기 | 카드로 맞추기 | 제품 카드 | AI 안내 |
|---|---|---|---|---|---|
| ![10주 추천 도장과 AI별 표](docs/screenshots/15-ten-weeks.png) | ![AI마다 말한 두께](docs/screenshots/10-ai-thickness.png) | ![내 이불 두께 재기](docs/screenshots/12-measure-bed.png) | ![카드](docs/screenshots/3-card-fit.png) | ![제품](docs/screenshots/11-cards-my-bed.png) | ![안내](docs/screenshots/5-answers.png) |

<img src="docs/screenshots/13-bed-card.png" width="260" alt="내 이불 두께 결과 카드">

Playwright Chromium 390×844에서 찍었습니다.

## AI 도구

Claude Code(Claude Opus 5.6)로 답변 분류, 코드, 문구, 검사를 만들었습니다. 글꼴은 Pretendard(SIL OFL 1.1)입니다.

---

자취방 토퍼 고를 때 도움 됐다면 오른쪽 위 ⭐ Star 한 번 눌러 주세요!
