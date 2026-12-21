import type { JudoEvent } from '../types';
import { JUDO_GUIDE, matchGuide } from '../data/judo-guide';
import {
  MAX_QUESTION_LENGTH,
  SUGGESTED_QUESTIONS,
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

  it('유도와 무관한 질문은 정중히 유도 질문을 안내하고 출처를 붙이지 않는다', () => {
    for (const q of ['오늘 점심 뭐 먹지', '파이썬 코딩 알려줘']) {
      const a = fallbackAnswer(q, '2026-12-19');
      expect(a.answer).toContain('유도 도우미');
      expect(a.answer).toContain('유도에 관한 건 뭐든');
      expect(a.sources).toEqual([]);
    }
  });

  it('일반 유도 질문(기술·승단·체급·체중·도복·용어·입문)에 내장 유도 지식으로 답한다', () => {
    const cases: [string, string][] = [
      ['업어치기 잘하는 법 알려줘', '세오이나게'],
      ['유도 띠(급·단)는 어떻게 올라가?', '승단'],
      ['유도 체급은 어떻게 나뉘어?', '-73'],
      ['굳히기 기술 알려줘', '곁누르기(게사가타메)'],
      ['도복 사이즈 어떻게 골라?', '소매'],
      ['하지메가 무슨 뜻이야?', '하지메(시작)'],
      ['유도 처음 배우려면?', '낙법'],
    ];
    for (const [q, expected] of cases) {
      const a = fallbackAnswer(q, '2026-12-19');
      expect(a.mode).toBe('fallback');
      expect(a.answer).toContain(expected);
      expect(a.answer).not.toContain('유도 도우미라');
    }
  });

  it('기본 지식 질문에는 대회 목록을 덧붙이지 않고, 분명한 일정 질문에는 붙인다', () => {
    const cut = fallbackAnswer('시합 전 체중 관리 팁', '2026-12-19');
    expect(cut.answer).toContain('체중 관리');
    expect(cut.answer).not.toContain('📅');
    expect(cut.sources).toEqual([]);
    expect(fallbackAnswer('이번 달 경기도 생활체육 대회 뭐 있어?', '2026-12-19').answer).toContain('📅');
  });

  it('잡기 싸움 질문은 기본 요령과 IJF 잡기 규칙을 함께 준다', () => {
    const a = fallbackAnswer('잡기 싸움 잘하는 법', '2026-12-19');
    expect(a.answer).toContain('구미카타');
    expect(a.answer).toContain('IJF 규칙 자료');
    expect(a.sources.length).toBeGreaterThan(0);
  });
});

describe('matchGuide / SUGGESTED_QUESTIONS', () => {
  it('구체적인 주제를 먼저 고르고, 유도 입문 주제는 다른 주제가 없을 때만 쓴다', () => {
    expect(matchGuide('업어치기 잘하는 법 알려줘')[0].id).toBe('seoi-nage');
    expect(matchGuide('유도 체급은 어떻게 나뉘어?').map((t) => t.id)).toEqual(['weight-class']);
    expect(matchGuide('유도 처음 배우려면?').map((t) => t.id)).toEqual(['intro']);
    expect(matchGuide('오늘 점심 뭐 먹지')).toEqual([]);
    expect(new Set(JUDO_GUIDE.map((t) => t.id)).size).toBe(JUDO_GUIDE.length);
  });

  it('추천 질문 6개는 모두 폴백에서도 유도 답을 낸다', () => {
    expect(SUGGESTED_QUESTIONS).toHaveLength(6);
    for (const q of SUGGESTED_QUESTIONS) {
      expect(fallbackAnswer(q, '2026-12-19').answer).not.toContain('유도 도우미라');
    }
  });
});

describe('buildSystemPrompt', () => {
  it('오늘 날짜·대회·규칙 자료와 자료에 없는 일정은 지어내지 말라는 지시를 담는다', () => {
    const p = buildSystemPrompt('2026-12-19');
    expect(p).toContain('2026-12-19');
    expect(p).toContain('[대회 일정]');
    expect(p).toContain('[IJF 규칙]');
    expect(p).toContain('유효(Yuko)');
    expect(p).toContain('확인되지 않아요');
    expect(p).toContain('지어내지');
  });

  it('유도 전반 도우미 역할, 원어 병기, 일반 지식은 거절하지 말 것, 무관 질문 안내를 지시한다', () => {
    const p = buildSystemPrompt('2026-12-19');
    expect(p).toContain('유도에 관한 모든 질문');
    expect(p).toContain('업어치기(세오이나게)');
    expect(p).toContain('거절하지 마세요');
    expect(p).toContain('유도와 전혀 관계없는 질문');
    expect(p).toContain('[유도 기본 지식]');
    expect(p).toContain('체급 구분');
  });

  it('질문을 주면 유도 기본 지식은 관련 주제만 넣는다', () => {
    const p = buildSystemPrompt('2026-12-19', '시합 전 체중 관리 팁');
    expect(p).toContain('시합 전 체중 관리:');
    expect(p).not.toContain('도복·용품:');
    expect(buildSystemPrompt('2026-12-19', '오늘 점심 뭐 먹지')).not.toContain('체급 구분:');
  });
});
