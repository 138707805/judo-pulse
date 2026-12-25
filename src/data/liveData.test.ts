// @vitest-environment node
/**
 * 실제 자동 수집 데이터(src/data/*.json) 검증 — 매일 수집 직후, 커밋·배포 전에 돈다.
 * 다른 테스트는 고정 스냅숏(src/test/fixtures)을 쓰므로, 여기서는 "앱이 읽을 수 있는 모양인가"만 본다.
 * 특정 대회명·건수·소스 상태는 날마다 바뀌므로 단정하지 않는다.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// import 하면 vite.config.ts 의 테스트 별칭 때문에 스냅숏이 읽히므로 파일을 직접 읽는다
const read = (name: string) => JSON.parse(readFileSync(new URL(`./${name}`, import.meta.url), 'utf8'));
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

describe('실제 자동 수집 데이터', () => {
  it('대회 일정: 비어 있지 않고 id·이름·날짜·링크가 올바르다', () => {
    const { events } = read('synced-events.json');
    expect(Array.isArray(events)).toBe(true);
    expect(events.length).toBeGreaterThan(0);
    for (const e of events) {
      expect(e.id, JSON.stringify(e)).toEqual(expect.any(String));
      expect(e.name, e.id).toBeTruthy();
      expect(e.start, e.id).toMatch(ISO_DATE);
      expect(e.end, e.id).toMatch(ISO_DATE);
      expect(e.start <= e.end, e.id).toBe(true);
      expect(e.url, e.id).toMatch(/^https?:\/\//);
    }
    expect(new Set(events.map((e: { id: string }) => e.id)).size).toBe(events.length);
  });

  it('수집 상태: 수집 시각과 소스별 상태·건수가 기록돼 있다', () => {
    const meta = read('sync-meta.json');
    expect(Number.isNaN(Date.parse(meta.lastSyncedAt))).toBe(false);
    expect(meta.lastSyncedDateKst).toMatch(ISO_DATE);
    expect(meta.sources.length).toBeGreaterThan(0);
    for (const s of meta.sources) {
      expect(s.id).toBeTruthy();
      expect(['ok', 'degraded', 'error'], s.id).toContain(s.status);
      expect(s.count, s.id).toEqual(expect.any(Number));
    }
  });

  it('대회 소식: 기사마다 제목·링크·날짜가 있다 (0건이어도 통과)', () => {
    const { items } = read('synced-news.json');
    expect(Array.isArray(items)).toBe(true);
    for (const n of items) {
      expect(n.title).toBeTruthy();
      expect(n.url).toMatch(/^https?:\/\//);
      expect(Number.isNaN(Date.parse(n.publishedAt))).toBe(false);
    }
  });
});
