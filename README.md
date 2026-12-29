# 맨바닥에 깔아도 돼?

폰 세워 봐, 원룸 바닥 토퍼 사기 전에 실물 높이 확인.

사이트: https://ejjm0727-beep.github.io/room-fit-check/

자취방 바닥에 깔 토퍼를 사기 전에, 폰을 방바닥에 세워 5~13cm 두께를 실물 크기로 보는 웹페이지입니다.

![첫 화면. 8cm 토퍼가 실물 두께로 보인다](docs/screenshots/1-first-8cm.png)

## 찾은 것

GenRank.com의 질문 “토퍼 매트리스 추천해 줘”에 대한 10주 치(2026-10-25 주~2026-12-27 주) AI 답변 72편을 읽었습니다.

- 맨바닥용 최소 두께를 숫자로 말한 답은 33편이고, 기준은 5cm부터 11cm까지 갈립니다. 7cm는 10편, **8cm는 19편**, 10cm는 32편의 기준을 채웁니다.
- 추천 제품 가운데 이름에 ‘바닥’이 든 것은 15개입니다. 8cm보다 얇은 것이 9개, 8cm 이상이 5개, 두께를 고르는 것이 1개입니다. 9개는 이름에 ‘침대’도 함께 있어 침대 위에 까는 용도일 수 있습니다.

출처: GenRank.com. 자체 분석, GenRank 공식 결과 아님. 품질·판매 순위 아님.

## 실행

Node.js 22 이상이 필요합니다. 저장소에 든 `data/topper.json`으로 키 없이 만들 수 있습니다.

```bash
npm install
npm run build
npx playwright install chromium
npm run check
npm test
```

결과는 `dist/`에 정적 파일로 나옵니다. 배포할 때는 `SITE_URL=https://주소/ npm run build`로 canonical, 공유 그림 주소, sitemap을 넣습니다.

답변을 다시 받으려면 `.env.example`을 `.env`로 복사해 키를 넣고 `npm run collect:weeks`, `npm run curate`를 차례로 실행합니다. 받은 원본은 `data/cache/`에만 두고 저장소에는 올리지 않습니다.

## 쓰는 API

| 경로 | 쓰는 곳 |
|---|---|
| `GET /api/v2/runs` | 측정이 끝난 주 찾기 |
| `GET /api/v2/categories/{key}/questions` | 질문 목록 |
| `GET /api/v2/questions/results` | 이번 주 답변 원문 |
| `GET /api/v2/questions/{slug}/results?week=` | 지난 주 답변 원문 |

키는 내 컴퓨터에서 답변을 받을 때만 씁니다. 방문자의 브라우저는 GenRank API를 부르지 않습니다.

## 실물 크기

브라우저는 화면의 실제 cm를 알려 주지 않습니다. 처음에는 기기 종류로 어림하고 ‘어림 크기’라고 적습니다. 신용카드(85.60 × 53.98mm)를 화면에 대고 맞추면 그 값을 기기에 저장하고 ‘실물 크기’로 바꿉니다. 카드를 세로로 세워 맞추는 것이 기본이고, 눕혀서 짧은 변으로 맞출 수도 있습니다.

## 데이터의 한계

- 질문 하나의 결과입니다. 같은 AI가 여러 주에 비슷한 답을 되풀이해, 33편이 서로 다른 의견 33개는 아닙니다.
- “8~10cm 이상”처럼 범위로 말하면 낮은 쪽으로 셌습니다. 사람이 읽고 가려냈고, `scripts/curate.mjs`가 인용문을 원문과 글자 그대로 대조합니다.
- 제품 두께는 AI 답변에 적힌 값입니다. 상품 페이지와 다를 수 있습니다.
- GenRank.com 질문 페이지에는 최신 주 답변만 나옵니다. 지난 주 인용은 API로 받은 원문에서 옮겼습니다.
- 새 주 답변은 사람이 읽고 표에 더해야 반영됩니다. 자동 갱신은 아직 없습니다.

## 화면

| 5cm | 카드로 맞추기 | 제품 | AI 안내 |
|---|---|---|---|
| ![5cm](docs/screenshots/2-5cm.png) | ![카드](docs/screenshots/3-card-fit.png) | ![제품](docs/screenshots/4-products.png) | ![안내](docs/screenshots/5-answers.png) |

Playwright Chromium 390×844에서 찍었습니다. 상태 안내는 `/?demo=empty`, `/?demo=slow`, `/?demo=error`에서 볼 수 있습니다.

## AI 도구

Claude Code(Claude Opus 5.6)로 답변 분류, 코드, 문구, 검사를 만들었습니다. 글꼴은 Pretendard(SIL OFL 1.1)입니다.
