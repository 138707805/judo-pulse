import { describe, expect, it } from 'vitest';
import {
  CATEGORY_LABEL,
  CURATED_EVENTS,
  EVENTS,
  SYNCED_AT,
  SYNCED_EVENTS,
  VERIFIED_AT,
  mergeEvents,
} from './events';
import { RULES, RULE_CATEGORIES, RULE_TIMELINE } from './rules';
import { SYNC_META } from './sync';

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
      expect(e.verifiedAt).toMatch(ISO);
      expect(e.urlLabel.length).toBeGreaterThan(0);
      expect(['domestic', 'international', 'lifestyle']).toContain(e.category);
      expect(['national', 'gyeonggi']).toContain(e.scope);
      for (const l of e.extraLinks ?? []) {
        expect(isHttp(l.url)).toBe(true);
        expect(l.label.length).toBeGreaterThan(0);
      }
    }
  });

  it('id 와 이름·시작일 조합이 중복되지 않는다', () => {
    const ids = EVENTS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const keys = EVENTS.map((e) => `${e.name.replace(/[\s\p{P}\p{S}]+/gu, '').toLowerCase()}|${e.start}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('기본 검증 일정 25개와 자동 수집 일정(경기도·시군 10개 이상)이 모두 들어 있다', () => {
    expect(CURATED_EVENTS.length).toBe(25);
    expect(SYNCED_EVENTS.length).toBeGreaterThanOrEqual(10);
    expect(EVENTS.length).toBeGreaterThanOrEqual(35);

    const counts = { domestic: 0, international: 0, lifestyle: 0 };
    for (const e of EVENTS) counts[e.category] += 1;
    expect(counts.domestic).toBeGreaterThanOrEqual(1);
    expect(counts.lifestyle).toBeGreaterThanOrEqual(3);
    expect(counts.international).toBeGreaterThanOrEqual(12);
    expect(Object.keys(CATEGORY_LABEL)).toHaveLength(3);

    const gyeonggi = EVENTS.filter((e) => e.scope === 'gyeonggi');
    expect(gyeonggi.length).toBeGreaterThanOrEqual(10);
    expect(EVENTS.filter((e) => e.scope === 'national').length).toBeGreaterThanOrEqual(24);
  });

  it('경기도·시군 대회는 출처·날짜·장소·참가 구분과 함께 수집된다', () => {
    const gyeonggi = EVENTS.filter((e) => e.scope === 'gyeonggi');
    const names = gyeonggi.map((e) => e.name).join(' | ');
    for (const keyword of ['수원특례시장배', '고양특례시', '성남시장배', '김포시장배', '하남시', '과천시장배', '시흥시장배', '화성특례시', '추계 경기도회장배', '경기도지사배']) {
      expect(names).toContain(keyword);
    }
    for (const e of gyeonggi) {
      expect(isHttp(e.url)).toBe(true);
      expect(e.place.length).toBeGreaterThan(1);
      expect(e.verifiedAt).toMatch(ISO);
      expect(e.sourceId).toBeTruthy();
    }
    // 생활체육 시·군 대회에는 참가 구분이 붙는다
    expect(gyeonggi.some((e) => e.participation?.includes('생활체육부'))).toBe(true);

    const suwon = gyeonggi.find((e) => e.name.includes('수원특례시장배'));
    expect(suwon?.start).toBe('2026-10-31');
    expect(suwon?.place).toContain('경기도유도회관');
    expect(suwon?.category).toBe('lifestyle');

    const governor = gyeonggi.find((e) => e.name.includes('경기도지사배'));
    expect(governor?.start).toBe('2026-12-12');
    expect(governor?.end).toBe('2026-12-13');
  });

  it('기본 검증 일정(2026-12-18 기준)은 지난 대회가 아니다', () => {
    for (const e of CURATED_EVENTS) {
      expect(e.end >= VERIFIED_AT).toBe(true);
      expect(e.verifiedAt).toBe(VERIFIED_AT);
    }
  });

  it('모든 일정에 확인일이 붙어 있고, 자동 수집 일정은 수집 기준일과 같다', () => {
    for (const e of EVENTS) expect(e.verifiedAt).toMatch(ISO);
    expect(SYNCED_AT).toBe(SYNC_META.lastSyncedDateKst);
    for (const e of SYNCED_EVENTS) expect(e.verifiedAt <= SYNCED_AT).toBe(true);
  });

  it('상반기 국내 일정에는 대한유도회 공지 링크가 있다', () => {
    const donghae = EVENTS.find((e) => e.name.includes('2027 동트는 동해')); // 2026년 11월 대회(스포츠다이어리 수집)와 구분
    const sacheon = EVENTS.find((e) => e.name.includes('사천우주항공컵'));
    expect(donghae?.url).toContain('judo.sports.or.kr');
    expect(donghae?.start).toBe('2027-01-16');
    expect(sacheon?.url).toContain('judo.sports.or.kr');
    expect(sacheon?.start).toBe('2027-01-23');
    expect(sacheon?.end).toBe('2027-01-25');
  });

  it('국제 일정은 IJF 공식 링크를 쓴다', () => {
    const intl = EVENTS.filter((e) => e.category === 'international');
    for (const e of intl) {
      expect(e.url).toMatch(
        /^https:\/\/(ijf\.org|78884ca60822a34fb0e6-082b8fd5551e97bc65e327988b444396\.ssl\.cf3\.rackcdn\.com)\//,
      );
    }
  });
});

describe('mergeEvents 중복 제거', () => {
  const base = CURATED_EVENTS[0];

  it('같은 이름·같은 시작일이면 기본 검증 일정을 우선한다', () => {
    const synced = { ...base, id: 'synced-dup', organizer: '자동수집' };
    const merged = mergeEvents([base], [synced]);
    expect(merged).toHaveLength(1);
    expect(merged[0].id).toBe(base.id);
    expect(merged[0].organizer).toBe(base.organizer);
  });

  it('국제 대회는 시작일과 기간이 겹치면 중복으로 보고, 다른 시작일이면 따로 둔다', () => {
    const curatedIntl = CURATED_EVENTS.find((e) => e.id === 'world-champs-2027')!;
    const same = {
      ...curatedIntl,
      id: 'ijf-same',
      name: 'Astana World Senior Championships 2027 Individuals',
      start: '2027-06-07',
      end: '2027-06-13',
    };
    const other = {
      ...curatedIntl,
      id: 'ijf-other',
      name: 'Another Games 2027',
      start: '2027-06-08',
      end: '2027-06-12',
    };
    expect(mergeEvents([curatedIntl], [same])).toHaveLength(1);
    expect(mergeEvents([curatedIntl], [other])).toHaveLength(2);
  });

  it('경기도·시군 일정은 새로 추가된다', () => {
    const g = SYNCED_EVENTS.find((e) => e.scope === 'gyeonggi')!;
    const merged = mergeEvents(CURATED_EVENTS, [g]);
    expect(merged.some((e) => e.id === g.id && e.scope === 'gyeonggi')).toBe(true);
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
