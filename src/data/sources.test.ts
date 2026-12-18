import { describe, expect, it } from 'vitest';
import { DATA_VERIFIED_AT, OFFICIAL_SOURCES } from './sources';
import { VERIFIED_AT } from './events';
import { LAST_SYNC_LABEL, SYNC_META } from './sync';

describe('공식 출처 목록', () => {
  it('기준일이 앱 자료 확인일(2026-12-18)과 같다', () => {
    expect(VERIFIED_AT).toBe('2026-12-18');
    expect(DATA_VERIFIED_AT).toBe(VERIFIED_AT);
  });

  it('대한유도회·유술가들·유도왕닷컴·수원시유도회·경기도체육회·IJF·British Judo·Judo Australia 출처를 포함한다', () => {
    const names = OFFICIAL_SOURCES.map((g) => g.organization).join(' ');
    for (const org of [
      '대한유도회',
      '유술가들',
      '유도왕닷컴',
      '수원시유도회',
      '경기도체육회',
      'IJF',
      'British Judo',
      'Judo Australia',
    ]) {
      expect(names).toContain(org);
    }
    for (const group of OFFICIAL_SOURCES) {
      expect(group.links.length).toBeGreaterThanOrEqual(1);
      for (const link of group.links) {
        expect(link.label.length).toBeGreaterThan(0);
        expect(link.url).toMatch(/^https?:\/\//);
      }
    }
  });

  it('기관별 공식 페이지 링크가 들어 있다', () => {
    const urls = OFFICIAL_SOURCES.flatMap((g) => g.links.map((l) => l.url));
    expect(urls.some((u) => u.includes('judo.sports.or.kr'))).toBe(true);
    expect(urls.some((u) => u.includes('yusulga.com'))).toBe(true);
    expect(urls.some((u) => u.includes('judowang.com'))).toBe(true);
    expect(urls.some((u) => u.includes('suwonjudo.co.kr'))).toBe(true);
    expect(urls.some((u) => u.includes('ggsports.or.kr'))).toBe(true);
    expect(urls.some((u) => u.includes('ijf.org'))).toBe(true);
    expect(urls.some((u) => u.includes('britishjudo.org.uk'))).toBe(true);
    expect(urls.some((u) => u.includes('ausjudo.com.au'))).toBe(true);
  });
});

describe('자동 수집 상태 메타데이터', () => {
  it('마지막 수집 시각과 소스 상태가 기록돼 있다', () => {
    expect(SYNC_META.lastSyncedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(SYNC_META.lastSyncedDateKst).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(LAST_SYNC_LABEL).toContain('KST');
    expect(SYNC_META.sources.length).toBeGreaterThanOrEqual(8);
    for (const s of SYNC_META.sources) {
      expect(s.id).toBeTruthy();
      expect(s.name).toBeTruthy();
      expect(['ok', 'degraded', 'error']).toContain(s.status);
      expect(typeof s.count).toBe('number');
      expect(s.note.length).toBeGreaterThan(3);
      expect(s.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    }
  });

  it('경기도 소스(유술가들·유도왕닷컴)와 IJF 소스가 정상으로 기록돼 있다', () => {
    const byId = Object.fromEntries(SYNC_META.sources.map((s) => [s.id, s]));
    expect(byId['yusulga-gyeonggi'].status).toBe('ok');
    expect(byId['yusulga-gyeonggi'].count).toBeGreaterThanOrEqual(8);
    expect(byId['judowang-gyeonggi'].count).toBeGreaterThanOrEqual(1);
    expect(byId['ijf-competitions'].status).toBe('ok');
    expect(byId['kja-schedule'].status).toBe('ok');
  });

  it('공식 출처 링크 점검 결과가 있다', () => {
    expect(SYNC_META.linkChecks?.total).toBeGreaterThanOrEqual(10);
    expect(SYNC_META.linkChecks?.ok).toBeGreaterThan(0);
  });
});
