import { describe, expect, it } from 'vitest';
import type { JudoEvent } from '../types';
import { buildIcs, icsFileName, icsHref } from './calendar';

const event: JudoEvent = {
  id: 'sd-123',
  name: '제1회 시장배: 유도대회, 생활체육부',
  start: '2027-01-30',
  end: '2027-01-31',
  place: '수원체육관; 경기 수원시',
  category: 'lifestyle',
  kind: '시·군 대회',
  organizer: '수원시유도회',
  deadline: '참가신청 2027.01.05 ~ 2027.01.15',
  url: 'https://example.com/a?b=1',
  urlLabel: '공지',
  verifiedAt: '2026-12-22',
};

describe('calendar (.ics)', () => {
  it('종일 일정으로 만들고 종료일은 다음 날(달 넘김 포함)로 적는다', () => {
    const lines = buildIcs(event).split('\r\n');
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines).toContain('DTSTART;VALUE=DATE:20270130');
    expect(lines).toContain('DTEND;VALUE=DATE:20270201');
    expect(lines).toContain('UID:sd-123@just-judo-news');
    expect(lines).toContain('DTSTAMP:20261222T000000Z');
    expect(lines.at(-2)).toBe('END:VCALENDAR');
  });

  it('쉼표·세미콜론·줄바꿈을 이스케이프하고 접수 기간·주최·링크를 설명에 넣는다', () => {
    const ics = buildIcs(event);
    expect(ics).toContain('SUMMARY:제1회 시장배: 유도대회\\, 생활체육부');
    expect(ics).toContain('LOCATION:수원체육관\\; 경기 수원시');
    expect(ics).toContain(
      'DESCRIPTION:시·군 대회\\n접수: 참가신청 2027.01.05 ~ 2027.01.15\\n주최: 수원시유도회\\nhttps://example.com/a?b=1',
    );
  });

  it('접수 마감일이 오늘 이후면 [접수 마감] 일정을 함께 넣고, 지났으면 넣지 않는다', () => {
    const open = buildIcs(event, '2027-01-15');
    expect(open.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(open).toContain('UID:sd-123-deadline@just-judo-news');
    expect(open).toContain('DTSTART;VALUE=DATE:20270115\r\nDTEND;VALUE=DATE:20270116');
    expect(open).toContain('SUMMARY:[접수 마감] 제1회 시장배: 유도대회\\, 생활체육부');
    expect(buildIcs(event, '2027-01-16').match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(buildIcs(event).match(/BEGIN:VEVENT/g)).toHaveLength(1);
  });

  it('다운로드 주소와 파일 이름을 만든다', () => {
    expect(decodeURIComponent(icsHref(event))).toBe(`data:text/calendar;charset=utf-8,${buildIcs(event)}`);
    expect(icsFileName(event)).toBe('judo-sd-123.ics');
  });
});
