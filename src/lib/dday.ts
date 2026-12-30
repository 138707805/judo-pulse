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

/**
 * 접수 안내 문구('참가신청 2026.10.06 ~ 2026.10.15', '접수 2026.12.8~12.23 13:00')에서 마감일을 뽑는다.
 * 날짜를 읽을 수 없으면 null.
 */
export function deadlineDate(text: string): string | null {
  const full = [...text.matchAll(/(\d{4})\.(\d{1,2})\.(\d{1,2})/g)];
  const last = full.at(-1);
  if (!last) return null;
  let [y, m, d] = last.slice(1).map(Number);
  // '~12.23' 처럼 연도를 생략한 끝 날짜 (12월→1월로 넘어가면 다음 해)
  const short = text.match(/~\s*(\d{1,2})\.(\d{1,2})/);
  if (short) {
    if (Number(short[1]) < m) y += 1;
    [m, d] = [Number(short[1]), Number(short[2])];
  }
  const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return new Date(isoToUtcMs(iso)).toISOString().slice(0, 10) === iso ? iso : null;
}

/** 데이터에 적힌 '(접수 중)' 은 수집한 날의 상태라, 마감일이 지났으면 '(마감)' 으로 바꿔 보여준다 */
export function deadlineText(text: string, todayIso: string): string {
  const due = deadlineDate(text);
  if (!due || !todayIso || todayIso <= due) return text;
  return `${text.replace(/\s*\((?:접수 중|마감)\)\s*$/, '')} (마감)`;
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
