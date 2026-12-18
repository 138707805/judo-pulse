export type EventCategory = 'domestic' | 'international' | 'lifestyle';

export interface SourceLink {
  label: string;
  url: string;
}

export interface JudoEvent {
  id: string;
  /** 대회 정식 명칭 */
  name: string;
  /** ISO 날짜 YYYY-MM-DD (KST 기준 달력 날짜) */
  start: string;
  end: string;
  /** 날짜가 확정되지 않은(월 단위 예정) 대회의 표시용 문구 */
  dateLabel?: string;
  tentative?: boolean;
  place: string;
  region?: string;
  category: EventCategory;
  /** 대회 성격 (그랜드슬램, 생활체육 전국대회 등) */
  kind: string;
  organizer: string;
  /** 참가 접수 안내 (확인된 경우) */
  deadline?: string;
  note?: string;
  url: string;
  urlLabel: string;
  extraLinks?: SourceLink[];
  /** 자료 확인일 (YYYY-MM-DD) */
  verifiedAt: string;
}

export type RuleCategory = 'score' | 'grip' | 'penalty' | 'golden';

export interface RuleChange {
  id: string;
  category: RuleCategory;
  /** 시행 시점 구분 */
  effective: '2025' | '2026';
  effectiveLabel: string;
  title: string;
  before: string;
  after: string;
  /** 도장 지도 포인트 */
  tip: string;
  sources: SourceLink[];
}

export type TabId = 'schedule' | 'rules' | 'gift';
