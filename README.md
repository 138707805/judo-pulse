# 유도 펄스 (Judo Pulse) 🥋

**유도 대회 일정 & IJF 최신 규칙 변경 알리미** — 대한유도회·IJF 공식 자료를 바탕으로 만든 유도장 관장님 선물용 PWA 웹앱입니다.

- 라이브: <https://judo-pulse.pages.dev>
- 자료 확인일: **2026-12-18 (KST)**
- 선물 링크 예: `https://judo-pulse.pages.dev/?dojo=한길유도관&master=김도현&msg=늘%20감사합니다`

## 기능

### 1. 대회 일정 탭
- 2026년 12월 ~ 2027년 주요 대회 **25개** 수록 (대한유도회 공지·시도유도회·부안군체육회, IJF 공식 캘린더와 대회 페이지 기준)
- 분류 필터: **전체 / 국내 / 국제 / 생활체육**
- **다가오는 대회** 히어로 카드 + **D-day 배지** (D-49, D-DAY, 진행 중, 일정 미정)
- 월별 그룹, 날짜·장소·접수 기간·비고·공식 링크·자료 확인일
- 대한유도회 2027년도 사업일정표는 아직 공지 전(2026-12-18 확인)이라 공지된 대회만 실었습니다.

### 2. 규칙 변경 탭
- IJF **2025 시즌 대개편**(유효 부활, 머리 사용 허용, 아래 벨트 잡기 허용 등) + **2026 시즌 보완**(유효 확대, 잡기 풀기 완화, 시간 끌기 경고, 우시로산카쿠 반칙승 등)
- **기존 → 변경 후** 비교 카드 **22개**, 분류 필터: **전체 / 득점 / 잡기 / 반칙·지도 / 골든스코어**
- 카드마다 **도장 지도 포인트**와 IJF·British Judo·Judo Australia **출처 링크** 수록
- 2024.12 발표 → 2025.2 시행 → 2026.1 SOR 개정 → 2026.6 울란바토르 GS부터 LA 2028까지 규정 고정 타임라인

### 3. 선물 설정 탭
- **도장 이름 · 관장님 성함 · 한 줄 메시지**를 넣으면 앱 상단에 **전용 배지**(`TO. ○○유도관 ○○○ 관장님께`)가 표시됩니다.
- 내용이 담긴 **공유 링크** 생성·복사, **QR 코드** 생성·PNG 저장
- 같은 내용이 URL 파라미터(`dojo`, `master`, `msg`)로 전달되어 링크 하나로 그대로 선물됩니다.
- 홈 화면에 추가하는 방법(iPhone Safari / Android Chrome) 안내

### 공통
- **PWA**: `manifest.webmanifest` + 서비스 워커(`sw.js`)로 앱 셸 오프라인 캐시, [홈 화면에 추가] 지원
- **다크 / 라이트 모드**: 시스템 설정을 따르며 헤더 버튼으로 전환(저장됨)
- **뒤로가기 히스토리 미누적**: 탭·파라미터 변경은 모두 `history.replaceState` 사용 (`pushState` 없음)
- 반응형 (모바일 390px 우선, PC·태블릿 대응), 접근성(대비·44px 터치 영역·스킵 링크·aria 속성)
- 외부 폰트·라이브러리 호출 없음 — QR 코드도 브라우저에서 직접 생성

## 기술 스택

- Vite 8 + React 19 + TypeScript 7
- Vitest 5 + Testing Library (단위·컴포넌트 테스트 36개)
- `qrcode` (QR 생성)
- 배포: Cloudflare Pages (`judo-pulse.pages.dev`)

## 개발 명령

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # 단위 테스트
npm run build     # 타입 검사 + 프로덕션 빌드 (dist/)
```

## 폴더 구조

```
src/
  App.tsx                  탭 상태·테마·선물 프로필·replaceState URL 동기화
  components/
    Header.tsx             브랜드·다크모드 버튼·선물 배지
    TabNav.tsx             하단(모바일)/상단(PC) 탭
    ScheduleTab.tsx        대회 일정 (히어로·필터·D-day·월별 목록)
    RulesTab.tsx           규칙 변경 (타임라인·필터·비교 카드)
    GiftTab.tsx            선물 설정 (배지·링크·QR·설치 안내)
  data/
    events.ts              대회 25개 (출처·확인일 포함)
    rules.ts               규칙 변경 22개 + 타임라인 (출처 포함)
  lib/
    dday.ts                KST 날짜·D-day 계산
    share.ts               선물 프로필·공유 URL
    theme.ts               테마 설정
public/
  manifest.webmanifest     PWA 매니페스트
  sw.js                    서비스 워커
  icons/                   PWA 아이콘 (192/512/maskable/apple-touch)
  favicon.svg
scripts/make_icons.py      아이콘 생성 스크립트
```

## 자료 출처

**국내 일정**
- 대한유도회 뉴스/공지 · 대회 목록 (`judo.sports.or.kr`) — 2027 동트는 동해, 2027 사천우주항공컵, 2027 국가대표 선발 내규
- 부산광역시유도회 공지 (`busanjudo.com`), 부안군체육회 (`buansports.com`)
- 스포츠다이어리 대회 상세, 유도왕닷컴, 유술가들 정리

**국제 일정**
- IJF Calendar 2026 (2026-10-06판), IJF Calendar 2027 (2026-10-26판), IJF 대회 페이지 `ijf.org/events/...`

**규칙 변경**
- IJF — *Judo Presents the New Rules* (2024-12-13), *New Rules: What to Remember* (2024-12-17), *Rules Confirmed Ahead of a New Season* (2026-01-06)
- IJF Sport & Organisation Rules — Refereeing Rules v21.01.2026
- British Judo — 2025 / 2026 Contest Rules 안내, Judo Australia — 2026 규칙 변경 설명 자료

> 일정·규칙은 주최 측 사정으로 바뀔 수 있습니다. 참가 신청·지도 전에 각 대회 공식 공지와 IJF 최신 문서를 확인하세요.
