import { useMemo, useState } from 'react';
import {
  RULES,
  RULES_VERIFIED_AT,
  RULE_CATEGORIES,
  RULE_CATEGORY_LABEL,
  RULE_TIMELINE,
} from '../data/rules';
import type { RuleCategory, RuleChange } from '../types';
import { ArrowRightIcon, ExternalIcon } from './Icons';

type Filter = 'all' | RuleCategory;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: '전체' },
  ...RULE_CATEGORIES.map((c) => ({ id: c.id as Filter, label: c.label })),
];

function RuleCard({ rule }: { rule: RuleChange }) {
  return (
    <article className="rule-card" data-testid="rule-card" data-category={rule.category}>
      <div className="rule-top">
        <span className={`cat-badge rule-cat-${rule.category}`}>{RULE_CATEGORY_LABEL[rule.category]}</span>
        <span className={`rule-effective eff-${rule.effective}`}>{rule.effectiveLabel}</span>
      </div>

      <h3 className="rule-title">{rule.title}</h3>

      <div className="compare">
        <div className="compare-col compare-before">
          <span className="compare-tag">기존</span>
          <p>{rule.before}</p>
        </div>
        <span className="compare-arrow" aria-hidden="true">
          <ArrowRightIcon size={20} />
        </span>
        <div className="compare-col compare-after">
          <span className="compare-tag">변경 후</span>
          <p>{rule.after}</p>
        </div>
      </div>

      <div className="coach-tip">
        <span className="coach-tip-label">도장 지도 포인트</span>
        <p>{rule.tip}</p>
      </div>

      <div className="rule-sources">
        <span className="rule-sources-label">출처</span>
        <ul>
          {rule.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer noopener">
                {s.label}
                <ExternalIcon size={14} />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

export function RulesTab() {
  const [filter, setFilter] = useState<Filter>('all');

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: RULES.length, score: 0, grip: 0, penalty: 0, golden: 0 };
    for (const r of RULES) c[r.category] += 1;
    return c;
  }, []);

  const visible = useMemo(
    () => (filter === 'all' ? RULES : RULES.filter((r) => r.category === filter)),
    [filter],
  );

  return (
    <section className="tab-panel" aria-labelledby="rules-title">
      <div className="page-head">
        <h1 id="rules-title" className="page-title">
          IJF 최신 경기규칙 변경
        </h1>
        <p className="page-desc">
          국제유도연맹(IJF)이 2024년 12월 발표해 2025년부터 적용한 새 경기규칙과, 2026년에 보완된 내용을
          &lsquo;기존 → 변경 후&rsquo;로 정리했습니다.
        </p>
      </div>

      <section className="timeline-card" aria-labelledby="timeline-title">
        <h2 id="timeline-title" className="section-title">
          규칙, 언제부터 바뀌었나
        </h2>
        <ol className="timeline">
          {RULE_TIMELINE.map((t) => (
            <li key={t.date}>
              <span className="timeline-date">{t.date}</span>
              <span className="timeline-text">{t.text}</span>
            </li>
          ))}
        </ol>
        <p className="timeline-note">
          IJF는 2026년 울란바토르 그랜드슬램부터 LA 2028 올림픽까지 규칙을 더 바꾸지 않고 고정하기로 했습니다.
        </p>
      </section>

      <div className="filter-row" role="group" aria-label="규칙 분류 필터">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`chip${filter === f.id ? ' is-active' : ''}`}
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
            <span className="chip-count">{counts[f.id]}</span>
          </button>
        ))}
      </div>

      <div className="rule-list" aria-live="polite">
        {visible.map((rule) => (
          <RuleCard key={rule.id} rule={rule} />
        ))}
        {visible.length === 0 && <p className="empty">해당 분류의 규칙이 없습니다.</p>}
      </div>

      <aside className="source-note">
        <h2 className="source-note-title">자료 출처와 확인 안내</h2>
        <ul>
          <li>IJF 공식 발표: 새 규칙 소개(2024-12-13)·기술회의 요약(2024-12-17)·2026 시즌 규칙 확인(2026-01-06)</li>
          <li>IJF Sport &amp; Organisation Rules — Refereeing Rules v21.01.2026</li>
          <li>각국 협회 적용 안내: British Judo 2025·2026 시즌 규정 요약, Judo Australia 2026 규칙 변경 설명 자료</li>
          <li>자료 확인일: {RULES_VERIFIED_AT} (KST). 세부 적용은 대회 주최 측 공지와 심판 브리핑을 우선 확인하세요.</li>
        </ul>
      </aside>
    </section>
  );
}
