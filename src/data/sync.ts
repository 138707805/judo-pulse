import metaRaw from './sync-meta.json';
import type { SyncMeta, SyncSourceState, SyncSourceStatus } from '../types';

/** scripts/sync-judo-data.mjs 가 매 실행마다 갱신하는 수집 상태 메타데이터 */
export const SYNC_META = metaRaw as SyncMeta;

const KST = 'Asia/Seoul';

/** ISO 시각을 KST 'YYYY-MM-DD HH:mm (KST)' 로 */
export function formatSyncTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: KST,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const pick = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')} (KST)`;
}

export const LAST_SYNC_DATE: string = SYNC_META.lastSyncedDateKst ?? '';
export const LAST_SYNC_LABEL: string = formatSyncTime(SYNC_META.lastSyncedAt ?? '');

export const SOURCE_STATUS_LABEL: Record<SyncSourceStatus, string> = {
  ok: '정상',
  degraded: '일부 실패 · 이전 데이터 유지',
  error: '수집 실패',
};

export function sourceStatusLabel(status: SyncSourceStatus): string {
  return SOURCE_STATUS_LABEL[status] ?? status;
}

export function countOkSources(sources: SyncSourceState[]): { ok: number; total: number } {
  return { ok: sources.filter((s) => s.status === 'ok').length, total: sources.length };
}
