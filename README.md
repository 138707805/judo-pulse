# 저스트 유도 뉴스 (JUST JUDO NEWS) 🥋

**유도 대회 일정 & IJF 최신 규칙 변경 알리미** — 안양 박달동 **박달 저스트유도짐(JUST JUDO)** 관장님께 선물하는 PWA 웹앱입니다.
대한유도회·IJF 공식 자료를 바탕으로 만들었습니다.

- 라이브: <https://just-judo-news.pages.dev> (이전 주소 <https://judo-pulse.pages.dev> 도 같은 빌드로 동기화)
- 자료 확인일: **2026-12-18 (KST)** · 자동 수집: 매일 1회 (마지막 수집 시각은 앱 설정 → 출처 및 데이터 기준일에 표시)
- 공유 링크 예: `https://just-judo-news.pages.dev/?dojo=저스트%20유도&master=김도현&msg=늘%20감사합니다`
- 기본 도장 배지: `TO. 저스트 유도 관장님께` (도장 이름을 바꾸지 않아도 바로 표시)

## 저스트유도짐 브랜드 반영

박달 저스트유도짐의 실제 공개 자료에서 확인한 로고·색을 바탕으로 앱 전체 디자인을 맞췄습니다.

- **엠블럼** — 인스타그램 `@justjudo_gym` 프로필 사진: 검은 바탕, 파란 타원 링, `JUST JUDO GYM` 링 문자,
  흰 브러시 `J` + 외곽선 `UST` → `src/components/Brand.tsx`의 `JustJudoEmblem`, `public/favicon.svg`,
  `public/brand/just-judo-emblem.svg`, PWA 아이콘
- **워드마크** — 유튜브 `@JUSTJUDOGYM` 채널 아트/프로필과 도장 벽면 사인 `Just Judo`: 둥근 기하학 산세리프
  모노라인 워드마크 → `JustJudoWordmark`, `public/brand/just-judo-wordmark.svg`
- **색** — 파란 유도복과 엠블럼 링의 **코발트 블루** `#16329e` / `#2f6fe0`, 승급심사 현수막·조명의
  **골드** `#e8c25a` / `#8a6408`, 검은 천장의 **잉크 블랙** `#07080b`, 밝은 벽면의 **아이보리** `#f4f0e7`
- **분위기** — 히어로·선물 미리보기 카드는 검정→코발트 그라디언트에 금빛 포인트와 파란·금빛 원 링,
  헤더의 선물 배지는 현수막처럼 검정 바탕 + 금빛 글자

자세한 확인 근거와 제작 기준은 `deliverables/judo-app/JUST-JUDO-BRAND.md`를 참고하세요.

## 기능

### 0. 처음 보는 사람을 위한 온보딩 (v3)
- **한 줄 앱 소개**: "국내외 유도 대회 일정과 IJF 최신 개정 규칙을 한눈에"
- **원터치 앱 설치(PWA Install)**: `beforeinstallprompt`를 받으면 헤더와 첫 화면 배너의 **`앱으로 설치`** 버튼으로 바로 설치. iPhone Safari 등에서는 **2단계 설치 안내 시트**(공유 → 홈 화면에 추가)를 제공합니다.
- 첫 화면 설치 배너는 닫으면 다시 뜨지 않습니다(`localStorage`).

### 1. 대회 일정 탭
- 2026년 12월 ~ 2027년 주요 대회: **검증 기본 일정 25개 + 자동 수집 일정** (2026-12-21 수집 기준 총 87개 = 전국·국제 74 + 경기도·시군 13)
- **자동 수집 출처 (v6)**: 대한유도회(대회일정·공지), **스포츠다이어리 유도**(대한유도회·초중고연맹·대학연맹·시도대회·체전 달력 — 대회 기간·장소·참가신청 기간), 유술가들, 유도왕닷컴, **IJF 공식 API**(주요 대회 + 컨티넨탈 오픈 + 아시아 지역 대회). 같은 대회가 여러 출처에 있으면 하나로 합치고 다른 출처는 카드의 추가 링크로 남깁니다.
- **대회 소식**: 구글 뉴스 RSS에서 유도 대회 기사(제목·매체·링크, 최근 45일·최대 40건)를 모아 일정 목록 아래에 보여줍니다.
- **경기도·시군 대회 (v5)**: 경기도시군 유도회·유도왕닷컴·유술가들에서 확인한 2026년 10~12월 경기도 시·군 대회 10개(수원·고양·성남·김포·하남·과천·시흥·화성 + 추계 경기도회장배·경기도지사배)를 출처·날짜·장소·**참가 구분**과 함께 수록. 2027년 일정이 올라오면 매일 자동 수집이 반영합니다.
- 분류 필터: **전체 / 전국·국제 / 경기도·시군 / 생활체육** (검색 결과에 맞춰 개수 갱신). 경기도 대회 카드에는 `경기도·시군` 뱃지, 참가 구분(예: 생활체육부 초등부·중고등부·일반부) 행이 표시됩니다.
- **최근에 열린 대회**: 지난 150일 이내 종료된 대회를 목록 아래 '종료' 섹션으로 분리해 보여줍니다 (경기도 대회 이력 포함).
- **관심 대회 저장**: 대회 카드의 `관심 대회` 버튼으로 저장하면 `관심 대회` 필터에 모입니다 (이 기기 브라우저 `localStorage`에만 저장).
- **캘린더에 추가**: 날짜가 확정된 예정 대회는 `.ics` 파일(종일 일정 — 장소·접수 기간·주최·공지 링크 포함)로 내려받아 휴대폰·PC 캘린더에 넣을 수 있습니다. 접수 마감일이 남아 있으면 `[접수 마감]` 일정도 함께 들어갑니다.
- **접수 마감 임박 표시**: 접수 안내 문구에서 마감일을 읽어 14일 이내면 카드에 `마감 D-n`(당일은 `오늘 마감`)을 붙입니다.
- **빠른 키워드 검색**: 대회명·장소·도시·주최·성격·비고를 검색 (예: `부산`, `그랜드슬램`) + 빠른 검색어 칩 + 검색어 지우기
- **다가오는 대회** 히어로 카드 + **D-day 배지** (D-49, D-DAY, 진행 중, 일정 미정) — 검색 중에는 결과에 집중하도록 히어로를 숨깁니다.
- 월별 그룹, 날짜·장소·접수 기간·비고·공식 링크·자료 확인일, 넉넉한 카드 여백과 44px 터치 영역
- 대한유도회 2027년도 사업일정표는 아직 공지 전(2026-12-18 확인)이라 공지된 대회만 실었습니다.

### 2. 규칙 변경 탭
- IJF **2025 시즌 대개편**(유효 부활, 머리 사용 허용, 아래 벨트 잡기 허용 등) + **2026 시즌 보완**(유효 확대, 잡기 풀기 완화, 시간 끌기 경고, 우시로산카쿠 반칙승 등)
- **핵심 변경 Top 5 요약** — 처음 보는 분이 스크롤 부담 없이 먼저 보는 카드. 누르면 해당 규칙 카드가 펼쳐지며 이동합니다.
- **규칙 검색 + 인기 검색어 칩**: `유효`, `잡기`, `지도`, `골든스코어`, `머리`, `벨트`
- **아코디언 카드 22개**: 기본은 제목·한 줄 핵심만 보이고, 카드를 누르면 **기존 vs 변경 후 · 도장 지도 포인트 · 출처 링크**가 펼쳐집니다. `모두 펼치기/접기` 지원.
- 분류 필터: **전체 / 득점 / 잡기 / 반칙·지도 / 골든스코어**
- 타임라인(2024.12 → 2026.6)은 접기/펼치기 패널로 정리

### 3. 공유·설치 탭 (기존 '선물 설정')
- 기본 화면에 **QR 코드로 공유하기 · 링크 복사 · 홈 화면에 설치 방법**을 먼저 배치
- **QR 코드** 생성·PNG 저장 (QR 카드 상단에 저스트 유도 뉴스·Just Judo 브랜딩), **공유 링크** 복사·공유
- **`앱으로 설치`** 버튼(지원 브라우저) 또는 iPhone Safari / Android Chrome **2단계 설치 안내**
- **`배지 문구 바꾸기`** 접기/펼치기 패널: 도장 이름·관장님 성함·한 줄 메시지(기본값 **저스트 유도**)를 바꾸면 앱 상단 배지(`TO. ○○유도관 ○○○ 관장님께`)와 링크·QR 코드가 바로 바뀝니다.
- 같은 내용이 URL 파라미터(`dojo`, `master`, `msg`)로 전달되어 링크 하나로 그대로 전달됩니다. 기본 도장명(저스트 유도)은 주소창 파라미터에서 생략됩니다.
- QR 카드 하단 문구는 `JUST JUDO GYM · 저스트 유도`로 표시됩니다.

### 4. 질문하기 탭 (Cloudflare Workers AI 무료 유도 전반 Q&A)
- **유도에 관한 건 뭐든** 묻는 탭: 기술(업어치기 등)·굳히기·잡기 싸움·낙법, 훈련·체력·체중 관리, 체급·대회 운영, 승단(급·단·띠), 도복·용품, 예절·용어, 대회 일정·IJF 규칙. 유도와 무관한 질문(점심 메뉴, 코딩 등)에는 정중히 유도 질문을 안내합니다.
- 질문 입력창 + **추천 질문 칩 6개**("업어치기 잘하는 법 알려줘", "유도 띠(급·단)는 어떻게 올라가?", "이번 달 경기도 생활체육 대회 뭐 있어?", "최근 바뀐 IJF 반칙/지도 기준 알려줘", "유도 체급은 어떻게 나뉘어?", "시합 전 체중 관리 팁") + **답변 카드**(AI 답변 / 앱 자료 요약 배지, 근거 자료 링크).
- 백엔드: Cloudflare Pages Function `functions/api/ask.ts` (`POST /api/ask`, `{ "question": "..." }`).
  - Workers AI 바인딩 `env.AI`로 `@cf/meta/llama-3.1-8b-instruct-fast` 호출 (무료 일일 한도 안에서 사용).
  - 시스템 프롬프트: "유도에 관한 모든 질문에 답하는 친절한 유도 도우미" 역할, 한국어·초보자 눈높이, 기술 이름은 원어 병기(예: 업어치기(세오이나게)). 일반 유도 지식은 자료에 없다는 이유로 거절하지 않도록 지시합니다.
  - 근거 자료: **질문과 관련된 유도 기본 지식 주제**(`src/data/judo-guide.ts`, 최대 3개 — 입력 토큰 절약) + **앱 내장 대회 일정(다가오는 대회 + 최근 60일) · IJF 규칙**. 대회 날짜·대회명·규칙 변경은 자료를 우선 근거로 하고, 자료에 없는 대회 일정은 지어내지 말고 "앱 자료에서는 확인되지 않아요" + 공식 공지 확인을 안내합니다.
  - **Gemini 보조 경로**: `env.AI`가 없거나 Workers AI가 실패(4006 한도 초과·429 등)·빈 응답이면, Pages 시크릿 `GEMINI_API_KEY`가 있을 때 같은 시스템 프롬프트로 Google Gemini API(`generateContent`, 기본 모델 `gemini-3.5-flash-lite`, `GEMINI_MODEL`로 변경 가능 — 예: 별칭 `gemini-flash-lite-latest`. 2.5 Flash/Flash-Lite는 신규 사용자에게 404)를 불러 `mode: "ai"`로 답합니다. 키는 `x-goog-api-key` 헤더로만 보내고 로그·응답에 남기지 않으며, Gemini 실패는 `console.error('[ask] Gemini 호출 실패', { name, message })`로 기록한 뒤 아래 내장 폴백으로 넘어갑니다.
  - 폴백 응답에는 진단용 선택 필드 `fallbackReason`이 붙습니다: `quota`(4006·daily free allocation·neuron·429·rate limit 등 한도 소진) / `error`(그 외 AI 호출 오류) / `empty`(빈 응답). 오류는 `console.error('[ask] Workers AI 호출 실패', { name, message })`로 남아 Pages 함수 실시간 로그에서 확인할 수 있습니다. `env.AI` 바인딩이 없으면 이 필드가 붙지 않습니다.
  - 질문 길이 **300자** 제한, 같은 IP **1분 8회** 요청 제한(초과 시 429 + `Retry-After: 60`).
- **이어 묻기**: 같은 대화에서 다시 물으면 직전 질문·답변(최대 2차례, 답변 600자)을 함께 보내 맥락을 이어 갑니다. `새 대화 시작`으로 지울 수 있고, 대화는 서버에 저장하지 않습니다.
- **폴백**: `env.AI` 바인딩이 없거나(로컬·미리보기), 무료 한도 초과(4006/429) 등으로 AI 호출이 실패하면 내장 데이터를 키워드로 찾아 정리한 답을 돌려줍니다 — 유도 기본 지식 14개 주제(기술·굳히기·잡기·낙법·점수·승단·체급·체중 관리·훈련·대회 운영·도복·예절/용어·입문), 대회 일정(월·경기도·생활체육/국제 조건), 규칙 분류. `npm run dev`처럼 `/api/ask` 자체가 없는 환경에서도 프론트엔드가 같은 폴백으로 답하므로 앱이 깨지지 않습니다.
- 공용 로직은 `src/lib/ask.ts` (프론트엔드·Pages Function 공용, React 비의존).

### 5. 설정 (v4)
- 헤더의 **톱니바퀴(설정)** 버튼과 **공유·설치** 탭의 `글자 크기 · 테마 · 출처 설정` 버튼으로 설정 모달을 엽니다. (Escape·바깥 클릭·닫기 버튼으로 닫힘)
- **글자 크기**: `작게`(15px) / `보통`(16px) / `크게`(18px) / `아주 크게`(20px) — 문서 루트 `font-size`를 즉시 바꿔 앱 전체에 반영하고 `localStorage`(`judo-pulse:font-size`)에 저장합니다.
- **테마**: `시스템` / `라이트` / `다크` — 선택값을 저장하고 즉시 적용합니다. (헤더의 해·달 버튼은 라이트↔다크 빠른 전환)
- **배지 문구**: 도장 이름·관장님 성함·한 줄 메시지를 설정 안에서 바로 바꾸고, `기본값 초기화`로 `TO. 저스트 유도 관장님께`로 되돌립니다.
- **출처 및 데이터 기준일**: 대한유도회·IJF·British Judo·Judo Australia 공식 출처 링크 목록과 마지막 확인일 `2026-12-18 (KST)`를 표시합니다.
- 공유 링크는 현재 열린 주소(`window.location.origin`, 새 도메인 `https://just-judo-news.pages.dev`)를 기준으로 만들어집니다.

### 공통
- **PWA**: `manifest.webmanifest` + 서비스 워커(`sw.js`, 캐시 `just-judo-news-v4`)로 앱 셸 오프라인 캐시, [홈 화면에 추가] 지원
- **다크 / 라이트 모드**: 시스템 설정을 따르며 헤더 버튼·설정 패널에서 전환(저장됨)
- **글자 크기 4단계**: 설정 패널에서 앱 전체 글자 크기를 바꾸고 기기에 저장
- **뒤로가기 히스토리 미누적**: 탭·파라미터 변경은 모두 `history.replaceState` 사용 (`pushState` 없음)
- 반응형 (모바일 390px 우선, PC·태블릿 대응), 접근성(대비·44px 터치 영역·스킵 링크·aria 속성)
- 외부 폰트·라이브러리 호출 없음 — QR 코드도 브라우저에서 직접 생성, 로고·워드마크는 인라인 SVG

## 기술 스택

- Vite 8 + React 19 + TypeScript 7
- Vitest 5 + Testing Library (단위·컴포넌트 테스트 122개)
  - 테스트는 매일 바뀌는 자동 수집 데이터 대신 **고정 스냅숏**(`src/test/fixtures/*.json`, `vite.config.ts`의 `test.alias`)을 읽습니다. 수집된 대회가 날짜가 지나 빠지거나 소스가 하루 실패해도 테스트가 깨져 수집·배포가 멈추지 않습니다.
  - 실제 수집 데이터는 `src/data/liveData.test.ts`가 모양(비어 있지 않음·id·날짜·링크)만 검증합니다. 스냅숏을 갱신하려면 `cp src/data/{synced-events,sync-meta,synced-news}.json src/test/fixtures/` 후 테스트를 맞춥니다.
- `qrcode` (QR 생성)
- 배포: Cloudflare Pages (`just-judo-news.pages.dev`, 프로젝트 `just-judo-news` / `judo-pulse.pages.dev`, 프로젝트 `judo-pulse`)
- 자동 수집: `scripts/sync-judo-data.mjs` (Node 22 내장 fetch, 별도 의존성 없음) + GitHub Actions `.github/workflows/sync-data.yml` (매일 06:00 KST + `workflow_dispatch`)

## 개발 명령

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # 단위 테스트
npm run build     # 타입 검사 + 프로덕션 빌드 (dist/)
node scripts/sync-judo-data.mjs # 대회 일정·소식 자동 수집 → src/data/synced-events.json · synced-news.json · sync-meta.json 갱신
python3 scripts/make_icons.py   # PWA 아이콘 재생성 (PIL)
```

## 폴더 구조

```
src/
  App.tsx                  탭 상태·테마·선물 프로필·replaceState URL 동기화
  components/
    Brand.tsx              저스트유도짐 엠블럼 · Just Judo 워드마크 SVG
    Header.tsx             브랜드·다크모드·설정 버튼·선물 배지
    TabNav.tsx             하단(모바일)/상단(PC) 탭
    ScheduleTab.tsx        대회 일정 (히어로·필터·D-day·월별 목록·관심 대회·캘린더에 추가)
    RulesTab.tsx           규칙 변경 (타임라인·필터·비교 카드)
    AskTab.tsx             질문하기 (질문 입력·추천 질문 칩·답변 카드, /api/ask 실패 시 내장 폴백)
    GiftTab.tsx            공유·설치 (QR·링크·설치 안내·배지 문구 접기 패널)
    InstallPrompt.tsx      앱 설치 훅·배너·2단계 설치 안내 시트
    SettingsPanel.tsx      설정 모달(글자 크기·테마·배지 문구·출처/기준일)
  data/
    events.ts              기본 검증 대회 25개 + 자동 수집 일정 병합(mergeEvents) → EVENTS
    synced-events.json     자동 수집 일정 (대한유도회·스포츠다이어리·유술가들·유도왕닷컴·IJF·경기도)
    synced-news.json       자동 수집 대회 소식 (구글 뉴스 RSS — 제목·매체·링크)
    news.ts                대회 소식 로더 → NEWS
    sync-meta.json         마지막 수집 시각·소스별 상태·링크 점검 결과
    sync.ts                수집 상태 메타데이터 로더·표시용 포맷
    rules.ts               규칙 변경 22개 + 타임라인 (출처 포함)
    judo-guide.ts          유도 전반 Q&A 기본 지식 14개 주제 (프롬프트 참고 자료·폴백 답변)
    sources.ts             설정 패널용 공식 출처 목록(대한유도회·스포츠다이어리·유술가들·유도왕닷컴·구글 뉴스·수원시유도회·경기도체육회·IJF·British Judo·Judo Australia)
  lib/
    dday.ts                KST 날짜·D-day 계산
    calendar.ts            대회 → .ics(종일 일정) 만들기
    favorites.ts           관심 대회 id 저장(localStorage)
    share.ts               선물 프로필 기본값·공유 URL(새 도메인 기본값)
    install.ts             PWA 설치(beforeinstallprompt) 도우미
    theme.ts               테마 설정
    ask.ts                 질문하기 공용 로직 (질문 검증·유도 전반 프롬프트·폴백 답변)
    fontSize.ts            글자 크기 4단계 설정·적용
public/
  manifest.webmanifest     PWA 매니페스트
  sw.js                    서비스 워커
  favicon.svg              저스트유도짐 엠블럼 파비콘
  brand/                   저스트유도짐 엠블럼·워드마크 SVG
  icons/                   PWA 아이콘 (192/512/maskable/apple-touch)
functions/api/ask.ts       Cloudflare Pages Function — POST /api/ask (Workers AI + 폴백·요청 제한)
scripts/sync-judo-data.mjs 대회 일정 자동 수집 스크립트
scripts/make_icons.py      아이콘 생성 스크립트
.github/workflows/sync-data.yml  매일 자동 수집 → 테스트·빌드 → 커밋 → Cloudflare Pages 배포 → 수집 건강 검사
.github/workflows/ci.yml         PR·main 푸시마다 테스트·타입 검사·빌드
scripts/check-sync-health.mjs    이틀 연속 수집 실패·0건이 된 소스가 있으면 워크플로를 실패로 표시(GitHub 실패 알림)
```

## 질문하기(AI) 설정 — Cloudflare Pages AI 바인딩 연결

바인딩이 없어도 질문하기 탭은 내장 데이터 폴백으로 동작합니다. AI 답변을 켜려면 Pages 프로젝트마다 한 번 연결하세요.

1. Cloudflare 대시보드 → **Workers & Pages** → Pages 프로젝트(`just-judo-news`, `judo-pulse` 각각) 선택
2. **Settings → Bindings → Add → Workers AI**
3. **Variable name**을 정확히 `AI`로 입력 (코드가 `env.AI`를 읽습니다). Production과 Preview 환경 모두 추가 권장
4. 저장 후 **다시 배포**해야 적용됩니다 (GitHub Actions `sync-data.yml` 재실행 또는 `wrangler pages deploy dist`).
   `wrangler pages deploy`는 저장소 루트의 `functions/` 폴더를 자동으로 함께 배포합니다.
5. 확인: 배포 주소에서 질문하기 탭 답변 카드에 **AI 답변** 배지가 보이면 연결된 것입니다 (`앱 자료 요약`이면 폴백).

```bash
curl -X POST https://just-judo-news.pages.dev/api/ask -H 'content-type: application/json' -d '{"question":"유효가 뭐야?"}'
```

로컬에서 Function까지 시험하려면 (`--ai`는 실제 계정의 Workers AI를 호출합니다):

```bash
npm run build && npx wrangler pages dev dist --ai AI
```

- 무료 플랜은 Workers AI 일일 무료 한도(뉴런) 안에서만 동작하고, 한도를 넘으면 자동으로 폴백 답변으로 바뀝니다.
- 모델을 바꾸려면 `functions/api/ask.ts`의 `AI_MODEL`을 수정하세요.
- 요청 제한은 Function 인스턴스 메모리 기준(간이)입니다. 남용이 보이면 Cloudflare 대시보드의 Rate Limiting 규칙을 `/api/ask`에 추가하세요.

## 자료 출처

**국내 일정**
- 대한유도회 뉴스/공지 · 대회 목록 (`judo.sports.or.kr`) — 2027 동트는 동해, 2027 사천우주항공컵, 2027 국가대표 선발 내규
- 부산광역시유도회 공지 (`busanjudo.com`), 부안군체육회 (`buansports.com`)
- 스포츠다이어리 대회 상세, 유도왕닷컴, 유술가들 정리

**국제 일정**
- IJF Calendar 2026 (2026-10-06판), IJF Calendar 2027 (2026-10-26판), IJF 대회 페이지 `ijf.org/events/...`

**경기도·시군 일정 (v5)**
- 유술가들 경기도 유도 대회 (`yusulga.com/tournaments/region/경기/judo`) — 2026년 10~11월 시·군 대회 8개
- 유도왕닷컴 경기일정 (스포츠다이어리 연결) — 제50회 추계 경기도회장배(12.11), 2026 경기도지사배(12.12~13)
- 수원시유도회 공지, 경기도체육회 종목단체(경기도유도회) — 2027년 확정 일정 없음 확인(2026-12-19)

**규칙 변경**
- IJF — *Judo Presents the New Rules* (2024-12-13), *New Rules: What to Remember* (2024-12-17), *Rules Confirmed Ahead of a New Season* (2026-01-06)
- IJF Sport & Organisation Rules — Refereeing Rules v21.01.2026
- British Judo — 2025 / 2026 Contest Rules 안내, Judo Australia — 2026 규칙 변경 설명 자료

**브랜드 참고**
- 인스타그램 `@justjudo_gym` (프로필 엠블럼·현장 사진), 유튜브 `@JUSTJUDOGYM` (채널 아트·프로필), 다짐 `da-gym` 박달 저스트유도짐 페이지 사진 (2026-12-18 확인)

> 일정·규칙은 주최 측 사정으로 바뀔 수 있습니다. 참가 신청·지도 전에 각 대회 공식 공지와 IJF 최신 문서를 확인하세요.
