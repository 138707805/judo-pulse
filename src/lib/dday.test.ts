import { describe, expect, it } from 'vitest';
import {
  diffDays,
  formatDateKo,
  formatEventDate,
  getDateBox,
  getDday,
  toKstDateString,
  weekdayKo,
} from './dday';

describe('toKstDateString', () => {
  it('한국 시간 기준 날짜를 돌려준다', () => {
    expect(toKstDateString(new Date('2026-12-18T09:00:00Z'))).toBe('2026-12-18');
    // UTC 15:30 = KST 다음 날 00:30
    expect(toKstDateString(new Date('2026-12-18T15:30:00Z'))).toBe('2026-12-19');
  });
});

describe('diffDays', () => {
  it('달력 날짜 차이를 계산한다', () => {
    expect(diffDays('2026-12-18', '2026-12-19')).toBe(1);
    expect(diffDays('2026-12-18', '2027-02-05')).toBe(49);
    expect(diffDays('2026-12-18', '2026-12-18')).toBe(0);
  });
});

describe('getDday', () => {
  const today = '2026-12-18';

  it('다가오는 대회는 D-일수를 표시한다', () => {
    expect(getDday('2026-12-19', '2026-12-19', today)).toEqual({
      state: 'upcoming',
      days: 1,
      label: 'D-1',
    });
    expect(getDday('2027-02-05', '2027-02-07', today)).toEqual({
      state: 'upcoming',
      days: 49,
      label: 'D-49',
    });
  });

  it('당일 시작은 D-DAY', () => {
    expect(getDday('2026-12-18', '2026-12-20', today)).toEqual({
      state: 'today',
      days: 0,
      label: 'D-DAY',
    });
  });

  it('여러 날 일정 중간은 진행 중', () => {
    expect(getDday('2026-12-17', '2026-12-20', today)).toEqual({
      state: 'ongoing',
      days: 0,
      label: '진행 중',
    });
  });

  it('지난 대회는 종료', () => {
    expect(getDday('2026-12-10', '2026-12-11', today).state).toBe('past');
    expect(getDday('2026-12-10', '2026-12-11', today).label).toBe('종료');
  });

  it('일정 미정 대회는 tentative', () => {
    expect(getDday('2027-03-01', '2027-03-31', today, true)).toEqual({
      state: 'tentative',
      days: null,
      label: '일정 미정',
    });
  });
});

describe('날짜 표기', () => {
  it('요일을 한국어로 돌려준다', () => {
    expect(weekdayKo('2026-12-18')).toBe('금');
    expect(weekdayKo('2026-12-19')).toBe('토');
    expect(weekdayKo('2027-01-17')).toBe('일');
  });

  it('단일 날짜와 기간을 표기한다', () => {
    expect(formatDateKo('2026-12-19')).toBe('2026. 12. 19. (토)');
    expect(formatEventDate('2026-12-19', '2026-12-19')).toBe('2026. 12. 19. (토)');
    expect(formatEventDate('2027-01-16', '2027-01-17')).toBe('2027. 1. 16. (토) ~ 1. 17. (일)');
    expect(formatEventDate('2027-04-30', '2027-05-02')).toBe('2027. 4. 30. (금) ~ 5. 2. (일)');
    expect(formatEventDate('2027-03-01', '2027-03-31', '2027년 3월 예정 (세부 일정 미정)')).toBe(
      '2027년 3월 예정 (세부 일정 미정)',
    );
  });

  it('날짜 상자를 만든다', () => {
    expect(getDateBox('2026-12-19', '2026-12-19')).toEqual({ top: '12월', main: '19', sub: '토' });
    expect(getDateBox('2027-01-16', '2027-01-17')).toEqual({ top: '1월', main: '16–17', sub: '토–일' });
    expect(getDateBox('2027-04-30', '2027-05-02')).toEqual({ top: '4월', main: '30–5.2', sub: '금–일' });
    expect(getDateBox('2027-03-01', '2027-03-31', true)).toEqual({
      top: '3월',
      main: '예정',
      sub: '일정 미정',
    });
  });
});
