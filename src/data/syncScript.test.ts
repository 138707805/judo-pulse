// @vitest-environment node
import {
  buildSportsDiaryEvent,
  coreName,
  isExtraIjfEvent,
  isSameEvent,
  mergeSyncedEvents,
  parseKoreanRange,
  parseNewsRss,
  parseSportsDiaryDetail,
  pickNews,
  // @ts-expect-error 타입 선언이 없는 Node 수집 스크립트(.mjs)를 그대로 불러온다
} from '../../scripts/sync-judo-data.mjs';
// @ts-expect-error 타입 선언이 없는 Node 스크립트(.mjs)
import { unhealthySources } from '../../scripts/check-sync-health.mjs';
import type { JudoEvent } from '../types';
import { NEWS } from './news';
import { EVENTS, isSameEvent as isSameAppEvent, mergeEvents } from './events';
import { SYNC_META } from './sync';

const ev = (over: Partial<JudoEvent>): JudoEvent => ({
  id: over.id ?? 'x',
  name: '테스트 대회',
  start: '2026-12-12',
  end: '2026-12-12',
  place: '체육관',
  category: 'domestic',
  scope: 'national',
  kind: '전국대회',
  organizer: '유도회',
  url: `https://example.com/${over.id ?? 'x'}`,
  urlLabel: '공지',
  verifiedAt: '2026-12-21',
  ...over,
});

const DETAIL_HTML = `
<div class="sche-title"><h2>2026 제주컵 전국유도대회</h2></div>
<dl class="schedule-item"><dt class="place"><span class="icon"></span>장소</dt><dd>한라체육관</dd></dl>
<dl class="schedule-item"><dt class="term"><span class="icon"></span>기간</dt>
<dd> 2026년 11월 30일 (월)
~
12월
04일 (금) (5일간)</dd></dl>
<dl class="schedule-item request"><dt class="request"><span class="icon"></span>참가신청</dt>
<dd> 2026년 11월 02일 (월)
~
11일 (수) (10일간)</dd></dl>`;

describe('스포츠다이어리 수집', () => {
  it('한글 기간 표기를 ISO 범위로 바꾼다 (월·연도 생략, 해 넘김 포함)', () => {
    expect(parseKoreanRange('2027년 01월 16일 (토) ~ 17일 (일) (2일간)')).toEqual({ start: '2027-01-16', end: '2027-01-17' });
    expect(parseKoreanRange('2026년 11월 30일 (월) ~ 12월 04일 (금)')).toEqual({ start: '2026-11-30', end: '2026-12-04' });
    expect(parseKoreanRange('2026년 12월 30일 ~ 01월 02일')).toEqual({ start: '2026-12-30', end: '2027-01-02' });
    expect(parseKoreanRange('2026년 8월 8일 (토)')).toEqual({ start: '2026-08-08', end: '2026-08-08' });
    expect(parseKoreanRange('미정')).toBeNull();
  });

  it('대회 상세 팝업에서 이름·장소·기간·참가신청 기간을 읽는다', () => {
    expect(parseSportsDiaryDetail(DETAIL_HTML)).toEqual({
      name: '2026 제주컵 전국유도대회',
      place: '한라체육관',
      term: { start: '2026-11-30', end: '2026-12-04' },
      request: { start: '2026-11-02', end: '2026-11-11' },
    });
  });

  it('달력 항목을 앱 이벤트로 만든다 — 상세 기간 우선, 주최·생활체육·경기도 구분, 접수 마감 표시', () => {
    const jeju = buildSportsDiaryEvent(
      { id: '529', title: '2026 제주컵 전국유도대회', start: '2026-11-30', end: '2026-12-05', EnterType: 'E', color: '#3987ad' },
      parseSportsDiaryDetail(DETAIL_HTML),
      '2026-12-21',
    );
    expect(jeju).toMatchObject({
      id: 'sd-529',
      start: '2026-11-30',
      end: '2026-12-04',
      place: '한라체육관',
      category: 'domestic',
      scope: 'national',
      kind: '전국대회',
      organizer: '대한유도회',
      deadline: '참가신청 2026.11.02 ~ 2026.11.11 (마감)',
      sourceId: 'sportsdiary',
    });
    expect(jeju.url).toMatch(/^https:\/\/judo\.sportsdiary\.co\.kr\/.+SearchDate=2026-11-30$/);

    // 상세가 없으면 달력 날짜를 쓰되, 달력의 종료일은 다음 날이라 하루 당긴다
    const suwon = buildSportsDiaryEvent(
      { id: '551', title: '제6회 수원시 체육회장배 유도대회', start: '2026-06-20', end: '2026-06-21', EnterType: 'A', color: '#495c6b' },
      null,
      '2026-12-21',
    );
    expect(suwon).toMatchObject({
      start: '2026-06-20',
      end: '2026-06-20',
      place: '장소 미정',
      category: 'lifestyle',
      scope: 'gyeonggi',
      kind: '경기도 시·군 · 생활체육',
    });
    expect(suwon.deadline).toBeUndefined();

    // 이름에 경기도 지명이 있어도 전국대회는 전국 일정, 체전 선발전은 시·도 대회
    const yp = buildSportsDiaryEvent(
      { id: '520', title: '제5회 양평몽양컵 전국유도대회', start: '2026-06-15', end: '2026-06-19', EnterType: 'E', color: '#3987ad' },
      null,
      '2026-12-21',
    );
    expect(yp.scope).toBe('national');
    const sel = buildSportsDiaryEvent(
      { id: '9', title: '제56회 전국소년체육대회 1차 선발전', start: '2026-11-14', end: '2026-11-15', EnterType: 'E', color: '#495c6b' },
      null,
      '2026-12-21',
    );
    expect(sel).toMatchObject({ kind: '시·도 대회', organizer: '시·도 유도회·지역 단체' });
    expect(buildSportsDiaryEvent({ id: '1', title: '', start: 'x' }, null, '2026-12-21')).toBeNull();
  });
});

describe('출처 간 중복 병합', () => {
  it('표기가 달라도 같은 대회로 본다 (띄어쓰기·회차·연도·괄호 부연·이름 앞부분)', () => {
    expect(coreName('제50회 추계경기도회장배유도대회(제56회 전국소년체육대회 1차 평가전 겸)')).toBe(
      coreName('제50회 추계 경기도회장배 유도대회'),
    );
    const same: [Partial<JudoEvent>, Partial<JudoEvent>][] = [
      [{ name: '2026 경기도지사배유도대회', end: '2026-12-13' }, { name: '2026 경기도지사배 유도대회', end: '2026-12-14' }],
      [{ name: '2026년 제2회 성남시장배 유도대회' }, { name: '제2회 성남시장배 유도대회' }],
      [{ name: '파리 그랜드슬램 2027 (Paris Grand Slam 2027)' }, { name: 'Paris Grand Slam 2027' }],
      [
        { name: '제1회 화성특례시협회장기 유도대회', place: '경기도 유도회관' },
        { name: '제1회 화성특례시회장배 유도대회', place: '경기도유도회관' },
      ],
    ];
    for (const [a, b] of same) {
      expect(isSameEvent(ev(a), ev(b))).toBe(true);
      expect(isSameAppEvent(ev(a), ev(b))).toBe(true);
    }
    const different: [Partial<JudoEvent>, Partial<JudoEvent>][] = [
      // 같은 날·같은 장소의 다른 대회
      [{ name: '2026 충청북도 교육감기 유도대회', place: '청주유도회관' }, { name: '제67회 추계 도내 개인유도선수권대회', place: '청주유도회관' }],
      [{ name: '제4회 김포시장배 유도대회', place: '김포시민회관' }, { name: '2027 경기도민체전 김포시 대표선발전', place: '김포시민회관' }],
      // 이름이 같아도 기간이 겹치지 않으면 다른 해 대회
      [{ name: '2026 동트는 동해 생활체육전국유도대회', start: '2026-11-21', end: '2026-11-22' }, { name: '2027 동트는 동해 생활체육전국유도대회', start: '2027-01-16', end: '2027-01-17' }],
      [{ name: 'Sofia European Open 2027' }, { name: 'Tunis African Open 2027' }],
    ];
    for (const [a, b] of different) {
      expect(isSameEvent(ev(a), ev(b))).toBe(false);
      expect(isSameAppEvent(ev(a), ev(b))).toBe(false);
    }
  });

  it('먼저 온 출처를 기준으로 빈 항목을 채우고, 다른 출처는 링크로 남긴다', () => {
    const merged = mergeSyncedEvents(
      [ev({ id: 'a', name: '2026년 제2회 성남시장배 유도대회', place: '장소 미정', url: 'https://yusulga.com/a', urlLabel: '유술가들 대회 정보' })],
      [
        ev({ id: 'b', name: '제2회 성남시장배 유도대회', place: '성남실내체육관', deadline: '참가신청 2026.09.01 ~ 2026.09.21 (마감)', url: 'https://sd/b', urlLabel: '스포츠다이어리 대회 일정' }),
        ev({ id: 'c', name: '다른 대회', url: 'https://sd/c' }),
      ],
    );
    expect(merged).toHaveLength(2);
    const seongnam = merged.find((e: JudoEvent) => e.id === 'a');
    expect(seongnam).toMatchObject({
      place: '성남실내체육관',
      deadline: '참가신청 2026.09.01 ~ 2026.09.21 (마감)',
      extraLinks: [{ label: '스포츠다이어리 대회 일정', url: 'https://sd/b' }],
    });
  });

  it('앱 병합: 기본 일정과 같은 대회는 빼고, 같은 날 열리는 컨티넨탈 오픈은 모두 남긴다', () => {
    const curated = [
      ev({ id: 'final', name: '2026 파이널컵 전국유도챔피언십', start: '2026-12-20', end: '2026-12-20', place: '국제대학교 대체육관' }),
      ev({ id: 'asia', name: '아시아선수권 2027 (개인전·혼성단체전)', category: 'international', start: '2027-04-19', end: '2027-04-22' }),
    ];
    const synced = [
      ev({ id: 'sd-588', name: '2026파이널컵전지점유도챔피언십', start: '2026-12-20', end: '2026-12-20', place: '국제대학교 대체육관' }),
      ev({ id: 'ijf-asia', name: 'Asian Senior Championships 2027 Individuals', category: 'international', kind: '대륙선수권', start: '2027-04-19', end: '2027-04-21' }),
      ev({ id: 'ijf-sofia', name: 'Sofia European Open 2027', category: 'international', kind: '컨티넨탈 오픈', start: '2027-04-19', end: '2027-04-20' }),
      ev({ id: 'ijf-tunis', name: 'Tunis African Open 2027', category: 'international', kind: '컨티넨탈 오픈', start: '2027-04-19', end: '2027-04-20' }),
    ];
    expect(mergeEvents(curated, synced).map((e) => e.id).sort()).toEqual(['asia', 'final', 'ijf-sofia', 'ijf-tunis']);
  });
});

describe('IJF 대회 선별', () => {
  it('컨티넨탈 오픈과 아시아 대회는 싣고, 훈련캠프·단체전·다른 대륙 컵은 뺀다', () => {
    expect(isExtraIjfEvent({ name: 'Sofia European Open 2027', rankGroup: 'cont_open', continentName: 'Europe' })).toBe(true);
    expect(isExtraIjfEvent({ name: 'Hong Kong Junior Asian Cup 2027', rankGroup: 'cont_cup', continentName: 'Asia' })).toBe(true);
    expect(isExtraIjfEvent({ name: 'Rome Cadet European Cup 2027', rankGroup: 'cont_cup', continentName: 'Europe' })).toBe(false);
    expect(isExtraIjfEvent({ name: 'Mittersill EJU OTC Training Camp 2027', rankGroup: 'oth', continentName: 'Europe' })).toBe(false);
    expect(isExtraIjfEvent({ name: 'Amman World Championships Juniors Mixed Teams 2027', rankGroup: 'wc', continentName: 'Asia', isTeams: true })).toBe(false);
  });
});

describe('대회 소식 (구글 뉴스 RSS)', () => {
  const item = (title: string, source: string, date: string, link = `https://news.google.com/rss/articles/${encodeURIComponent(title)}`) =>
    `<item><title>${title} - ${source}</title><link>${link}</link><pubDate>${date}</pubDate><source url="https://x">${source}</source></item>`;
  const xml = `<rss><channel>
    ${item('고창군청 여자유도부, 제주컵 전국유도대회 단체전 우승', '이로운넷', 'Tue, 08 Dec 2026 07:00:00 GMT')}
    ${item('제4회 김포시장배 유도대회 개최&amp;성료', '김포신문', 'Mon, 30 Nov 2026 01:00:00 GMT')}
    ${item('군, 신형 유도미사일 시험 대회 참가', '국방뉴스', 'Mon, 30 Nov 2026 01:00:00 GMT')}
    ${item('유도 영웅 체육회장 당선', '데일리뉴스', 'Fri, 18 Dec 2026 01:00:00 GMT')}
    ${item('유도대회 링크 없음', '어딘가', 'Fri, 18 Dec 2026 01:00:00 GMT', 'javascript:alert(1)')}
  </channel></rss>`;

  it('유도 대회 기사만 제목·매체·링크·날짜로 뽑는다', () => {
    const items = parseNewsRss(xml);
    expect(items.map((i: { title: string }) => i.title)).toEqual([
      '고창군청 여자유도부, 제주컵 전국유도대회 단체전 우승',
      '제4회 김포시장배 유도대회 개최&성료',
    ]);
    expect(items[0]).toMatchObject({ source: '이로운넷', publishedAt: '2026-12-08T07:00:00.000Z' });
    expect(items[0].url).toMatch(/^https:\/\/news\.google\.com\//);
  });

  it('최신순으로 정렬하고 같은 기사·오래된 기사를 걸러 개수를 제한한다', () => {
    const now = Date.parse('2026-12-21T00:00:00Z');
    const mk = (title: string, publishedAt: string) => ({ title, source: 's', url: `https://n/${title}${publishedAt}`, publishedAt });
    const picked = pickNews(
      [
        mk('음성 무극중 김태희, 제주컵 전국 유도대회 금메달', '2026-12-09T00:00:00.000Z'),
        mk('음성 무극중 김태희, 제주컵 전국 유도대회 금메달 획득', '2026-12-09T03:00:00.000Z'),
        mk('제4회부안노을배유도대회 성료', '2026-12-19T00:00:00.000Z'),
        mk('호서기 충남 유도대회 50회 맞아', '2026-10-16T00:00:00.000Z'),
      ],
      now,
      5,
    );
    expect(picked.map((i: { title: string }) => i.title)).toEqual([
      '제4회부안노을배유도대회 성료',
      '음성 무극중 김태희, 제주컵 전국 유도대회 금메달 획득',
    ]);
    expect(pickNews(Array.from({ length: 9 }, (_, i) => mk(`유도대회 소식 ${i}번째 다른 제목 ${i}${i}${i}${i}`, '2026-12-20T00:00:00.000Z')), now, 3)).toHaveLength(3);
  });
});

describe('자동 수집 결과 (커밋된 데이터)', () => {
  it('스포츠다이어리·구글 뉴스 출처가 수집 상태에 기록되고 스포츠다이어리 일정이 앱 일정에 들어 있다', () => {
    const ids = SYNC_META.sources.map((s) => s.id);
    expect(ids).toContain('sportsdiary');
    expect(ids).toContain('google-news');
    const sd = EVENTS.filter((e) => e.sourceId === 'sportsdiary');
    expect(sd.length).toBeGreaterThanOrEqual(5);
    for (const e of sd) expect(e.url).toMatch(/^https:\/\/judo\.sportsdiary\.co\.kr\//);
    // 같은 대회가 두 번 실리지 않는다
    for (let i = 0; i < EVENTS.length; i += 1) {
      for (let j = i + 1; j < EVENTS.length; j += 1) {
        expect(isSameAppEvent(EVENTS[i], EVENTS[j]), `${EVENTS[i].name} = ${EVENTS[j].name}`).toBe(false);
      }
    }
  });

  it('대회 소식은 제목·링크·날짜를 갖춘 기사 목록이다', () => {
    expect(NEWS.length).toBeGreaterThan(0);
    for (const n of NEWS) {
      expect(n.title).toMatch(/유도/);
      expect(n.url).toMatch(/^https?:\/\//);
      expect(Number.isNaN(Date.parse(n.publishedAt))).toBe(false);
    }
  });
});

describe('수집 건강 검사 (check-sync-health)', () => {
  const src = (id: string, status: string, count: number) => ({ id, status, count, note: '' });

  it('이틀 연속 실패한 소스와 직전에는 있던 데이터가 0건이 된 소스만 짚는다', () => {
    const prev = {
      sources: [src('a', 'ok', 5), src('b', 'ok', 3), src('c', 'ok', 0), src('d', 'ok', 2), src('e', 'degraded', 2)],
    };
    const cur = {
      sources: [src('a', 'ok', 4), src('b', 'ok', 0), src('c', 'ok', 0), src('d', 'degraded', 2), src('e', 'error', 0)],
    };
    const bad: string[] = unhealthySources(prev, cur);
    expect(bad).toHaveLength(2);
    expect(bad[0]).toContain('b: ok · 0건 (직전 ok · 3건)');
    // d 는 오늘 하루만 실패 — 알리지 않는다
    expect(bad[1]).toContain('e: error · 0건 (직전 degraded · 2건)');
  });

  it('직전 상태 파일이 없으면(첫 실행) 수집 결과와 상관없이 아무것도 짚지 않는다', () => {
    expect(unhealthySources(null, { sources: [src('a', 'error', 0)] })).toEqual([]);
    expect(unhealthySources(null, SYNC_META)).toEqual([]);
  });
});
