import { describe, expect, it } from 'vitest';
import { DATA_VERIFIED_AT, OFFICIAL_SOURCES } from './sources';
import { VERIFIED_AT } from './events';

describe('공식 출처 목록', () => {
  it('기준일이 앱 자료 확인일(2026-12-18)과 같다', () => {
    expect(VERIFIED_AT).toBe('2026-12-18');
    expect(DATA_VERIFIED_AT).toBe(VERIFIED_AT);
  });

  it('대한유도회·IJF·British Judo·Judo Australia 공식 출처를 포함한다', () => {
    const names = OFFICIAL_SOURCES.map((g) => g.organization).join(' ');
    expect(names).toContain('대한유도회');
    expect(names).toContain('IJF');
    expect(names).toContain('British Judo');
    expect(names).toContain('Judo Australia');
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
    expect(urls.some((u) => u.includes('ijf.org'))).toBe(true);
    expect(urls.some((u) => u.includes('britishjudo.org.uk'))).toBe(true);
    expect(urls.some((u) => u.includes('ausjudo.com.au'))).toBe(true);
  });
});
