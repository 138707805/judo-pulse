export type EventCategory = 'domestic' | 'international' | 'lifestyle';

/** 대회 권역 구분: 전국·국제 / 경기도·시군 */
export type EventScope = 'national' | 'gyeonggi';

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
  /** 권역 구분 (기본값 national — 경기도 시·군 대회는 gyeonggi) */
  scope?: EventScope;
  /** 대회 성격 (그랜드슬램, 생활체육 전국대회 등) */
  kind: string;
  /** 참가 구분 (생활체육부, 학생 선발전 등 확인된 내용) */
  participation?: string;
  organizer: string;
  /** 참가 접수 안내 (확인된 경우) */
  deadline?: string;
  note?: string;
  url: string;
  urlLabel: string;
  extraLinks?: SourceLink[];
  /** 자료 확인일 (YYYY-MM-DD) */
  verifiedAt: string;
  /** 자동 수집 출처 (synced-events.json 항목) */
  sourceId?: string;
  sourceName?: string;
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

export type TabId = 'schedule' | 'rules' | 'ask' | 'gift';

/** 자동 수집 파이프라인 상태 (sync-meta.json) */
export type SyncSourceStatus = 'ok' | 'degraded' | 'error';

export interface SyncSourceState {
  id: string;
  name: string;
  url: string;
  status: SyncSourceStatus;
  count: number;
  fetchedAt: string;
  note: string;
}

export interface SyncLinkCheckSummary {
  checkedAt: string;
  total: number;
  ok: number;
  failed: { url: string; status: number; error?: string }[];
}

export interface SyncMeta {
  lastSyncedAt: string;
  lastSyncedDateKst: string;
  sources: SyncSourceState[];
  ruleWatch?: { checkedAt: string; status: SyncSourceStatus; items: { title: string; url: string; publishedAt: string }[] };
  linkChecks?: SyncLinkCheckSummary;
  totals?: {
    events: number;
    gyeonggi: number;
    national: number;
    international: number;
    upcoming: number;
    past: number;
  };
}
