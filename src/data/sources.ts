import type { SourceLink } from '../types';
import {
  IJF_CALENDAR_2026,
  IJF_CALENDAR_2027,
  KJA_MATCH_LIST,
  KJA_NOTICE_LIST,
  VERIFIED_AT,
} from './events';

export interface SourceGroup {
  id: string;
  organization: string;
  /** 어떤 내용을 이 기관 자료로 확인했는지 */
  role: string;
  links: SourceLink[];
}

/** 설정 패널에 표시하는 공식 출처 목록 — 자료 확인일 기준 */
export const OFFICIAL_SOURCES: SourceGroup[] = [
  {
    id: 'kja',
    organization: '대한유도회',
    role: '국내 대회 공지·대회 일정',
    links: [
      { label: '공지사항', url: KJA_NOTICE_LIST },
      { label: '대회 일정', url: KJA_MATCH_LIST },
    ],
  },
  {
    id: 'ijf',
    organization: 'IJF (국제유도연맹)',
    role: '국제 대회 캘린더·경기규칙 원문',
    links: [
      { label: '공식 홈페이지', url: 'https://ijf.org/' },
      {
        label: 'Judo Presents the New Rules (2024-12-13)',
        url: 'https://ijf.org/news/judo-presents-the-new-rules',
      },
      {
        label: 'New Rules: What to Remember (2024-12-17)',
        url: 'https://ijf.org/news/new-rules-what-to-remember',
      },
      {
        label: 'Rules Confirmed Ahead of a New Season (2026-01-06)',
        url: 'https://ijf.org/news/rules-confirmed-ahead-of-a-new-season',
      },
      {
        label: 'Refereeing Rules v21.01.2026 (PDF)',
        url: 'https://78884ca60822a34fb0e6-082b8fd5551e97bc65e327988b444396.ssl.cf3.rackcdn.com/up/2026/07/IJF_SOR_Refereeing_Rules_Versi-1784287698.pdf',
      },
      { label: 'IJF Calendar 2026 (PDF)', url: IJF_CALENDAR_2026 },
      { label: 'IJF Calendar 2027 (PDF)', url: IJF_CALENDAR_2027 },
    ],
  },
  {
    id: 'british-judo',
    organization: 'British Judo',
    role: '2025·2026 시즌 경기규칙 적용 안내',
    links: [
      {
        label: '2025 Contest Rules (2025-01-24)',
        url: 'https://www.britishjudo.org.uk/2025-contest-rules-to-be-implemented-from-22nd-february/',
      },
      {
        label: '2026 Contest Rules (2026-02-11)',
        url: 'https://www.britishjudo.org.uk/2026-contest-rules-to-be-implemented-from-21-february/',
      },
    ],
  },
  {
    id: 'judo-australia',
    organization: 'Judo Australia',
    role: '2026 IJF 규칙 변경 설명 자료',
    links: [
      {
        label: 'IJF Rules Changes Explanation (2026-02, PDF)',
        url: 'https://www.ausjudo.com.au/wp-content/uploads/2026/02/2026-JA-Refereeing-IJF-Rules-Changes-Explanation-Feb-26-V1.0.pdf',
      },
    ],
  },
];

export const DATA_VERIFIED_AT = VERIFIED_AT;
