import { describe, expect, it } from 'vitest';
import { CATEGORY_LABEL, EVENTS, VERIFIED_AT } from './events';
import { RULES, RULE_CATEGORIES, RULE_TIMELINE } from './rules';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const isHttp = (u: string) => /^https?:\/\//.test(u);

describe('대회 일정 데이터', () => {
  it('모든 항목이 필수 필드를 갖추고 날짜가 유효하다', () => {
    for (const e of EVENTS) {
      expect(e.id).toBeTruthy();
      expect(e.name.length).toBeGreaterThan(3);
      expect(e.start).toMatch(ISO);
      expect(e.end).toMatch(ISO);
      expect(e.start <= e.end).toBe(true);
      expect(Number.isNaN(Date.parse(e.start))).toBe(false);
      expect(Number.isNaN(Date.parse(e.end))).toBe(false);
      expect(e.place.length).toBeGreaterThan(1);
      expect(e.organizer.length).toBeGreaterThan(0);
      expect(isHttp(e.url)).toBe(true);
      expect(isHttp(e.url) || isHttp(e.url)).toBe(true);
      expect(e.verifiedAt).toMatch(ISO);
      expect(e.urlLabel.length).toBeGreaterThan(0);
      expect(['domestic', 'international', 'lifestyle']).toContain(e.category);
      for (const l of e.extraLinks ?? []) {
        expect(isHttp(l.url)).toBe(true);
        expect(l.label.length).toBeGreaterThan(0);
      }
    }
  });

  it('id 는 중복되지 않는다', () => {
    const ids = EVENTS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('분류별 대회가 모두 들어 있다', () => {
    const counts = { domestic: 0, international: 0, lifestyle: 0 };
    for (const e of EVENTS) counts[e.category] += 1;
    expect(counts.domestic).toBeGreaterThanOrEqual(1);
    expect(counts.lifestyle).toBeGreaterThanOrEqual(3);
    expect(counts.international).toBeGreaterThanOrEqual(12);
    expect(EVENTS.length).toBe(25);
    expect(Object.keys(CATEGORY_LABEL)).toHaveLength(3);
  });

  it('기준일(2026-12-18) 현재 지난 대회는 넣지 않는다', () => {
    for (const e of EVENTS) {
      expect(e.end >= VERIFIED_AT).toBe(true);
    }
  });

  it('모든 일정에 확인일이 붙어 있다', () => {
    for (const e of EVENTS) expect(e.verifiedAt).toBe(VERIFIED_AT);
  });

  it('상반기 국내 일정에는 대한유도회 공지 링크가 있다', () => {
    const donghae = EVENTS.find((e) => e.id === 'donghae-2027');
    const sacheon = EVENTS.find((e) => e.id === 'sacheon-2027');
    expect(donghae?.url).toContain('judo.sports.or.kr');
    expect(donghae?.start).toBe('2027-01-16');
    expect(sacheon?.url).toContain('judo.sports.or.kr');
    expect(sacheon?.start).toBe('2027-01-23');
    expect(sacheon?.end).toBe('2027-01-25');
  });

  it('국제 일정은 IJF 공식 링크를 쓴다', () => {
    const intl = EVENTS.filter((e) => e.category === 'international');
    for (const e of intl) {
      expect(e.url).toMatch(/^https:\/\/(ijf\.org|78884ca60822a34fb0e6-082b8fd5551e97bc65e327988b444396\.ssl\.cf3\.rackcdn\.com)\//);
    }
  });
});

describe('규칙 변경 데이터', () => {
  it('모든 항목이 기존·변경 후·지도 포인트·출처를 갖춘다', () => {
    for (const r of RULES) {
      expect(r.id).toBeTruthy();
      expect(r.title.length).toBeGreaterThan(4);
      expect(r.before.length).toBeGreaterThan(10);
      expect(r.after.length).toBeGreaterThan(10);
      expect(r.tip.length).toBeGreaterThan(10);
      expect(r.before).not.toBe(r.after);
      expect(['2025', '2026']).toContain(r.effective);
      expect(r.effectiveLabel.length).toBeGreaterThan(0);
      expect(r.sources.length).toBeGreaterThan(0);
      for (const s of r.sources) {
        expect(isHttp(s.url)).toBe(true);
        expect(s.label.length).toBeGreaterThan(0);
      }
    }
  });

  it('id 는 중복되지 않는다', () => {
    const ids = RULES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('네 가지 분류에 모두 규칙이 있다', () => {
    for (const c of RULE_CATEGORIES) {
      expect(RULES.filter((r) => r.category === c.id).length).toBeGreaterThanOrEqual(2);
    }
    expect(RULES.length).toBe(22);
    expect(RULES.filter((r) => r.effective === '2025').length).toBeGreaterThan(5);
    expect(RULES.filter((r) => r.effective === '2026').length).toBeGreaterThan(3);
  });

  it('IJF 공식 출처를 포함한다', () => {
    const allUrls = RULES.flatMap((r) => r.sources.map((s) => s.url));
    expect(allUrls.some((u) => u.includes('ijf.org/news/judo-presents-the-new-rules'))).toBe(true);
    expect(allUrls.some((u) => u.includes('IJF_SOR_Refereeing_Rules'))).toBe(true);
    expect(new Set(allUrls).size).toBeGreaterThanOrEqual(5);
  });

  it('규칙 타임라인이 있다', () => {
    expect(RULE_TIMELINE.length).toBe(4);
    expect(RULE_TIMELINE[0].date).toBe('2024.12');
  });
});
