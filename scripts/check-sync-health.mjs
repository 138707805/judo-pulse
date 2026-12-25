#!/usr/bin/env node
/**
 * 자동 수집 건강 검사 — 수집·커밋·배포가 끝난 뒤 실행한다.
 * 이틀 연속 수집에 실패했거나(status ≠ ok), 직전 실행에는 있던 데이터가 0건이 된 소스가 있으면
 * 실패(exit 1)로 끝내서 GitHub 가 워크플로 실패 알림을 보내게 한다.
 * 하루짜리 일시 오류(429·사이트 점검)는 알리지 않는다.
 *
 *   node scripts/check-sync-health.mjs <직전 sync-meta.json> <이번 sync-meta.json>
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function unhealthySources(prev, cur) {
  const before = new Map((prev?.sources ?? []).map((s) => [s.id, s]));
  return (cur?.sources ?? [])
    .filter((s) => {
      const b = before.get(s.id);
      return b && ((s.status !== 'ok' && b.status !== 'ok') || (s.count === 0 && b.count > 0));
    })
    .map((s) => `${s.id}: ${s.status} · ${s.count}건 (직전 ${before.get(s.id).status} · ${before.get(s.id).count}건) · ${s.note}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const [prev, cur] = await Promise.all(
    process.argv.slice(2, 4).map((p) => readFile(p, 'utf8').then(JSON.parse, () => null)),
  );
  const bad = unhealthySources(prev, cur);
  for (const line of bad) console.log(`::error::수집 이상 — ${line}`);
  if (bad.length > 0) process.exitCode = 1;
  else console.log('수집 소스 모두 정상');
}
