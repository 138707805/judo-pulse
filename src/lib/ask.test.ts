import type { JudoEvent } from '../types';
import {
  MAX_QUESTION_LENGTH,
  buildSystemPrompt,
  fallbackAnswer,
  matchEvents,
  matchRules,
  parseEventFilter,
  validateQuestion,
} from './ask';

const ev = (over: Partial<JudoEvent>): JudoEvent => ({
  id: over.id ?? 'x',
  name: '테스트 대회',
  start: '2026-12-20',
  end: '2026-12-20',
  place: '체육관',
  category: 'domestic',
  scope: 'national',
  kind: '지역대회',
  organizer: '유도회',
  url: 'https://example.com',
  urlLabel: '공지',
  verifiedAt: '2026-12-18',
  ...over,
});

describe('validateQuestion', () => {
  it('빈 질문·너무 긴 질문을 거르고 공백을 정리한다', () => {
    expect(validateQuestion('   ').ok).toBe(false);
    expect(validateQuestion(123).ok).toBe(false);
    expect(validateQuestion('가'.repeat(MAX_QUESTION_LENGTH + 1)).ok).toBe(false);
    expect(validateQuestion('  유효  알려줘 ')).toEqual({ ok: true, question: '유효 알려줘' });
  });
});

describe('parseEventFilter', () => {
  it('이번 달·다음 달·N월, 경기도, 생활체육/국제 조건을 읽는다', () => {
    expect(parseEventFilter('이번 달 경기도 생활체육 대회', '2026-12-19')).toEqual({
      month: '2026-12',
      scope: 'gyeonggi',
      category: 'lifestyle',
    });
    expect(parseEventFilter('다음 달 대회', '2026-12-19').month).toBe('2027-01');
    expect(parseEventFilter('3월 그랜드슬램', '2026-12-19')).toEqual({ month: '2027-03', category: 'international' });
  });
});

describe('matchEvents', () => {
  const events = [
    ev({ id: 'g-past', name: '경기도지사배', start: '2026-12-12', end: '2026-12-13', scope: 'gyeonggi' }),
    ev({ id: 'g-life', name: '수원시장배', start: '2027-01-10', end: '2027-01-10', scope: 'gyeonggi', category: 'lifestyle' }),
    ev({ id: 'busan', name: '부산 회장배', place: '부산외대', start: '2026-12-20', end: '2026-12-20' }),
  ];

  it('월을 말하면 지난 대회도 포함하고, 조건에 없으면 분류 조건을 풀어 다시 찾는다', () => {
    const m = matchEvents('이번 달 경기도 생활체육 대회 뭐 있어?', '2026-12-19', events);
    expect(m.relaxed).toBe(true);
    expect(m.events.map((e) => e.id)).toEqual(['g-past']);
  });

  it('월이 없으면 다가오는 대회만, 지역 낱말(조사 포함)로 좁힌다', () => {
    expect(matchEvents('부산에서 열리는 대회 언제야?', '2026-12-19', events).events.map((e) => e.id)).toEqual(['busan']);
    expect(matchEvents('경기도 대회', '2026-12-19', events).events.map((e) => e.id)).toEqual(['g-life']);
  });
});

describe('matchRules', () => {
  it('반칙/지도 질문은 반칙·지도 규칙을, 최근 질문은 2026 보완을 먼저 준다', () => {
    const rules = matchRules('최근 바뀐 IJF 반칙/지도 기준 알려줘');
    expect(rules.length).toBeGreaterThan(0);
    expect(rules.every((r) => r.category === 'penalty')).toBe(true);
    expect(rules[0].effective).toBe('2026');
  });
});

describe('fallbackAnswer', () => {
  it('규칙 질문에 내장 규칙과 출처로 답한다', () => {
    const a = fallbackAnswer('유효는 어떻게 다시 생겼어?', '2026-12-19');
    expect(a.mode).toBe('fallback');
    expect(a.answer).toContain('유효');
    expect(a.sources.length).toBeGreaterThan(0);
  });

  it('근거가 없으면 모른다고 답하고 출처를 붙이지 않는다', () => {
    const a = fallbackAnswer('오늘 점심 뭐 먹지', '2026-12-19');
    expect(a.answer).toContain('찾지 못했어요');
    expect(a.sources).toEqual([]);
  });
});

describe('buildSystemPrompt', () => {
  it('오늘 날짜·대회·규칙 자료와 모르면 모른다고 하라는 지시를 담는다', () => {
    const p = buildSystemPrompt('2026-12-19');
    expect(p).toContain('2026-12-19');
    expect(p).toContain('[대회 일정]');
    expect(p).toContain('[IJF 규칙]');
    expect(p).toContain('유효(Yuko)');
    expect(p).toContain('확인되지 않아요');
  });
});
