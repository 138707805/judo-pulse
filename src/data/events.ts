import type { EventCategory, EventScope, JudoEvent } from '../types';
import syncedData from './synced-events.json';

/** 이 앱의 모든 일정·규칙 자료를 마지막으로 확인한 날짜 (KST) */
export const VERIFIED_AT = '2026-12-18';

/** 대한유도회 홈페이지 공지·대회 목록 */
export const KJA_NOTICE_LIST = 'http://judo.sports.or.kr/News/Notice/list.asp';
export const KJA_MATCH_LIST = 'http://judo.sports.or.kr/Match/Country/Ajax/MatchList.asp';

/** IJF 공식 캘린더 PDF (2026: 2026-10-06판, 2027: 2026-10-26판) */
export const IJF_CALENDAR_2026 =
  'https://78884ca60822a34fb0e6-082b8fd5551e97bc65e327988b444396.ssl.cf3.rackcdn.com/up/2026/10/IJF_Calendar_2026_version_2026-1791277762.pdf';
export const IJF_CALENDAR_2027 =
  'https://78884ca60822a34fb0e6-082b8fd5551e97bc65e327988b444396.ssl.cf3.rackcdn.com/up/2026/10/IJF_Calendar_2027_version_2026-1793019502.pdf';

export const CATEGORY_LABEL: Record<EventCategory, string> = {
  domestic: '국내',
  international: '국제',
  lifestyle: '생활체육',
};

export const SCOPE_LABEL: Record<EventScope, string> = {
  national: '전국·국제',
  gyeonggi: '경기도·시군',
};

/** 손으로 검증해 넣은 기본 일정 (대회 25개, 2026-12-18 확인) */
export const CURATED_EVENTS: JudoEvent[] = [
  // ───────────────────────── 2026년 12월 (국내) ─────────────────────────
  {
    id: 'buan-noul-2026',
    name: '2026 부안 노을배 생활체육 유도대회',
    start: '2026-12-19',
    end: '2026-12-19',
    place: '부안 스포츠파크 (전북 부안군 행안면 체육공원길 31)',
    region: '전북 부안',
    category: 'lifestyle',
    kind: '생활체육 · 지역',
    organizer: '부안군유도회',
    deadline: '접수 마감 2026.12.14 17:00',
    note: '초등부~일반부 남녀 개인전·학생 단체전 (중·고등부 이상 엘리트 선수 제외)',
    url: 'http://www.buansports.com/shop_contents/schedule2_list.htm?schedule2_code=res_def',
    urlLabel: '부안군체육회 일정',
    extraLinks: [
      {
        label: '유술가들 대회 상세',
        url: 'https://yusulga.com/tournaments/2026-%EB%B6%80%EC%95%88-%EB%85%B8%EC%9D%84%EB%B0%B0-%EC%83%9D%ED%99%9C%EC%B2%B4%EC%9C%A1-%EC%9C%A0%EB%8F%84%EB%8C%80%ED%9A%8C',
      },
    ],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'busan-captain-2026',
    name: '2026 부산광역시 회장배 유도대회',
    start: '2026-12-20',
    end: '2026-12-20',
    place: '부산외국어대학교 B동 실내체육관',
    region: '부산',
    category: 'lifestyle',
    kind: '지역대회',
    organizer: '부산광역시유도회',
    deadline: '접수 마감 2026.11.27 17:00',
    note: '원래 12.19~20 이틀 일정 → 12.20 하루로 변경. 당일 계체 08:00~09:00',
    url: 'http://busanjudo.com/community/selectNoticeDetail.do?seq=1248',
    urlLabel: '부산광역시유도회 변경 공지',
    extraLinks: [
      { label: '대회 상세', url: 'http://busanjudo.com/event/selectEventDetail.do?seq=1247' },
      { label: '유도왕닷컴 안내', url: 'https://judowang.com/busan-president-cup-2026-schedule-change/' },
    ],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'final-cup-2026',
    name: '2026 파이널컵 전국유도챔피언십',
    start: '2026-12-20',
    end: '2026-12-20',
    place: '국제대학교 대체육관',
    category: 'lifestyle',
    kind: '생활체육',
    organizer: '주최 측 공고 (스포츠다이어리 등록)',
    deadline: '접수 2026.12.6~12.15',
    note: '같은 날 부산 회장배와는 장소·주최가 다른 별개 대회',
    url: 'https://sportsdiary.co.kr/M_Player/Result/institute-search.asp?SearchDate=2026-12-20&GameTitleIDX=588&HostCodeColor=495c6b',
    urlLabel: '대회 공식 상세',
    extraLinks: [
      { label: '유도왕닷컴 안내', url: 'https://judowang.com/final-cup-judo-championship-2026-schedule/' },
    ],
    verifiedAt: VERIFIED_AT,
  },

  // ───────────────────────── 2027년 상반기 (국내) ─────────────────────────
  {
    id: 'donghae-2027',
    name: '2027 동트는 동해 생활체육전국유도대회',
    start: '2027-01-16',
    end: '2027-01-17',
    place: '동해체육관',
    region: '강원특별자치도 동해',
    category: 'lifestyle',
    kind: '생활체육 · 전국',
    organizer: '대한유도회',
    deadline: '접수 2026.12.8~12.14 13:00 (마감)',
    note: '2026년 동호인 등록 기준 · 대표자회의·추첨 2026.12.17',
    url: 'http://judo.sports.or.kr/News/Notice/view.asp?i1=36363038&i2=1',
    urlLabel: '대한유도회 공지',
    extraLinks: [
      { label: '유도왕닷컴 안내', url: 'https://judowang.com/donghae-lifestyle-judo-2027-registration/' },
    ],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'sacheon-2027',
    name: '2027 사천우주항공컵 생활체육전국유도대회',
    start: '2027-01-23',
    end: '2027-01-25',
    place: '사천시 삼천포체육관',
    region: '경남 사천',
    category: 'lifestyle',
    kind: '생활체육 · 전국',
    organizer: '대한유도회',
    deadline: '접수 2026.12.8~12.23 13:00 (접수 중)',
    note: '2026년 동호인 등록 기준 · 대표자회의·추첨 2026.12.29',
    url: 'http://judo.sports.or.kr/News/Notice/view.asp?i1=36363130&i2=1',
    urlLabel: '대한유도회 공지',
    extraLinks: [
      { label: '유도왕닷컴 안내', url: 'https://judowang.com/sacheon-aerospace-lifestyle-judo-2027-registration/' },
    ],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'hoejanggi-2027',
    name: '2027 회장기전국유도대회 (2027년 국가대표 2차 선발전 겸)',
    start: '2027-03-01',
    end: '2027-03-31',
    dateLabel: '2027년 3월 예정 (세부 일정 미정)',
    tentative: true,
    place: '충남 보령 (세부 장소·일정 추후 공고)',
    region: '충남 보령',
    category: 'domestic',
    kind: '전국대회 · 국가대표 선발전',
    organizer: '대한유도회',
    note: '대한유도회 「2027년도 국가대표선수 선발·운영 내규」에 2차 선발전(회장기)이 2027년 3월 보령 개최로 명시. 정확한 날짜·장소는 후속 공고 확인 필요.',
    url: 'http://judo.sports.or.kr/News/Notice/view.asp?i1=36353431',
    urlLabel: '2027 국가대표 선발 내규 공지',
    extraLinks: [
      { label: '유도왕닷컴 2027 선발 안내', url: 'https://judowang.com/how-to-become-korea-judo-national-team-2027/' },
    ],
    verifiedAt: VERIFIED_AT,
  },

  // ───────────────────────── 국제 (IJF) ─────────────────────────
  {
    id: 'masters-2026',
    name: '2026 두샨베 세계마스터스 (Dushanbe World Judo Masters 2026)',
    start: '2026-12-18',
    end: '2026-12-20',
    place: '두샨베 (타지키스탄)',
    category: 'international',
    kind: 'IJF 월드투어 · 마스터스',
    organizer: 'IJF',
    note: '세계 상위 36명 초청 · LA28 올림픽 랭킹 포인트 대회',
    url: 'https://ijf.org/events/masters_2026',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2026 캘린더(PDF)', url: IJF_CALENDAR_2026 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'paris-gs-2027',
    name: '파리 그랜드슬램 2027 (Paris Grand Slam 2027)',
    start: '2027-02-05',
    end: '2027-02-07',
    place: '파리 (프랑스)',
    category: 'international',
    kind: '그랜드슬램',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gs_fra2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'baku-gs-2027',
    name: '바쿠 그랜드슬램 2027 (Baku Grand Slam 2027)',
    start: '2027-02-19',
    end: '2027-02-21',
    place: '바쿠 (아제르바이잔)',
    category: 'international',
    kind: '그랜드슬램',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gs_aze2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'tashkent-gs-2027',
    name: '타슈켄트 그랜드슬램 2027 (Tashkent Grand Slam 2027)',
    start: '2027-03-05',
    end: '2027-03-07',
    place: '타슈켄트 (우즈베키스탄)',
    category: 'international',
    kind: '그랜드슬램',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gs_uzb2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'linz-gp-2027',
    name: '그랑프리 오스트리아 2027 (Linz)',
    start: '2027-03-12',
    end: '2027-03-14',
    place: '린츠 (오스트리아)',
    category: 'international',
    kind: '그랑프리',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gp_aut2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'tbilisi-gs-2027',
    name: '트빌리시 그랜드슬램 2027 (Tbilisi Grand Slam 2027)',
    start: '2027-03-26',
    end: '2027-03-28',
    place: '트빌리시 (조지아)',
    category: 'international',
    kind: '그랜드슬램',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gs_geo2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'asian-champs-2027',
    name: '아시아선수권 2027 (개인전·혼성단체전)',
    start: '2027-04-19',
    end: '2027-04-22',
    place: '쿠웨이트시티 (쿠웨이트)',
    category: 'international',
    kind: '대륙선수권',
    organizer: 'JUA · IJF',
    note: '개인전 4.19~21, 혼성단체전 4.22 (IJF 2027 캘린더 기준)',
    url: 'https://ijf.org/events/jua_sen2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'dushanbe-gs-2027',
    name: '두샨베 그랜드슬램 2027 (Dushanbe Grand Slam 2027)',
    start: '2027-04-30',
    end: '2027-05-02',
    place: '두샨베 (타지키스탄)',
    category: 'international',
    kind: '그랜드슬램',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gs_tjk2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'world-champs-2027',
    name: '아스타나 세계선수권 2027 (개인전·혼성단체전)',
    start: '2027-06-07',
    end: '2027-06-14',
    place: '아스타나 (카자흐스탄)',
    category: 'international',
    kind: '세계선수권',
    organizer: 'IJF',
    note: '개인전 6.7~13, 혼성단체전 6.14',
    url: 'https://ijf.org/events/wc_sen2027',
    urlLabel: 'IJF 개인전 페이지',
    extraLinks: [
      { label: '혼성단체전 페이지', url: 'https://ijf.org/events/wc_sen_teams2027' },
      { label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 },
    ],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'ulaanbaatar-gs-2027',
    name: '울란바토르 그랜드슬램 2027 (Ulaanbaatar Grand Slam 2027)',
    start: '2027-06-25',
    end: '2027-06-27',
    place: '울란바토르 (몽골)',
    category: 'international',
    kind: '그랜드슬램',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gs_mgl2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'qingdao-gp-2027',
    name: '칭다오 그랑프리 2027 (Qingdao Grand Prix 2027)',
    start: '2027-07-02',
    end: '2027-07-04',
    place: '칭다오 (중국)',
    category: 'international',
    kind: '그랑프리',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gp_chn2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'fisu-2027',
    name: '충청권 세계대학경기대회 2027 — 유도',
    start: '2027-08-02',
    end: '2027-08-05',
    place: '충청권 (대한민국)',
    category: 'international',
    kind: '세계대학경기대회',
    organizer: 'FISU · 조직위원회',
    note: 'IJF 2027 캘린더에 8.2~5, 충청(한국)으로 표시된 유도 종목 일정',
    url: IJF_CALENDAR_2027,
    urlLabel: 'IJF 2027 캘린더(PDF)',
    extraLinks: [
      { label: '유도왕닷컴 2027 주요 일정 정리', url: 'https://judowang.com/2027-major-judo-events-calendar/' },
    ],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'lausanne-gs-2027',
    name: '로잔 그랜드슬램 2027 (Lausanne Grand Slam 2027)',
    start: '2027-08-27',
    end: '2027-08-29',
    place: '로잔 (스위스)',
    category: 'international',
    kind: '그랜드슬램',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gs_sui2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'lima-gp-2027',
    name: '리마 그랑프리 2027 (Lima Grand Prix 2027)',
    start: '2027-09-17',
    end: '2027-09-19',
    place: '리마 (페루)',
    category: 'international',
    kind: '그랑프리',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gp_per2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'budapest-gs-2027',
    name: '헝가리 그랜드슬램 2027 (Hungary Grand Slam 2027)',
    start: '2027-10-01',
    end: '2027-10-03',
    place: '부다페스트 (헝가리)',
    category: 'international',
    kind: '그랜드슬램',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gs_hun2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'world-juniors-2027',
    name: '암만 세계주니어선수권 2027 (개인전·단체전)',
    start: '2027-10-07',
    end: '2027-10-10',
    place: '암만 (요르단)',
    category: 'international',
    kind: '세계주니어선수권',
    organizer: 'IJF',
    note: '개인전 10.7~9 (IJF 대회 페이지 기준), 단체전은 캘린더에 10.10까지 포함',
    url: 'https://ijf.org/events/wc_jun2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'abu-dhabi-gs-2027',
    name: '아부다비 그랜드슬램 2027 (Abu Dhabi Grand Slam 2027)',
    start: '2027-10-22',
    end: '2027-10-24',
    place: '아부다비 (아랍에미리트)',
    category: 'international',
    kind: '그랜드슬램',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gs_uae2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'zagreb-gp-2027',
    name: '자그레브 그랑프리 2027 (Zagreb Grand Prix 2027)',
    start: '2027-11-12',
    end: '2027-11-14',
    place: '자그레브 (크로아티아)',
    category: 'international',
    kind: '그랑프리',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gp_cro2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
  {
    id: 'tokyo-gs-2027',
    name: '도쿄 그랜드슬램 2027 (Tokyo Grand Slam 2027)',
    start: '2027-12-04',
    end: '2027-12-05',
    place: '도쿄 (일본)',
    category: 'international',
    kind: '그랜드슬램',
    organizer: 'IJF',
    url: 'https://ijf.org/events/gs_jpn2027',
    urlLabel: 'IJF 대회 페이지',
    extraLinks: [{ label: 'IJF 2027 캘린더(PDF)', url: IJF_CALENDAR_2027 }],
    verifiedAt: VERIFIED_AT,
  },
];

// ───────────────────────── 자동 수집 데이터 병합 ─────────────────────────

/** scripts/sync-judo-data.mjs 가 갱신하는 자동 수집 일정 */
const RAW_SYNCED: JudoEvent[] = Array.isArray((syncedData as { events?: JudoEvent[] }).events)
  ? ((syncedData as { events?: JudoEvent[] }).events as JudoEvent[])
  : [];

export const SYNCED_AT: string =
  (syncedData as { syncedDateKst?: string }).syncedDateKst ?? VERIFIED_AT;

export const SYNCED_EVENTS: JudoEvent[] = RAW_SYNCED.filter(
  (e) => typeof e?.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.start ?? '') && /^\d{4}-\d{2}-\d{2}$/.test(e.end ?? ''),
).map((e) => ({ ...e, scope: e.scope ?? 'national' }));

function normEventName(value: string): string {
  return value.toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
}

function overlaps(a: { start: string; end: string }, b: { start: string; end: string }): boolean {
  return a.start <= b.end && b.start <= a.end;
}

/** 출처마다 다른 표기를 비교하기 위한 핵심 이름: 괄호 부연·회차·연도·'유도'·'대회' 를 뺀다 (수집 스크립트와 같은 규칙) */
function coreName(name: string): string {
  return normEventName(
    name
      .replace(/\([^)]*\)/g, ' ')
      .replace(/제\s*\d+\s*회|\d{4}\s*(?:년도|년)?/g, ' ')
      .replace(/유도|대회/g, ' '),
  );
}

function nameContains(a: string, b: string): boolean {
  return Boolean(a && b) && (a === b || (Math.min(a.length, b.length) >= 4 && (a.includes(b) || b.includes(a))));
}

function commonPrefixLength(a: string, b: string): number {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  return i;
}

/** 기간이 겹치고 이름이 사실상 같으면(또는 같은 날·같은 장소에 이름 앞부분이 같으면) 같은 대회 */
export function isSameEvent(a: JudoEvent, b: JudoEvent): boolean {
  if (!overlaps(a, b)) return false;
  const ca = coreName(a.name);
  const cb = coreName(b.name);
  if (nameContains(ca, cb) || nameContains(normEventName(a.name), normEventName(b.name))) return true;
  return (
    a.start === b.start &&
    nameContains(normEventName(a.place), normEventName(b.place)) &&
    commonPrefixLength(ca, cb) >= 5
  );
}

/** 한글 기본 일정과 영문 IJF 이름을 날짜로 맞춰 볼 주요 국제 대회 (컨티넨탈 오픈·컵은 같은 날 여러 개가 열린다) */
const MINOR_INTERNATIONAL_KIND = /오픈|컨티넨탈컵|카타/;

/**
 * 손으로 검증한 기본 일정과 자동 수집 일정을 합친다.
 * - 같은 대회(isSameEvent)면 기본 일정을 우선한다 (검증 메모·출처가 더 풍부).
 * - 주요 국제 대회는 기본 일정과 시작일이 같고 기간이 겹치면 같은 대회로 간주해 중복을 막는다 (예: 세계선수권 개인전·혼성단체전).
 * - 경기도·시군 일정은 자동 수집분이 그대로 추가된다.
 */
export function mergeEvents(curated: JudoEvent[], synced: JudoEvent[]): JudoEvent[] {
  const out: JudoEvent[] = curated.map((e) => ({ ...e, scope: e.scope ?? 'national' }));
  const seen = new Set(out.map((e) => `${normEventName(e.name)}|${e.start}`));
  const ids = new Set(out.map((e) => e.id));
  for (const s of synced) {
    const key = `${normEventName(s.name)}|${s.start}`;
    if (seen.has(key) || ids.has(s.id) || out.some((c) => isSameEvent(c, s))) continue;
    if (
      s.category === 'international' &&
      !MINOR_INTERNATIONAL_KIND.test(s.kind) &&
      curated.some((c) => c.category === 'international' && c.start === s.start && overlaps(c, s))
    ) {
      continue;
    }
    out.push({ ...s, scope: s.scope ?? 'national' });
    seen.add(key);
    ids.add(s.id);
  }
  return out.sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name));
}

/** 앱이 쓰는 전체 대회 일정 = 기본 검증 일정 + 자동 수집 일정 */
export const EVENTS: JudoEvent[] = mergeEvents(CURATED_EVENTS, SYNCED_EVENTS);
