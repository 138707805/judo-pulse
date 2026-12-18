import { useMemo, useState } from 'react';
import {
  CORE_RULE_IDS,
  POPULAR_RULE_KEYWORDS,
  RULES,
  RULES_VERIFIED_AT,
  RULE_CATEGORIES,
  RULE_CATEGORY_LABEL,
  RULE_TIMELINE,
} from '../data/rules';
import type { RuleCategory, RuleChange } from '../types';
import { ArrowRightIcon, ChevronDownIcon, CloseIcon, ExternalIcon, SearchIcon } from './Icons';

type Filter = 'all' | RuleCategory;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: '전체' },
  ...RULE_CATEGORIES.map((c) => ({ id: c.id as Filter, label: c.label })),
];

/** 규칙 제목·기존·변경 후·지도 포인트·분류에서 검색어(공백으로 나눈 모든 단어)를 찾는다 */
export function matchesRuleQuery(rule: RuleChange, query: string): boolean {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = [
    rule.title,
    rule.before,
    rule.after,
    rule.tip,
    RULE_CATEGORY_LABEL[rule.category],
    rule.effectiveLabel,
  ]
    .join(' ')
    .toLowerCase();
  return terms.every((t) => haystack.includes(t));
}

function RuleCard({
  rule,
  open,
  onToggle,
}: {
  rule: RuleChange;
  open: boolean;
  onToggle: () => void;
}) {
  const bodyId = `rule-body-${rule.id}`;

  return (
    <article
      className={`rule-card${open ? ' is-open' : ''}`}
      data-testid="rule-card"
      data-category={rule.category}
      data-open={open ? 'true' : 'false'}
      id={`rule-${rule.id}`}
    >
      <h3 className="rule-title">
        <button
          type="button"
          className="rule-toggle"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={onToggle}
        >
          <span className="rule-top">
            <span className={`cat-badge rule-cat-${rule.category}`}>{RULE_CATEGORY_LABEL[rule.category]}</span>
            <span className={`rule-effective eff-${rule.effective}`}>{rule.effectiveLabel}</span>
            <span className="rule-chevron" aria-hidden="true">
              <ChevronDownIcon size={20} />
            </span>
          </span>
          <span className="rule-title-text">{rule.title}</span>
          {!open && <span className="rule-brief">{rule.after}</span>}
          <span className="rule-more">
            {open ? '접기' : '기존 vs 변경 후 · 도장 지도 포인트 보기'}
          </span>
        </button>
      </h3>

      {open && (
        <div className="rule-body" id={bodyId}>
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
        </div>
      )}
    </article>
  );
}

export function RulesTab() {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set());

  const trimmedQuery = query.trim();

  const coreRules = useMemo(
    () =>
      CORE_RULE_IDS.map((id) => RULES.find((r) => r.id === id)).filter((r): r is RuleChange => Boolean(r)),
    [],
  );

  const searched = useMemo(
    () => (trimmedQuery ? RULES.filter((r) => matchesRuleQuery(r, trimmedQuery)) : RULES),
    [trimmedQuery],
  );

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: searched.length, score: 0, grip: 0, penalty: 0, golden: 0 };
    for (const r of searched) c[r.category] += 1;
    return c;
  }, [searched]);

  const visible = useMemo(
    () => (filter === 'all' ? searched : searched.filter((r) => r.category === filter)),
    [searched, filter],
  );

  const visibleIds = useMemo(() => visible.map((r) => r.id), [visible]);
  const allOpen = visibleIds.length > 0 && visibleIds.every((id) => openIds.has(id));

  const toggleRule = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (allOpen) visibleIds.forEach((id) => next.delete(id));
      else visibleIds.forEach((id) => next.add(id));
      return next;
    });
  };

  /** 핵심 변경 Top 5 항목을 누르면 해당 카드를 펼치고 그 자리로 이동 */
  const openCoreRule = (id: string) => {
    const rule = RULES.find((r) => r.id === id);
    if (!rule) return;
    // 검색·분류 때문에 숨겨져 있으면 전체 보기로 되돌린다
    if (filter !== 'all' && rule.category !== filter) setFilter('all');
    if (trimmedQuery && !matchesRuleQuery(rule, trimmedQuery)) {
      setFilter('all');
      setQuery('');
    }
    setOpenIds((prev) => new Set(prev).add(id));
    requestAnimationFrame(() => {
      const el = document.getElementById(`rule-${id}`);
      el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <section className="tab-panel" aria-labelledby="rules-title">
      <div className="page-head">
        <p className="purpose-line">처음이면 핵심 5개만, 궁금하면 눌러서 자세히</p>
        <h1 id="rules-title" className="page-title">
          IJF 최신 경기규칙 변경
        </h1>
        <p className="page-desc">
          국제유도연맹(IJF)이 2025년부터 적용한 새 경기규칙과 2026년 보완 내용을 알기 쉽게 정리했습니다.
        </p>
      </div>

      {coreRules.length > 0 && (
        <section className="core-card" aria-labelledby="core-title" data-testid="core-summary">
          <div className="core-head">
            <div>
              <h2 id="core-title" className="core-title">
                핵심 변경 Top 5
              </h2>
              <p className="core-sub">처음이라면 이것만 먼저 보세요. 누르면 자세히 펼쳐집니다.</p>
            </div>
          </div>
          <ol className="core-list">
            {coreRules.map((rule, index) => (
              <li key={rule.id}>
                <button
                  type="button"
                  className="core-item"
                  data-testid="core-item"
                  onClick={() => openCoreRule(rule.id)}
                >
                  <span className="core-rank" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className="core-text">
                    <span className="core-item-title">{rule.title}</span>
                    <span className="core-item-meta">
                      <span className={`cat-badge rule-cat-${rule.category}`}>
                        {RULE_CATEGORY_LABEL[rule.category]}
                      </span>
                      <span className={`rule-effective eff-${rule.effective}`}>{rule.effectiveLabel}</span>
                    </span>
                  </span>
                  <span className="core-arrow" aria-hidden="true">
                    <ChevronDownIcon size={18} />
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="search-box" data-testid="rules-search-box">
        <div className="search-field">
          <SearchIcon size={20} className="search-icon" />
          <input
            id="rules-search"
            type="search"
            className="search-input"
            aria-label="규칙 검색"
            placeholder="규칙 검색 (예: 유효, 잡기, 지도, 골든스코어)"
            value={query}
            autoComplete="off"
            enterKeyHint="search"
            onChange={(e) => setQuery(e.target.value)}
          />
          {trimmedQuery && (
            <button
              type="button"
              className="search-clear"
              aria-label="검색어 지우기"
              onClick={() => setQuery('')}
            >
              <CloseIcon size={17} />
            </button>
          )}
        </div>
        <div className="keyword-row" role="group" aria-label="인기 검색어">
          <span className="keyword-label">인기 검색어</span>
          {POPULAR_RULE_KEYWORDS.map((word) => (
            <button
              key={word}
              type="button"
              className={`kw-chip${query === word ? ' is-active' : ''}`}
              aria-pressed={query === word}
              onClick={() => setQuery(query === word ? '' : word)}
            >
              {word}
            </button>
          ))}
        </div>
        {trimmedQuery && (
          <p className="search-summary" role="status" aria-live="polite">
            ‘{trimmedQuery}’ 검색 결과 {searched.length}개
          </p>
        )}
      </div>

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

      <div className="rules-toolbar">
        <p className="rules-count" role="status" aria-live="polite">
          {visible.length}개 규칙 · 카드를 누르면 자세히 보기
        </p>
        <button type="button" className="text-btn" onClick={toggleAll}>
          {allOpen ? '모두 접기' : '모두 펼치기'}
        </button>
      </div>

      <div className="rule-list" aria-live="polite">
        {visible.map((rule) => (
          <RuleCard
            key={rule.id}
            rule={rule}
            open={openIds.has(rule.id)}
            onToggle={() => toggleRule(rule.id)}
          />
        ))}
        {visible.length === 0 && (
          <div className="empty" data-testid="rules-empty">
            <p>
              {trimmedQuery
                ? `‘${trimmedQuery}’와 일치하는 규칙이 없습니다.`
                : '해당 분류의 규칙이 없습니다.'}
            </p>
            {trimmedQuery && (
              <button type="button" className="btn btn-ghost" onClick={() => setQuery('')}>
                검색어 지우기
              </button>
            )}
          </div>
        )}
      </div>

      <details className="timeline-card" data-testid="timeline">
        <summary className="timeline-summary">
          <span className="section-title">규칙, 언제부터 바뀌었나</span>
          <span className="timeline-hint">2024.12 → 2026.6</span>
          <ChevronDownIcon size={18} className="timeline-chevron" />
        </summary>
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
      </details>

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
