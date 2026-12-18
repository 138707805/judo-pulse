export type EventState = 'upcoming' | 'today' | 'ongoing' | 'past' | 'tentative';

export interface DdayInfo {
  state: EventState;
  days: number | null;
  label: string;
}

const KST = 'Asia/Seoul';
const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'] as const;

/** 서버 시간대와 무관하게 한국 시간(KST) 기준 '오늘'을 YYYY-MM-DD로 돌려준다. */
export function toKstDateString(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: KST,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

/** YYYY-MM-DD 를 달력 날짜(UTC 자정) 밀리초로 바꾼다. */
export function isoToUtcMs(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/** fromIso 에서 toIso 까지의 달력 날짜 차이 */
export function diffDays(fromIso: string, toIso: string): number {
  return Math.round((isoToUtcMs(toIso) - isoToUtcMs(fromIso)) / 86_400_000);
}

export function getDday(start: string, end: string, todayIso: string, tentative = false): DdayInfo {
  if (tentative) return { state: 'tentative', days: null, label: '일정 미정' };
  if (todayIso < start) {
    const days = diffDays(todayIso, start);
    return { state: 'upcoming', days, label: `D-${days}` };
  }
  if (todayIso <= end) {
    const isFirstDay = todayIso === start;
    return {
      state: isFirstDay ? 'today' : 'ongoing',
      days: 0,
      label: isFirstDay ? 'D-DAY' : '진행 중',
    };
  }
  return { state: 'past', days: diffDays(todayIso, end), label: '종료' };
}

export function weekdayKo(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return WEEKDAYS_KO[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

/** 2026.12.19 (토) 형태 */
export function formatDateKo(iso: string, withYear = true): string {
  const [y, m, d] = iso.split('-').map(Number);
  const tail = `${m}. ${d}. (${weekdayKo(iso)})`;
  return withYear ? `${y}. ${tail}` : tail;
}

/** 단일 날짜 또는 기간을 사람이 읽는 형태로 */
export function formatEventDate(start: string, end: string, dateLabel?: string): string {
  if (dateLabel) return dateLabel;
  if (start === end) return formatDateKo(start, true);
  const [sy] = start.split('-').map(Number);
  const [ey] = end.split('-').map(Number);
  return `${formatDateKo(start, true)} ~ ${formatDateKo(end, sy !== ey)}`;
}

export interface DateBox {
  top: string;
  main: string;
  sub: string;
}

/** 일정 카드 왼쪽의 작은 날짜 상자 */
export function getDateBox(start: string, end: string, tentative = false): DateBox {
  const [sy, sm, sd] = start.split('-').map(Number);
  const [, em, ed] = end.split('-').map(Number);
  if (tentative) {
    return { top: `${sm}월`, main: '예정', sub: '일정 미정' };
  }
  if (start === end) {
    return { top: `${sm}월`, main: String(sd), sub: weekdayKo(start) };
  }
  const sameMonth = sy === Number(end.split('-')[0]) && sm === em;
  return {
    top: `${sm}월`,
    main: sameMonth ? `${sd}–${ed}` : `${sd}–${em}.${ed}`,
    sub: `${weekdayKo(start)}–${weekdayKo(end)}`,
  };
}

export interface MonthGroup {
  key: string;
  label: string;
  items: { start: string; end: string }[];
}

export function monthLabel(iso: string): string {
  const [y, m] = iso.split('-').map(Number);
  return `${y}년 ${m}월`;
}
