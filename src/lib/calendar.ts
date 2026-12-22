import type { JudoEvent } from '../types';
import { isoToUtcMs } from './dday';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
const ymd = (iso: string) => iso.replace(/-/g, '');

/** 대회 하나를 종일 일정 iCalendar(.ics) 문자열로 만든다. */
export function buildIcs(event: JudoEvent): string {
  // 종일 일정의 DTEND 는 끝난 다음 날(exclusive)이다
  const endNext = new Date(isoToUtcMs(event.end) + 86_400_000).toISOString().slice(0, 10);
  const description = [
    event.kind,
    event.participation && `참가: ${event.participation}`,
    event.deadline && `접수: ${event.deadline}`,
    `주최: ${event.organizer}`,
    event.url,
  ]
    .filter(Boolean)
    .join('\n');
  // shortcut: RFC 5545 의 75바이트 줄 접기를 생략했다, 긴 줄을 못 읽는 캘린더 앱이 확인되면 추가
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//JUST JUDO NEWS//KO',
    'BEGIN:VEVENT',
    `UID:${event.id}@just-judo-news`,
    `DTSTAMP:${ymd(event.verifiedAt)}T000000Z`,
    `DTSTART;VALUE=DATE:${ymd(event.start)}`,
    `DTEND;VALUE=DATE:${ymd(endNext)}`,
    `SUMMARY:${esc(event.name)}`,
    `LOCATION:${esc(event.place)}`,
    `DESCRIPTION:${esc(description)}`,
    `URL:${event.url}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/** <a download> 에 바로 쓰는 data: 주소 */
export function icsHref(event: JudoEvent): string {
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(buildIcs(event))}`;
}

/** 한글 파일 이름은 일부 브라우저가 'download'로 바꿔 버려서 영문 id 로 짓는다 */
export function icsFileName(event: JudoEvent): string {
  return `judo-${event.id.replace(/[^\w-]/g, '')}.ics`;
}
