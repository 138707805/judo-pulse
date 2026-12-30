import { useMemo, useState } from 'react';
import {
  CATEGORY_LABEL,
  EVENTS,
  KJA_MATCH_LIST,
  KJA_NOTICE_LIST,
  SYNCED_AT,
  VERIFIED_AT,
} from '../data/events';
import { NEWS } from '../data/news';
import { LAST_SYNC_LABEL } from '../data/sync';
import type { EventScope, JudoEvent } from '../types';
import {
  deadlineDate,
  deadlineText,
  diffDays,
  formatEventDate,
  getDateBox,
  getDday,
  monthLabel,
  toKstDateString,
  weekdayKo,
  type DdayInfo,
} from '../lib/dday';
import { icsFileName, icsHref } from '../lib/calendar';
import { readFavorites, saveFavorites } from '../lib/favorites';
import { CalendarIcon, CloseIcon, ExternalIcon, SearchIcon, StarIcon } from './Icons';

type ScopeFilter = 'all' | 'national' | 'gyeonggi' | 'lifestyle';
type Filter = ScopeFilter | 'saved';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'national', label: '전국·국제' },
  { id: 'gyeonggi', label: '경기도·시군' },
  { id: 'lifestyle', label: '생활체육' },
  { id: 'saved', label: '관심 대회' },
];

/** 지난 대회는 최근 150일 이내만 '최근에 열린 대회'로 보여준다 */
const PAST_WINDOW_DAYS = 150;

/** 접수 마감이 이 날수 이내로 남으면 카드에 '마감 D-n'을 붙인다 */
const DEADLINE_SOON_DAYS = 14;

/** 대회 소식은 처음에 몇 건만 보여주고 '더 보기'로 펼친다 */
const NEWS_PREVIEW = 6;

/** 검색 빠른 예시 — 실제로 결과가 있는 키워드 */
const SEARCH_SUGGESTIONS = ['그랜드슬램', '세계선수권', '경기도', '부산', '생활체육'];

interface ScheduleTabProps {
  today: string;
}

export function scopeOf(event: JudoEvent): EventScope {
  return event.scope ?? 'national';
}

export function matchesScopeFilter(event: JudoEvent, filter: ScopeFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'national') return scopeOf(event) === 'national';
  if (filter === 'gyeonggi') return scopeOf(event) === 'gyeonggi';
  return event.category === 'lifestyle';
}

function DdayBadge({ info }: { info: DdayInfo }) {
  return <span className={`dday dday-${info.state}`}>{info.label}</span>;
}

function byStart(a: JudoEvent, b: JudoEvent): number {
  const k = a.start.localeCompare(b.start);
  if (k !== 0) return k;
  return a.end.localeCompare(b.end);
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, '');
}

/** 대회명·장소·도시(지역)·주최·성격·참가 구분·비고에서 검색어(공백으로 나눈 모든 단어)를 찾는다 */
export function matchesEventQuery(event: JudoEvent, query: string): boolean {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = normalize(
    [
      event.name,
      event.place,
      event.region ?? '',
      event.organizer,
      event.kind,
      event.participation ?? '',
      event.note ?? '',
    ].join(' '),
  );
  return terms.every((t) => haystack.includes(normalize(t)));
}

interface EventCardProps {
  event: JudoEvent;
  today: string;
  saved: boolean;
  onToggleSaved: () => void;
}

function EventCard({ event, today, saved, onToggleSaved }: EventCardProps) {
  const info = getDday(event.start, event.end, today, event.tentative);
  const box = getDateBox(event.start, event.end, event.tentative);
  const dateText = formatEventDate(event.start, event.end, event.dateLabel);
  const scope = scopeOf(event);
  const due = event.deadline ? deadlineDate(event.deadline) : null;
  const dueIn = due ? diffDays(today, due) : -1;

  return (
    <article
      className="event-card"
      data-testid="event-card"
      data-category={event.category}
      data-scope={scope}
      data-state={info.state}
    >
      <div className="event-date-box" aria-hidden="true">
        <span className="event-date-top">{box.top}</span>
        <span className={`event-date-main${box.main.length > 3 ? ' is-long' : ''}`}>{box.main}</span>
        <span className="event-date-sub">{box.sub}</span>
      </div>

      <div className="event-main">
        <div className="event-top">
          <span className={`cat-badge cat-${event.category}`}>{CATEGORY_LABEL[event.category]}</span>
          {scope === 'gyeonggi' && <span className="scope-badge">경기도·시군</span>}
          <span className="event-kind">{event.kind}</span>
          <DdayBadge info={info} />
        </div>

        <h3 className="event-name">
          <a href={event.url} target="_blank" rel="noreferrer noopener">
            {event.name}
          </a>
        </h3>

        <dl className="event-meta">
          <div>
            <dt>일정</dt>
            <dd>{dateText}</dd>
          </div>
          <div>
            <dt>장소</dt>
            <dd>{event.place}</dd>
          </div>
          {event.participation && (
            <div>
              <dt>참가</dt>
              <dd>{event.participation}</dd>
            </div>
          )}
          {event.deadline && (
            <div>
              <dt>접수</dt>
              <dd>
                {deadlineText(event.deadline, today)}
                {dueIn >= 0 && dueIn <= DEADLINE_SOON_DAYS && (
                  <strong className="deadline-soon" data-testid="deadline-soon">
                    {dueIn === 0 ? '오늘 마감' : `마감 D-${dueIn}`}
                  </strong>
                )}
              </dd>
            </div>
          )}
          <div>
            <dt>주최</dt>
            <dd>{event.organizer}</dd>
          </div>
        </dl>

        {event.note && <p className="event-note">{event.note}</p>}

        <div className="event-links">
          <a className="link-chip" href={event.url} target="_blank" rel="noreferrer noopener">
            {event.urlLabel}
            <ExternalIcon size={15} />
          </a>
          {event.extraLinks?.map((l) => (
            <a key={l.url} className="link-chip link-chip-subtle" href={l.url} target="_blank" rel="noreferrer noopener">
              {l.label}
              <ExternalIcon size={15} />
            </a>
          ))}
          <button
            type="button"
            className={`link-chip link-chip-subtle save-chip${saved ? ' is-saved' : ''}`}
            aria-pressed={saved}
            onClick={onToggleSaved}
          >
            <StarIcon size={15} fill={saved ? 'currentColor' : 'none'} />
            관심 대회
          </button>
          {/* 날짜가 확정된 예정 대회만 캘린더에 넣을 수 있다 */}
          {info.state !== 'past' && info.state !== 'tentative' && (
            <a className="link-chip link-chip-subtle" href={icsHref(event, today)} download={icsFileName(event)}>
              <CalendarIcon size={15} />
              캘린더에 추가
            </a>
          )}
          <span className="verified">확인 {event.verifiedAt}</span>
        </div>
      </div>
    </article>
  );
}

type ItemWithInfo = { event: JudoEvent; info: DdayInfo };

function groupByMonth(items: ItemWithInfo[], descending = false) {
  const map = new Map<string, ItemWithInfo[]>();
  for (const item of items) {
    const key = item.event.start.slice(0, 7);
    const list = map.get(key);
    if (list) list.push(item);
    else map.set(key, [item]);
  }
  const entries = [...map.entries()].sort(([a], [b]) => (descending ? b.localeCompare(a) : a.localeCompare(b)));
  return entries.map(([key, list]) => ({
    key,
    label: monthLabel(`${key}-01`),
    items: descending ? [...list].reverse() : list,
  }));
}

export function ScheduleTab({ today }: ScheduleTabProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [showAllNews, setShowAllNews] = useState(false);
  const [favorites, setFavorites] = useState(() => new Set(readFavorites()));

  const toggleFavorite = (id: string) => {
    const next = new Set(favorites);
    if (!next.delete(id)) next.add(id);
    saveFavorites([...next]);
    setFavorites(next);
  };
  const inFilter = (event: JudoEvent) =>
    filter === 'saved' ? favorites.has(event.id) : matchesScopeFilter(event, filter);

  const trimmedQuery = query.trim();
  const hasQuery = trimmedQuery.length > 0;

  const sorted = useMemo(() => [...EVENTS].sort(byStart), []);

  const withInfo = useMemo(
    () =>
      sorted
        .map((event) => ({
          event,
          info: getDday(event.start, event.end, today, event.tentative),
        }))
        // 지난 대회는 최근 150일 이내만 표시한다
        .filter((x) => x.info.state !== 'past' || (x.info.days ?? 0) <= PAST_WINDOW_DAYS),
    [sorted, today],
  );

  // 검색어로 먼저 거른 뒤, 분류 필터를 적용한다
  const searched = useMemo(
    () => (hasQuery ? withInfo.filter((x) => matchesEventQuery(x.event, trimmedQuery)) : withInfo),
    [withInfo, hasQuery, trimmedQuery],
  );

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: 0, national: 0, gyeonggi: 0, lifestyle: 0, saved: 0 };
    for (const x of searched) {
      c.all += 1;
      if (scopeOf(x.event) === 'national') c.national += 1;
      if (scopeOf(x.event) === 'gyeonggi') c.gyeonggi += 1;
      if (x.event.category === 'lifestyle') c.lifestyle += 1;
      if (favorites.has(x.event.id)) c.saved += 1;
    }
    return c;
  }, [searched, favorites]);

  // 히어로 '다가오는 대회'는 현재 선택한 분류 안에서 고른다 (경기도·시군에 예정 대회가 없으면 숨김)
  const upcoming = useMemo(
    () =>
      withInfo
        .filter((x) => x.info.state !== 'past' && inFilter(x.event))
        .sort((a, b) => byStart(a.event, b.event)),
    [withInfo, filter, favorites],
  );
  const next = upcoming[0];
  const next2 = upcoming[1];
  const next3 = upcoming[2];

  const visible = useMemo(
    () => searched.filter((x) => inFilter(x.event)),
    [searched, filter, favorites],
  );

  const upcomingVisible = useMemo(
    () => visible.filter((x) => x.info.state !== 'past').sort((a, b) => byStart(a.event, b.event)),
    [visible],
  );
  const pastVisible = useMemo(
    () => visible.filter((x) => x.info.state === 'past').sort((a, b) => byStart(b.event, a.event)),
    [visible],
  );

  const upcomingGroups = useMemo(() => groupByMonth(upcomingVisible), [upcomingVisible]);
  const pastGroups = useMemo(() => groupByMonth(pastVisible, true), [pastVisible]);

  return (
    <section className="tab-panel" aria-labelledby="schedule-title">
      <div className="page-head">
        <p className="purpose-line" data-testid="purpose-line">
          국내외 유도 대회 일정과 IJF 최신 개정 규칙을 한눈에
        </p>
        <h1 id="schedule-title" className="page-title">
          유도 대회 일정
        </h1>
        <p className="page-desc">
          대한유도회·IJF·경기도 각 시·군 유도회 자료에서 확인한 대회예요. 대회명·장소·도시로 찾아보세요.
        </p>
      </div>

      <div className="search-box" data-testid="schedule-search-box">
        <div className="search-field">
          <SearchIcon size={20} className="search-icon" />
          <input
            id="schedule-search"
            type="search"
            className="search-input"
            aria-label="대회 검색"
            placeholder="대회명·장소·도시 검색 (예: 부산, 수원)"
            value={query}
            autoComplete="off"
            enterKeyHint="search"
            onChange={(e) => setQuery(e.target.value)}
          />
          {hasQuery && (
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
        <div className="search-suggestions" aria-label="빠른 검색어">
          {SEARCH_SUGGESTIONS.map((word) => (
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
        {hasQuery && (
          <p className="search-summary" role="status" aria-live="polite">
            ‘{trimmedQuery}’ 검색 결과 {searched.length}개
          </p>
        )}
      </div>

      {!hasQuery && next && (
        <section className="hero-card" aria-labelledby="hero-title" data-testid="hero-card">
          <div className="hero-top">
            <span className="hero-kicker">다가오는 대회</span>
            <DdayBadge info={next.info} />
          </div>
          <h2 id="hero-title" className="hero-name">
            <a href={next.event.url} target="_blank" rel="noreferrer noopener">
              {next.event.name}
            </a>
          </h2>
          <p className="hero-date">{formatEventDate(next.event.start, next.event.end, next.event.dateLabel)}</p>
          <p className="hero-place">{next.event.place}</p>
          <div className="hero-actions">
            <a className="btn btn-primary" href={next.event.url} target="_blank" rel="noreferrer noopener">
              {next.event.urlLabel}
              <ExternalIcon size={16} />
            </a>
            <span className={`cat-badge cat-${next.event.category}`}>{CATEGORY_LABEL[next.event.category]}</span>
            {scopeOf(next.event) === 'gyeonggi' && <span className="scope-badge">경기도·시군</span>}
            <span className="hero-kind">{next.event.kind}</span>
          </div>
          {(next2 || next3) && (
            <div className="hero-follow">
              <span className="hero-follow-label">이어서</span>
              <ul>
                {[next2, next3].filter(Boolean).map((x) => (
                  <li key={x!.event.id}>
                    <button
                      type="button"
                      className="hero-follow-btn"
                      onClick={() => {
                        setFilter('all');
                        requestAnimationFrame(() => {
                          const el = document.getElementById(`event-${x!.event.id}`);
                          el?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
                        });
                      }}
                    >
                      <span className="hero-follow-date">
                        {(() => {
                          const [, m, d] = x!.event.start.split('-').map(Number);
                          return `${m}.${d} (${weekdayKo(x!.event.start)})`;
                        })()}
                      </span>
                      <span className="hero-follow-name">{x!.event.name}</span>
                      <span className={`dday dday-${x!.info.state}`}>{x!.info.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <div className="filter-row" role="group" aria-label="대회 분류 필터">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`chip${filter === f.id ? ' is-active' : ''}`}
            aria-pressed={filter === f.id}
            data-testid={`filter-${f.id}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
            <span className="chip-count">{counts[f.id]}</span>
          </button>
        ))}
      </div>

      {filter === 'gyeonggi' && (
        <p className="scope-hint" data-testid="gyeonggi-hint">
          경기도시군 유도회·유도왕닷컴·유술가들에서 확인한 경기도 시·군 대회예요. 2027년 일정은 새로
          올라오는 대로 매일 자동 반영됩니다.
        </p>
      )}

      <div className="event-list" aria-live="polite">
        {upcomingGroups.map((g) => (
          <section key={g.key} className="month-group" aria-labelledby={`month-${g.key}`}>
            <h2 id={`month-${g.key}`} className="month-title">
              {g.label}
              <span className="month-count">{g.items.length}개</span>
            </h2>
            <div className="month-items">
              {g.items.map(({ event }) => (
                <div key={event.id} id={`event-${event.id}`}>
                  <EventCard
                    event={event}
                    today={today}
                    saved={favorites.has(event.id)}
                    onToggleSaved={() => toggleFavorite(event.id)}
                  />
                </div>
              ))}
            </div>
          </section>
        ))}

        {pastGroups.length > 0 && (
          // 끝난 대회가 화면 대부분을 차지해서 접어 둔다 (검색하거나 예정 대회가 없으면 펼친다)
          <details
            className="past-section"
            data-testid="past-section"
            open={hasQuery || filter === 'saved' || upcomingGroups.length === 0}
          >
            <summary className="past-head">
              <h2 id="past-title" className="past-title">
                최근에 열린 대회
              </h2>
              <span className="past-count">종료 {pastVisible.length}개 · 최근 {PAST_WINDOW_DAYS}일</span>
            </summary>
            {pastGroups.map((g) => (
              <section key={g.key} className="month-group month-group-past" aria-labelledby={`past-month-${g.key}`}>
                <h3 id={`past-month-${g.key}`} className="month-title month-title-past">
                  {g.label}
                  <span className="month-count">{g.items.length}개</span>
                </h3>
                <div className="month-items">
                  {g.items.map(({ event }) => (
                    <div key={event.id} id={`event-${event.id}`}>
                      <EventCard
                    event={event}
                    today={today}
                    saved={favorites.has(event.id)}
                    onToggleSaved={() => toggleFavorite(event.id)}
                  />
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </details>
        )}

        {upcomingGroups.length === 0 && pastGroups.length === 0 && (
          <div className="empty" data-testid="schedule-empty">
            <p>
              {hasQuery
                ? `‘${trimmedQuery}’와 일치하는 대회가 없습니다.`
                : filter === 'saved'
                  ? '저장한 관심 대회가 없어요. 대회 카드의 ‘관심 대회’ 버튼을 눌러 저장해 보세요.'
                  : '해당 분류의 대회가 없습니다.'}
            </p>
            {hasQuery && (
              <button type="button" className="btn btn-ghost" onClick={() => setQuery('')}>
                검색어 지우기
              </button>
            )}
            {!hasQuery && filter !== 'all' && (
              <button type="button" className="btn btn-ghost" onClick={() => setFilter('all')}>
                전체 보기
              </button>
            )}
          </div>
        )}
      </div>

      {NEWS.length > 0 && (
        <section className="past-section" data-testid="news-section" aria-labelledby="news-title">
          <div className="past-head">
            <h2 id="news-title" className="past-title">
              대회 소식
            </h2>
            <span className="past-count">최근 기사 {NEWS.length}건 · 구글 뉴스 자동 수집</span>
          </div>
          <ul className="news-list">
            {(showAllNews ? NEWS : NEWS.slice(0, NEWS_PREVIEW)).map((n) => (
              <li key={n.url}>
                <a href={n.url} target="_blank" rel="noreferrer noopener">
                  {n.title}
                  <ExternalIcon size={14} />
                </a>
                <span className="news-meta">
                  {n.source ? `${n.source} · ` : ''}
                  {toKstDateString(new Date(n.publishedAt)).slice(5).replace('-', '.')}
                </span>
              </li>
            ))}
          </ul>
          {NEWS.length > NEWS_PREVIEW && (
            <button
              type="button"
              className="btn btn-ghost news-more"
              aria-expanded={showAllNews}
              onClick={() => setShowAllNews((v) => !v)}
            >
              {showAllNews ? '소식 접기' : `소식 더 보기 (${NEWS.length - NEWS_PREVIEW}건)`}
            </button>
          )}
        </section>
      )}

      <aside className="source-note">
        <h2 className="source-note-title">자료 출처와 확인 안내</h2>
        <ul>
          <li>
            국내 일정: 대한유도회 공지·대회 목록(
            <a href={KJA_NOTICE_LIST} target="_blank" rel="noreferrer noopener">공지</a>,{' '}
            <a href={KJA_MATCH_LIST} target="_blank" rel="noreferrer noopener">대회 일정</a>), 스포츠다이어리
            유도(대한유도회·초중고연맹·대학연맹·시도대회·체전 달력), 시도유도회 공지, 유도왕닷컴·유술가들·부안군체육회
            정리
          </li>
          <li>
            경기도·시군 일정: 유술가들 경기도 유도 대회(지난 대회 포함), 유도왕닷컴 경기일정(스포츠다이어리 연결),
            수원시유도회 공지, 경기도체육회 종목단체 정보
          </li>
          <li>
            국제 일정: IJF 공식 대회 API·캘린더 PDF(2026-10-06판 / 2027-10-26판)와 IJF 대회 페이지 — 주요 대회에
            컨티넨탈 오픈·아시아 지역 대회까지 포함
          </li>
          <li>
            같은 대회가 여러 출처에 있으면 하나로 합치고 다른 출처 링크를 함께 보여줍니다. 대회 소식은 구글 뉴스에서
            제목·링크만 자동 수집한 것으로, 기사 내용은 각 언론사 책임입니다.
          </li>
          <li>
            대한유도회 <strong>2027년도 사업일정표는 아직 공지 전</strong>이고, 2027년 경기도 시·군 대회 일정도 아직
            등록 전입니다({SYNCED_AT} 확인). 현재 공지된 대회만 실었으며, 2027 회장기(국가대표 2차 선발전)는 월 단위
            예정 일정입니다.
          </li>
          <li>
            자료 확인일: {VERIFIED_AT} (KST) · 자동 수집: {LAST_SYNC_LABEL}. 대회 일정·접수 기간은 변경될 수 있으니
            신청 전 공식 공지를 확인하세요.
          </li>
        </ul>
      </aside>
    </section>
  );
}
