#!/usr/bin/env node
/**
 * 저스트 유도 뉴스 — 유도 대회 일정 자동 수집 스크립트
 *
 * 수집 소스
 *  1. 대한유도회 대회일정 (judo.sports.or.kr / Match/Country) — 연도별 목록 + 공지사항 참가신청 안내
 *  2. 유술가들 (yusulga.com) — 경기도 유도 대회(지난 대회 포함) + 전국 유도 대회(다가오는 대회)
 *  3. 유도왕닷컴 (judowang.com / WP REST) — 경기도 대회 일정 정리 글
 *  4. 스포츠다이어리 유도 (judo.sportsdiary.co.kr) — 대한유도회·초중고연맹·대학연맹·시도대회·체전 월별 일정 + 대회 상세
 *  5. IJF Competitions API (ijf.org/api/v2/Competitions) — 국제 대회 캘린더 (주요 대회 + 컨티넨탈 오픈 + 아시아 대회)
 *  6. 구글 뉴스 RSS — 유도 대회 관련 기사 제목·링크 (대회 소식)
 *  7. IJF Articles API — 규칙 개정 관련 공지 감시
 *  8. 경기도체육회 · 수원시유도회 — 접근성·데이터 확인용(일정 게시 여부 점검)
 *  9. 공식 출처 링크 상태 점검 (src/data/rules.ts · sources.ts 의 URL)
 *
 * 같은 대회가 여러 출처에 있으면 하나로 합치고, 다른 출처 링크는 extraLinks 로 남긴다.
 *
 * 출력
 *  - src/data/synced-events.json : 자동 수집 이벤트 목록
 *  - src/data/synced-news.json   : 대회 소식(기사 제목·링크)
 *  - src/data/sync-meta.json      : 마지막 수집 시각 · 소스별 상태 · 링크 점검 결과
 *
 * 안전장치
 *  - 소스 하나가 실패해도 다른 소스는 계속 수집한다.
 *  - 실패한 소스는 직전 실행의 검증된 이벤트를 그대로 보존하고, 상태를 degraded 로 기록한다.
 *  - 수집 결과가 통째로 0건이거나 형식이 깨졌을 때는 직전 검증 데이터를 보존한다.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const OUT_EVENTS = path.join(DATA_DIR, 'synced-events.json');
const OUT_META = path.join(DATA_DIR, 'sync-meta.json');
const OUT_NEWS = path.join(DATA_DIR, 'synced-news.json');

const UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const TIMEOUT_MS = 25_000;

const KJA_BASE = 'http://judo.sports.or.kr';
const YUSULGA_BASE = 'https://yusulga.com';
const YUSULGA_GYEONGGI = `${YUSULGA_BASE}/tournaments/region/%EA%B2%BD%EA%B8%B0/judo`;
const YUSULGA_ALL = `${YUSULGA_BASE}/tournaments?sport=JUDO`;
const JUDOWANG_REST =
  'https://judowang.com/wp-json/wp/v2/posts?categories=41&per_page=50&_fields=id,date,link,title,slug';
const SD_BASE = 'https://judo.sportsdiary.co.kr/M_Player';
const SD_PAGE = `${SD_BASE}/Result/institute-search.asp`;
/** 스포츠다이어리 달력 색 = 주최 구분 */
const SD_HOSTS = {
  '#3987ad': '대한유도회',
  '#64b636': '한국초중고등학교유도연맹',
  '#d38c1a': '한국대학유도연맹',
  '#495c6b': '시·도 유도회·지역 단체',
};
const SD_LOCAL_COLOR = '#495c6b';
const SD_MONTHS_BACK = 5;
const SD_MONTHS_AHEAD = 12;
/** 전국 대회는 지난 대회를 며칠 전까지 유지할지 */
const NATIONAL_PAST_WINDOW_DAYS = 60;
const GYEONGGI_NAME =
  /경기도|수원|성남|고양|용인|부천|안산|안양|남양주|화성|평택|의정부|시흥|파주|김포|광명|군포|이천|양주|오산|구리|안성|포천|의왕|하남|여주|양평|동두천|과천|가평|연천/;
const NEWS_QUERIES = ['유도대회', '유도 대회 개최', '생활체육 유도대회', '유도 그랜드슬램'];
const NEWS_WINDOW_DAYS = 45;
const NEWS_MAX = 40;
const IJF_COMPETITIONS = 'https://ijf.org/api/v2/Competitions';
const IJF_ARTICLES = 'https://ijf.org/api/v2/Articles?limit=50';

const IJF_CALENDAR_2026 =
  'https://78884ca60822a34fb0e6-082b8fd5551e97bc65e327988b444396.ssl.cf3.rackcdn.com/up/2026/10/IJF_Calendar_2026_version_2026-1791277762.pdf';
const IJF_CALENDAR_2027 =
  'https://78884ca60822a34fb0e6-082b8fd5551e97bc65e327988b444396.ssl.cf3.rackcdn.com/up/2026/10/IJF_Calendar_2027_version_2026-1793019502.pdf';

/** 경기도 시·군 지난 대회를 몇 일 전까지 유지할지 */
const GYEONGGI_PAST_WINDOW_DAYS = 150;
/** 전국 일정으로 편성할 국제 대회 rankGroup */
const IJF_MAJOR_RANKS = new Set(['gs', 'gp', 'wc', 'mas', 'cont_champ']);

// ───────────────────────────── 공통 유틸 ─────────────────────────────

export function toKstDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const pick = (t) => parts.find((p) => p.type === t)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

function isoToUtcMs(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function diffDays(fromIso, toIso) {
  return Math.round((isoToUtcMs(toIso) - isoToUtcMs(fromIso)) / 86_400_000);
}

function addDays(iso, days) {
  const ms = isoToUtcMs(iso) + days * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function isoDate(y, m, d) {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

function cleanText(value) {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

export function normName(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '');
}

function hash6(value) {
  let h = 5381;
  for (let i = 0; i < value.length; i += 1) h = ((h << 5) + h + value.charCodeAt(i)) >>> 0;
  return h.toString(16).padStart(8, '0').slice(0, 6);
}

function stableId(prefix, name, start) {
  return `${prefix}-${start.replace(/-/g, '')}-${hash6(normName(name))}`;
}

function dedupeKey(event) {
  return `${normName(event.name)}|${event.start}`;
}

function rangesOverlap(a, b) {
  return a.start <= b.end && b.start <= a.end;
}

/** 출처마다 다른 표기를 비교하기 위한 핵심 이름: 괄호 부연·회차·연도·'유도'·'대회' 를 뺀다 */
export function coreName(name) {
  return normName(
    String(name ?? '')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/제\s*\d+\s*회|\d{4}\s*(?:년도|년)?/g, ' ')
      .replace(/유도|대회/g, ' '),
  );
}

function nameContains(a, b) {
  return Boolean(a && b) && (a === b || (Math.min(a.length, b.length) >= 4 && (a.includes(b) || b.includes(a))));
}

function commonPrefixLength(a, b) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  return i;
}

/**
 * 기간이 겹치고 이름이 사실상 같으면 같은 대회.
 * 같은 날·같은 장소에서 이름 앞부분이 같은 경우도 같은 대회로 본다 (화성특례시협회장기 = 화성특례시회장배).
 */
export function isSameEvent(a, b) {
  if (!rangesOverlap(a, b)) return false;
  const ca = coreName(a.name);
  const cb = coreName(b.name);
  if (nameContains(ca, cb) || nameContains(normName(a.name), normName(b.name))) return true;
  return a.start === b.start && nameContains(normName(a.place), normName(b.place)) && commonPrefixLength(ca, cb) >= 5;
}

async function fetchText(url, options = {}) {
  const { method = 'GET', body, headers = {}, timeout = TIMEOUT_MS, json = false } = options;
  const res = await fetch(url, {
    method,
    body,
    redirect: 'follow',
    signal: AbortSignal.timeout(timeout),
    headers: {
      'user-agent': UA,
      'accept-language': 'ko-KR,ko;q=0.9,en;q=0.8',
      ...(body ? { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8' } : {}),
      ...(json ? { accept: 'application/json' } : {}),
      ...headers,
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  const text = await res.text();
  return text;
}

async function fetchJson(url) {
  const text = await fetchText(url, { json: true });
  return JSON.parse(text);
}

/** 링크 상태만 확인하고 본문은 버린다 (큰 PDF 보호) */
async function checkLink(url) {
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(15_000),
      headers: { 'user-agent': UA, range: 'bytes=0-1023' },
    });
    try {
      await res.body?.cancel();
    } catch {
      /* ignore */
    }
    return { url, status: res.status, ok: res.status >= 200 && res.status < 400 };
  } catch (err) {
    return { url, status: 0, ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next;
      next += 1;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

// ───────────────────────────── 1. 대한유도회 ─────────────────────────────

function parseKjaDuration(text) {
  const t = cleanText(text);
  const m = t.match(
    /(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일[^~]*~(?:(\d{4})년\s*)?(?:(\d{1,2})월\s*)?(\d{1,2})일/,
  );
  if (m) {
    const sy = Number(m[1]);
    const sm = Number(m[2]);
    const sd = Number(m[3]);
    const ey = m[4] ? Number(m[4]) : sy;
    const em = m[5] ? Number(m[5]) : sm;
    const ed = Number(m[6]);
    return { start: isoDate(sy, sm, sd), end: isoDate(ey, em, ed) };
  }
  const one = t.match(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일/);
  if (one) {
    const iso = isoDate(Number(one[1]), Number(one[2]), Number(one[3]));
    return { start: iso, end: iso };
  }
  return null;
}

export function parseKjaScheduleHtml(html) {
  const events = [];
  const blocks = html.split(/class="panel panel-default/).slice(1);
  for (const block of blocks) {
    const status = cleanText(block.match(/<span class="day[^"]*">(.*?)<\/span>/)?.[1] ?? '');
    const rawTitle = cleanText(block.match(/<div class="left_text">[\s\S]*?<p>(.*?)<\/p>/)?.[1] ?? '');
    const title = rawTitle.replace(/\s*\(\s*주최\s*:.*?\)\s*$/, '').trim();
    if (!title) continue;
    const dateInline = cleanText(block.match(/<p class="date">(.*?)<\/p>/)?.[1] ?? '');
    const fields = {};
    for (const li of block.matchAll(/<li>[\s\S]*?<span class="left_name">(.*?)<\/span>[\s\S]*?<span class="right_text">([\s\S]*?)<\/span>[\s\S]*?<\/li>/g)) {
      fields[cleanText(li[1])] = cleanText(li[2]);
    }
    let duration = parseKjaDuration(fields['기간'] ?? '');
    if (!duration) {
      // "2027.01.16(토)~17(일)" 또는 "2026.11.30(월)~12.04(금)"
      const m = dateInline.match(/(\d{4})\.(\d{2})\.(\d{2})[^~]*~(?:\s*(\d{2})\.)?(\d{2})/);
      if (m) {
        const sy = Number(m[1]);
        const sm = Number(m[2]);
        const sd = Number(m[3]);
        const em = m[4] ? Number(m[4]) : sm;
        const ed = Number(m[5]);
        const ey = em < sm ? sy + 1 : sy;
        duration = { start: isoDate(sy, sm, sd), end: isoDate(ey, em, ed) };
      } else {
        const one = dateInline.match(/(\d{4})\.(\d{2})\.(\d{2})/);
        if (one) {
          const iso = isoDate(Number(one[1]), Number(one[2]), Number(one[3]));
          duration = { start: iso, end: iso };
        }
      }
    }
    if (!duration) continue;
    events.push({
      name: title,
      start: duration.start,
      end: duration.end,
      place: fields['장소'] || '장소 미정',
      organizer: fields['주최'] || '대한유도회',
      status,
      url: `${KJA_BASE}/Match/Country/schedule.asp`,
    });
  }
  return events;
}

function parseKjaNoticeRows(html) {
  const rows = [];
  for (const m of html.matchAll(
    /ViewPagingLink\((\d+),(\d+)\);\s*">(.*?)<\/a>[\s\S]*?<td>([\d]{4}-[\d]{2}-[\d]{2})\s*<\/td>/g,
  )) {
    const title = cleanText(m[3]);
    const date = m[4].trim();
    if (!rows.some((r) => r.id === m[1])) rows.push({ id: m[1], page: m[2], title, date });
  }
  return rows;
}

export function parseKjaNoticeDetail(text, id) {
  const start = text.indexOf('뉴스/공지 상세보기');
  const end = text.indexOf('목록', start);
  const body = start >= 0 ? text.slice(start, end > start ? end : undefined) : text;
  // 사이트가 연도를 <span> 등으로 쪼개 "20 27. 1. 23." 처럼 렌더링하는 경우를 바로잡는다
  const compact = body.replace(/\s+/g, ' ').replace(/\b(20)\s+(\d{2})\./g, '$1$2.');

  const nameRaw =
    compact.match(/1\.\s*대회명\s*[:：]?\s*(.*?)\s*2\.\s*기\s*간/) ??
    compact.match(/대회명\s*[:：]\s*(.*?)\s*(?:2\.|기\s*간)/);
  let name = cleanText(nameRaw?.[1] ?? '').replace(/^[:：\s]+/, '');
  if (!name) {
    const titleMatch = compact.match(/상세보기\s*제목\s*\S*\s*(.*?)\s*작성일/);
    name = cleanText(titleMatch?.[1] ?? '').replace(/\s*참가신청\s*안내\s*$/, '');
  }

  const periodRaw = compact.match(/2\.\s*기\s*간\s*[:：]?\s*(.*?)\s*3\.\s*장\s*소/)?.[1] ?? '';
  let duration = null;
  {
    // 2027. 1. 23. ~ 25.(3일간) / 2027. 1. 16.~ 1. 17.(2일간)
    const m = periodRaw.match(
      /(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.?\s*[~–-]\s*(?:(\d{4})\.\s*)?(?:(\d{1,2})\.\s*)?(\d{1,2})\.?/,
    );
    if (m) {
      const sy = Number(m[1]);
      const sm = Number(m[2]);
      const sd = Number(m[3]);
      const ey = m[4] ? Number(m[4]) : sy;
      const em = m[5] ? Number(m[5]) : sm;
      const ed = Number(m[6]);
      duration = { start: isoDate(sy, sm, sd), end: isoDate(ey < sy ? ey + 1 : ey, em, ed) };
    } else {
      const one = periodRaw.match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);
      if (one) {
        const iso = isoDate(Number(one[1]), Number(one[2]), Number(one[3]));
        duration = { start: iso, end: iso };
      }
    }
  }

  const placeRaw = compact.match(/3\.\s*장\s*소\s*[:：]?\s*(.*?)\s*4\.\s*참가신청/)?.[1] ?? '';
  const place = cleanText(placeRaw).replace(/^[:：\s]+/, '');

  const deadlineSeg =
    compact.match(/4\.\s*참가\s*신청\s*(?:마감|기간)?\s*[:：]?\s*(.*?)\s*(?=\s[56]\.\s|※|$)/)?.[1] ??
    compact.match(/참가\s*신청\s*마감\s*[:：]\s*(.*?)\s*(?=\s[56]\.\s|※|$)/)?.[1] ??
    '';
  let deadlineLabel = '';
  let deadlineIso = '';
  let deadlineTime = '';
  {
    const src = cleanText(deadlineSeg);
    let year = Number(compact.match(/(20\d{2})년/)?.[1] ?? duration.start.slice(0, 4));
    const tokens = [...src.matchAll(/(?:(\d{4})\.\s*)?(\d{1,2})\.\s*(\d{1,2})\.?(?!\d)/g)];
    let picked = null;
    for (const t of tokens) {
      if (t[1]) year = Number(t[1]);
      picked = { y: year, m: Number(t[2]), d: Number(t[3]) };
    }
    const time = src.match(/(\d{1,2})\s*:\s*(\d{2})/)?.[0] ?? src.match(/(\d{1,2})\s*시/)?.[0] ?? '';
    if (picked) {
      deadlineIso = isoDate(picked.y, picked.m, picked.d);
      const tm = time.match(/(\d{1,2})\s*(?::\s*(\d{2}))?/);
      if (tm) deadlineTime = `${pad2(Number(tm[1]))}:${tm[2] ?? '00'}`;
      const [y, mo, d] = deadlineIso.split('-');
      deadlineLabel = `접수 마감 ${y}.${mo}.${d}${deadlineTime ? ` ${deadlineTime}` : ''}`;
    }
  }

  const noteParts = [];
  if (/20\d{2}년 동호인 등록 기준/.test(compact)) noteParts.push(`${compact.match(/(20\d{2})년 동호인 등록 기준/)[1]}년 동호인 등록 기준`);
  const draw = compact.match(/대표자회의\s*및\s*추첨\s*[:：]\s*(.*?)\s*6\.\s*대회참가비/);
  if (draw) {
    const dText = cleanText(draw[1]).replace(/\s*올림픽회관.*$/, '');
    if (dText) noteParts.push(`대표자회의·추첨 ${dText}`);
  }

  if (!duration) return null;
  return {
    noticeId: id,
    name,
    ...duration,
    place: place || '장소 미정',
    deadline: deadlineLabel || undefined,
    deadlineIso: deadlineIso || undefined,
    note: noteParts.join(' · ') || undefined,
    url: `${KJA_BASE}/News/Notice/view.asp?i1=${id}&i2=1`,
  };
}

async function syncKja(today, log) {
  const sources = [];
  const events = [];

  // (a) 연도별 대회일정 — 올해와 다음 해
  const year = Number(today.slice(0, 4));
  const years = [year, year + 1];
  const scheduleEvents = [];
  try {
    for (const y of years) {
      const html = await fetchText(`${KJA_BASE}/Match/Country/ajax/MatchList.asp`, {
        method: 'POST',
        body: new URLSearchParams({
          GameYear: String(y),
          SportsGb: 'judo',
          GameTitleIDX: '',
          typeId: 'schedule',
          HostCode: '',
          PageSize: '',
          PageSeq: '',
        }).toString(),
      });
      const parsed = parseKjaScheduleHtml(html).filter((e) => e.end >= today);
      scheduleEvents.push(...parsed);
      log(`  KJA schedule ${y}: ${parsed.length} upcoming`);
    }
    sources.push({
      id: 'kja-schedule',
      name: '대한유도회 대회일정',
      url: `${KJA_BASE}/Match/Country/schedule.asp`,
      status: 'ok',
      count: scheduleEvents.length,
      fetchedAt: new Date().toISOString(),
      note: `${years.join('·')}년 등록 대회 중 예정 ${scheduleEvents.length}건 (POST ajax/MatchList.asp 파싱)`,
    });
  } catch (err) {
    sources.push(makeErrorSource('kja-schedule', '대한유도회 대회일정', `${KJA_BASE}/Match/Country/schedule.asp`, err));
  }

  // (b) 공지사항 — 참가신청 안내 공지
  let noticeEvents = [];
  let noticeRowsAll = 0;
  try {
    const page1 = await fetchText(`${KJA_BASE}/News/Notice/list.asp`);
    const page2 = await fetchText(`${KJA_BASE}/News/Notice/list.asp`, {
      method: 'POST',
      body: new URLSearchParams({ i2: '2', i3: '', i4: 'S', i5: '' }).toString(),
    });
    const rows = [...parseKjaNoticeRows(page1), ...parseKjaNoticeRows(page2)].filter(
      (r, i, arr) => arr.findIndex((x) => x.id === r.id) === i,
    );
    noticeRowsAll = rows.length;
    const regRows = rows.filter(
      (r) => /참가\s*신청/.test(r.title) && !/추첨\s*결과|경기\s*결과/.test(r.title),
    );
    noticeEvents = await mapLimit(regRows, 3, async (row) => {
      try {
        const detailHtml = await fetchText(`${KJA_BASE}/News/Notice/view.asp`, {
          method: 'POST',
          body: new URLSearchParams({ i1: row.id, i2: row.page || '1' }).toString(),
        });
        const parsed = parseKjaNoticeDetail(cleanText(detailHtml), row.id);
        if (!parsed) return null;
        if (parsed.name) parsed.name = parsed.name.replace(/\s*참가\s*신청\s*안내\s*$/, '').trim();
        if (parsed.end < today) return null;
        return parsed;
      } catch (err) {
        log(`  KJA notice ${row.id} 상세 실패: ${err.message}`);
        return null;
      }
    });
    noticeEvents = noticeEvents.filter(Boolean);
    sources.push({
      id: 'kja-notices',
      name: '대한유도회 공지(참가신청)',
      url: `${KJA_BASE}/News/Notice/list.asp`,
      status: 'ok',
      count: noticeEvents.length,
      fetchedAt: new Date().toISOString(),
      note: `최신 공지 ${rows.length}건 중 참가신청 안내 ${noticeEvents.length}건 상세 파싱`,
    });
  } catch (err) {
    sources.push(makeErrorSource('kja-notices', '대한유도회 공지(참가신청)', `${KJA_BASE}/News/Notice/list.asp`, err));
  }

  // (c) 대회일정 + 공지 병합
  const byKey = new Map();
  for (const e of scheduleEvents) {
    const key = dedupeKey(e);
    byKey.set(key, {
      id: stableId('kja', e.name, e.start),
      name: e.name,
      start: e.start,
      end: e.end,
      place: e.place,
      region: regionFromKjaPlace(e.place),
      category: /생활체육/.test(e.name) ? 'lifestyle' : 'domestic',
      scope: 'national',
      kind: /생활체육/.test(e.name) ? '생활체육 · 전국' : '전국대회',
      organizer: e.organizer,
      url: e.url,
      urlLabel: '대한유도회 대회일정',
      verifiedAt: today,
      sourceId: 'kja-schedule',
      sourceName: '대한유도회',
    });
  }
  for (const n of noticeEvents) {
    const key = dedupeKey(n);
    const existing = byKey.get(key);
    if (existing) {
      existing.url = n.url;
      existing.urlLabel = '대한유도회 공지';
      if (n.deadline) existing.deadline = n.deadline;
      if (n.note) existing.note = n.note;
      if (n.place && n.place !== '장소 미정') existing.place = n.place;
    } else {
      byKey.set(key, {
        id: stableId('kja', n.name, n.start),
        name: n.name,
        start: n.start,
        end: n.end,
        place: n.place,
        region: regionFromKjaPlace(n.place),
        category: /생활체육/.test(n.name) ? 'lifestyle' : 'domestic',
        scope: 'national',
        kind: /생활체육/.test(n.name) ? '생활체육 · 전국' : '전국대회',
        organizer: '대한유도회',
        deadline: n.deadline,
        note: n.note,
        url: n.url,
        urlLabel: '대한유도회 공지',
        verifiedAt: today,
        sourceId: 'kja-notices',
        sourceName: '대한유도회',
      });
    }
  }
  events.push(...byKey.values());
  return { events, sources };
}

function regionFromKjaPlace(place) {
  const p = String(place ?? '').trim();
  const regions = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
  for (const r of regions) {
    if (p.includes(r)) return p;
  }
  return undefined;
}

// ───────────────────────────── 2. 유술가들 ─────────────────────────────

function parseYusulgaRegionPage(html) {
  const upcoming = [];
  for (const m of html.matchAll(/<article class="ed-card[^"]*"([^>]*)>([\s\S]*?)<\/article>/g)) {
    const attrs = m[1];
    const body = m[2];
    const slug = attrs.match(/data-slug="([^"]+)"/)?.[1];
    const region = attrs.match(/data-region="([^"]*)"/)?.[1] ?? '';
    const ym = attrs.match(/data-ym="([^"]*)"/)?.[1] ?? '';
    const title = cleanText(body.match(/<h3 class="ed-card__title">[\s\S]*?<a[^>]*>(.*?)<\/a>/)?.[1] ?? '');
    const when = cleanText(body.match(/<span class="ed-card__when">(.*?)<\/span>/)?.[1] ?? '');
    const where = cleanText(body.match(/<span class="ed-card__where">(.*?)<\/span>/)?.[1] ?? '');
    const foot = cleanText(body.match(/<div class="ed-card__foot">[\s\S]*?<span>(.*?)<\/span>/)?.[1] ?? '');
    const closed = /is-closed/.test(attrs) || /접수 마감/.test(body);
    if (!slug || !title) continue;
    upcoming.push({
      slug,
      url: `${YUSULGA_BASE}/tournaments/${slug}`,
      title,
      region,
      ym,
      when,
      where,
      foot,
      closed,
    });
  }

  const past = [];
  const yearBlocks = html.split(/<div class="th-year">/).slice(1);
  for (const block of yearBlocks) {
    const year = Number(block.match(/<h3 class="th-year__h">\s*<span>\s*(\d{4})년/)?.[1] ?? 0);
    for (const m of block.matchAll(
      /<a class="th-row" href="([^"]+)">\s*<span class="th-row__date">([^<]+)<\/span>\s*<span class="th-row__title">([^<]+)<\/span>\s*<span class="th-row__place">([^<]+)<\/span>/g,
    )) {
      const href = m[1];
      const dateText = cleanText(m[2]); // 11.28 (토)
      const title = cleanText(m[3]);
      const placeText = cleanText(m[4]);
      const dm = dateText.match(/(\d{1,2})\.(\d{1,2})/);
      if (!dm || !year) continue;
      const [place, city] = placeText.split(/\s*·\s*/);
      past.push({
        slug: href.replace(/^.*\/tournaments\//, ''),
        url: href.startsWith('http') ? href : `${YUSULGA_BASE}${href}`,
        title,
        start: isoDate(year, Number(dm[1]), Number(dm[2])),
        place: place ?? placeText,
        city: city ?? '',
      });
    }
  }
  return { upcoming, past };
}

function parseYusulgaDetail(html) {
  const ldBlocks = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)];
  let ev = null;
  for (const m of ldBlocks) {
    try {
      const obj = JSON.parse(m[1]);
      if (obj && obj['@type'] === 'SportsEvent') ev = obj;
    } catch {
      /* ignore */
    }
  }
  const text = cleanText(html);
  const start = ev?.startDate?.slice(0, 10) ?? '';
  const locName = cleanText(ev?.location?.name ?? '');
  const locality = cleanText(ev?.location?.address?.addressLocality ?? '');
  const desc = cleanText(ev?.description ?? '');
  const deadline = text.match(/접수마감\s*(\d{4})\.(\d{2})\.(\d{2})/);
  const deadlineIso = deadline ? `${deadline[1]}-${deadline[2]}-${deadline[3]}` : '';
  const host = text.match(/주최\s+(.+?)\s+종목\s+유도/)?.[1] ?? '';
  const fee = text.match(/참가비\s+(.+?)\s+(?:이 대회|접수마감|기본 정보)/)?.[1] ?? '';
  // 상세 상단 날짜 표기: "2026.10.31 (토)" 또는 "2026.12.12 (토)–12.13 (일)"
  const heroDate = text.match(
    /(\d{4})\.\s?(\d{2})\.\s?(\d{2})\s*\([^)]+\)(?:\s*[–~-]\s*(?:(\d{4})\.\s?)?(?:(\d{2})\.\s?)?(\d{2})\s*\([^)]+\))?/,
  );
  let end = start;
  if (heroDate && heroDate[6] && start) {
    const ey = heroDate[4] ? Number(heroDate[4]) : Number(heroDate[1]);
    const em = heroDate[5] ? Number(heroDate[5]) : Number(heroDate[2]);
    const ed = Number(heroDate[6]);
    const candidate = isoDate(ey, em, ed);
    if (/^\d{4}-\d{2}-\d{2}$/.test(candidate) && candidate >= start) end = candidate;
  }
  return {
    ldName: cleanText(ev?.name ?? ''),
    start,
    end,
    locName,
    locality,
    desc,
    deadlineIso,
    host,
    fee,
    canonicalUrl: ev?.url ?? '',
  };
}

function gyeonggiCityFrom(locality, fallbackCity) {
  const city = cleanText(locality).replace(/^경기\s*/, '').replace(/\s+/g, ' ').trim();
  return city || cleanText(fallbackCity) || '경기';
}

function participationFromDesc(desc) {
  const d = cleanText(desc);
  if (/모두\s*생활체육부/.test(d)) {
    const paren = d.match(/생활체육부[^\d(]*\(([^)]+)\)/)?.[1];
    return paren ? `생활체육부 (${paren})` : '생활체육부';
  }
  if (/대부분이?\s*생활체육부/.test(d)) return '대부분 생활체육부 (세부 종별은 요강 확인)';
  if (/대학\s*유도\s*동아리/.test(d)) return '대학 유도 동아리 아마추어';
  if (/아마추어/.test(d)) return '생활체육 · 아마추어/동호회';
  return '';
}

function isGyeonggiMunicipal(title) {
  return !/전국|대학동아리|대학연맹/.test(title);
}

async function buildYusulgaEvent(item, detail, today, scope) {
  const base = item.title;
  const name = detail.ldName || base;
  const start = detail.start || item.start;
  if (!start) return null;
  const end = detail.end && detail.end >= start ? detail.end : start;
  const isGyeonggi = scope === 'gyeonggi';
  const desc = detail.desc;
  const participation = participationFromDesc(desc);
  const isLifestyle = /생활체육부|아마추어|동호인|동호회/.test(desc);
  const category = isGyeonggi
    ? isLifestyle
      ? 'lifestyle'
      : 'domestic'
    : /생활체육|동호인/.test(`${name} ${desc}`)
      ? 'lifestyle'
      : 'domestic';
  const city = isGyeonggi ? gyeonggiCityFrom(detail.locality, item.city) : '';
  const region = isGyeonggi ? `경기 ${city}` : item.region || undefined;
  const noteBits = [];
  if (desc) noteBits.push(desc);
  const deadlineLabel = detail.deadlineIso
    ? `접수 마감 ${detail.deadlineIso.replace(/-/g, '.')}${detail.deadlineIso < today ? ' (마감)' : ''}`
    : item.foot
      ? item.foot.replace(/^접수\s*마감\s*/, '접수 마감 ')
      : '';
  return {
    id: stableId(isGyeonggi ? 'yusulga-g' : 'yusulga', name, start),
    name,
    start,
    end,
    place: detail.locName || item.place || '장소 미정',
    region,
    category,
    scope,
    kind: isGyeonggi
      ? category === 'lifestyle'
        ? '경기도 시·군 · 생활체육'
        : '경기도 시·군 대회'
      : category === 'lifestyle'
        ? '생활체육'
        : '국내대회',
    organizer: detail.host || (isGyeonggi ? '시·군 유도회 (요강 미확인)' : '주최 측 공고'),
    deadline: deadlineLabel || undefined,
    participation: participation || undefined,
    note: noteBits.join(' ') || undefined,
    url: detail.canonicalUrl || item.url,
    urlLabel: '유술가들 대회 정보',
    verifiedAt: today,
    sourceId: isGyeonggi ? 'yusulga-gyeonggi' : 'yusulga-all',
    sourceName: '유술가들',
  };
}

async function syncYusulgaGyeonggi(today, log) {
  const url = YUSULGA_GYEONGGI;
  try {
    const html = await fetchText(url);
    const { upcoming, past } = parseYusulgaRegionPage(html);
    const cutoff = addDays(today, -GYEONGGI_PAST_WINDOW_DAYS);

    const upcomingItems = upcoming
      .filter((c) => c.region === '경기' && isGyeonggiMunicipal(c.title))
      .map((c) => {
        const ym = c.ym || '';
        const wm = c.when.match(/(\d{1,2})\.(\d{1,2})/);
        let start = '';
        if (ym && wm) start = isoDate(Number(ym.slice(0, 4)), Number(wm[1]), Number(wm[2]));
        return { ...c, start, city: '' };
      })
      .filter((c) => c.start && c.start >= today);

    const pastItems = past
      .filter((p) => isGyeonggiMunicipal(p.title) && p.start >= cutoff && p.start < today)
      .map((p) => ({ ...p, region: '경기' }));

    const items = [...upcomingItems, ...pastItems];
    log(`  yusulga gyeonggi: upcoming ${upcomingItems.length}, past ${pastItems.length}`);

    const events = [];
    await mapLimit(items, 3, async (item) => {
      try {
        const detailHtml = await fetchText(item.url);
        const detail = parseYusulgaDetail(detailHtml);
        const ev = await buildYusulgaEvent(item, detail, today, 'gyeonggi');
        if (ev && ev.end >= cutoff) events.push(ev);
      } catch (err) {
        log(`  yusulga detail 실패 ${item.slug}: ${err.message}`);
      }
    });
    events.sort((a, b) => a.start.localeCompare(b.start));

    return {
      events,
      source: {
        id: 'yusulga-gyeonggi',
        name: '유술가들 — 경기도 유도 대회',
        url,
        status: events.length === items.length ? 'ok' : items.length > 0 ? 'degraded' : 'ok',
        count: events.length,
        fetchedAt: new Date().toISOString(),
        note: `다가오는 ${upcomingItems.length}건 · 최근 지난 대회 ${pastItems.length}건 상세 확인 (경기도 시·군 대회만)`,
      },
    };
  } catch (err) {
    return { events: null, source: makeErrorSource('yusulga-gyeonggi', '유술가들 — 경기도 유도 대회', url, err) };
  }
}

async function syncYusulgaAll(today, log) {
  const url = YUSULGA_ALL;
  try {
    const html = await fetchText(url);
    const { upcoming } = parseYusulgaRegionPage(html);
    // 전국(경기도 제외) 다가오는 대회 — 카드 위치 글자에서 시작일을 추정한다
    const items = [];
    for (const c of upcoming) {
      if (c.region === '경기') continue;
      const wm = c.when.match(/(\d{1,2})\.(\d{1,2})/);
      const ym = c.ym;
      if (!wm) continue;
      let y = ym ? Number(ym.slice(0, 4)) : Number(today.slice(0, 4));
      let start = isoDate(y, Number(wm[1]), Number(wm[2]));
      if (!ym && start < today) start = isoDate(y + 1, Number(wm[1]), Number(wm[2]));
      if (start < today) continue;
      items.push({ ...c, start, city: '' });
    }
    const limited = items.slice(0, 20);
    log(`  yusulga all: upcoming(non-gyeonggi) ${limited.length}`);
    const events = [];
    await mapLimit(limited, 3, async (item) => {
      try {
        const detailHtml = await fetchText(item.url);
        const detail = parseYusulgaDetail(detailHtml);
        const ev = await buildYusulgaEvent(item, detail, today, 'national');
        if (ev) events.push(ev);
      } catch (err) {
        log(`  yusulga all detail 실패 ${item.slug}: ${err.message}`);
      }
    });
    return {
      events,
      source: {
        id: 'yusulga-all',
        name: '유술가들 — 전국 유도 대회',
        url,
        status: 'ok',
        count: events.length,
        fetchedAt: new Date().toISOString(),
        note: `다가오는 대회 ${upcoming.length}건 중 경기도 제외 ${limited.length}건 상세 확인`,
      },
    };
  } catch (err) {
    return { events: null, source: makeErrorSource('yusulga-all', '유술가들 — 전국 유도 대회', url, err) };
  }
}

// ───────────────────────────── 3. 유도왕닷컴 (경기도) ─────────────────────────────

function parseJudowangFacts(html) {
  const facts = {};
  for (const m of html.matchAll(/<dt>([^<]+)<\/dt>\s*<dd>([^<]*)<\/dd>/g)) {
    facts[cleanText(m[1])] = cleanText(m[2]);
  }
  const official = html.match(
    /<a[^>]+class="[^"]*jwe-button[^"]*"[^>]*href="([^"]+)"[^>]*>\s*공식\s*공지/,
  )?.[1];
  const articleText = cleanText(
    html.slice(html.indexOf('jw-news-article'), html.indexOf('jw-news-article') + 12000),
  );
  return {
    dateText: facts['대회일'] ?? '',
    place: facts['장소'] ?? '',
    target: facts['참가 대상'] ?? '',
    deadline: facts['접수 기한'] ?? '',
    verifiedAt: facts['자료 확인일'] ?? '',
    officialUrl: official ? official.replace(/&amp;/g, '&') : '',
    articleText,
  };
}

function parseJudowangRange(text) {
  // 2026.12.12–12.13 / 2026.12.11 / 2026.12.12-2027.01.02
  const t = cleanText(text).replace(/\s/g, '');
  const m = t.match(/^(\d{4})\.(\d{1,2})\.(\d{1,2})(?:[–~-](?:(\d{4})\.)?(?:(\d{1,2})\.)?(\d{1,2}))?/);
  if (!m) return null;
  const sy = Number(m[1]);
  const sm = Number(m[2]);
  const sd = Number(m[3]);
  const start = isoDate(sy, sm, sd);
  if (!m[6]) return { start, end: start };
  const ey = m[4] ? Number(m[4]) : sy;
  const em = m[5] ? Number(m[5]) : sm;
  const ed = Number(m[6]);
  return { start, end: isoDate(ey < sy ? ey + 1 : ey, em, ed) };
}

async function syncJudowangGyeonggi(today, log) {
  const url = 'https://judowang.com/category/judo-calendar/';
  try {
    const json = await fetchJson(JUDOWANG_REST);
    const posts = Array.isArray(json) ? json : [];
    const after = addDays(today, -GYEONGGI_PAST_WINDOW_DAYS);
    const gyeonggiPosts = posts.filter((p) => {
      const title = cleanText(p.title?.rendered ?? '');
      const date = (p.date ?? '').slice(0, 10);
      const isGyeonggiTitle =
        /경기도|경기\s*(?:지사배|회장배|협회장기)|수원|과천|성남|고양|김포|하남|시흥|화성|용인|안양|부천/.test(title) &&
        !/경기일정|체급별 경기|경기 안내/.test(title);
      return date >= after && /유도/.test(title) && isGyeonggiTitle;
    });
    log(`  judowang gyeonggi posts: ${gyeonggiPosts.length}`);
    const events = [];
    await mapLimit(gyeonggiPosts, 3, async (p) => {
      try {
        const html = await fetchText(p.link);
        const f = parseJudowangFacts(html);
        const range = parseJudowangRange(f.dateText);
        if (!range || range.end < after) return;
        const title = cleanText(p.title?.rendered ?? '').split(/[,，]/)[0].trim();
        const isSelection = /선발전|평가전/.test(`${title} ${f.articleText}`);
        const participation = isSelection
          ? '학생 선발전 (제56회 전국소년체육대회 1차 평가전 겸)'
          : f.target
            ? `${f.target} (부별 참가 자격·등록 기준은 주최 측 요강 확인 필요)`
            : '요강 확인 필요';
        events.push({
          id: `judowang-${p.slug}`,
          name: title,
          start: range.start,
          end: range.end,
          place: f.place || '경기도유도회관',
          region: '경기 수원',
          category: 'domestic',
          scope: 'gyeonggi',
          kind: isSelection ? '경기도 · 학생 선발전' : '경기도 대회',
          organizer: '경기도유도회',
          deadline: f.deadline ? `접수 마감 ${f.deadline.replace(/-/g, '.')}${f.deadline < today ? ' (마감)' : ''}` : undefined,
          participation,
          note: isSelection
            ? '제56회 전국소년체육대회 1차 평가전을 겸합니다. 누구나 참가하는 생활체육대회가 아닙니다.'
            : '스포츠다이어리 대회 상세 등록 기준. 부별 참가 자격은 주최 측 최종 요강 확인이 필요합니다.',
          url: f.officialUrl || p.link,
          urlLabel: f.officialUrl ? '공식 공지·대회요강 (스포츠다이어리)' : '유도왕닷컴 안내',
          extraLinks: [{ label: '유도왕닷컴 안내', url: p.link }],
          verifiedAt: f.verifiedAt || today,
          sourceId: 'judowang-gyeonggi',
          sourceName: '유도왕닷컴',
        });
      } catch (err) {
        log(`  judowang ${p.slug} 실패: ${err.message}`);
      }
    });
    events.sort((a, b) => a.start.localeCompare(b.start));
    return {
      events,
      source: {
        id: 'judowang-gyeonggi',
        name: '유도왕닷컴 — 경기도 대회 정리',
        url,
        status: 'ok',
        count: events.length,
        fetchedAt: new Date().toISOString(),
        note: `WP REST 경기일정 글 ${posts.length}건 중 경기도 유도대회 ${events.length}건 파싱`,
      },
    };
  } catch (err) {
    return { events: null, source: makeErrorSource('judowang-gyeonggi', '유도왕닷컴 — 경기도 대회 정리', url, err) };
  }
}

// ───────────────────────────── 4. 스포츠다이어리 ─────────────────────────────

/** "2026년 11월 30일 (월) ~ 12월 04일 (금) (5일간)" → { start, end } */
export function parseKoreanRange(text) {
  const [a, b = ''] = String(text ?? '').split('~');
  const s = a.match(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일/);
  if (!s) return null;
  const start = isoDate(Number(s[1]), Number(s[2]), Number(s[3]));
  const e = b.match(/(?:(\d{4})년\s*)?(?:(\d{1,2})월\s*)?(\d{1,2})일/);
  if (!e) return { start, end: start };
  let end = isoDate(Number(e[1] ?? s[1]), Number(e[2] ?? s[2]), Number(e[3]));
  // 연도 없이 해를 넘기는 기간 (12월 30일 ~ 01월 02일)
  if (end < start && !e[1]) end = isoDate(Number(s[1]) + 1, Number(e[2] ?? s[2]), Number(e[3]));
  return { start, end: end >= start ? end : start };
}

/** 대회 상세 팝업(select/institute_select.asp) → 이름·장소·기간·참가신청 기간 */
export function parseSportsDiaryDetail(html) {
  const pick = (re) => cleanText(html.match(re)?.[1] ?? '');
  return {
    name: pick(/<h2>([\s\S]*?)<\/h2>/),
    place: pick(/<dt class="place">[\s\S]*?<dd>([\s\S]*?)<\/dd>/),
    term: parseKoreanRange(pick(/<dt class="term">[\s\S]*?<dd>([\s\S]*?)<\/dd>/)),
    request: parseKoreanRange(pick(/<dt class="request">[\s\S]*?<dd>([\s\S]*?)<\/dd>/)),
  };
}

/** 월별 달력 JSON 항목(+상세) → 앱 이벤트. 달력의 end 는 다음 날(배타)이라 상세 기간을 우선한다. */
export function buildSportsDiaryEvent(item, detail, today) {
  const name = cleanText(detail?.name || item.title);
  const start = detail?.term?.start ?? item.start;
  const calEnd = item.end > item.start ? addDays(item.end, -1) : item.start;
  const end = detail?.term?.end ?? calEnd;
  if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(start ?? '') || !(end >= start)) return null;
  const isGyeonggi = GYEONGGI_NAME.test(name) && !/전국/.test(name);
  const isLifestyle = item.EnterType === 'A' || /생활체육|동호인|동호회/.test(name);
  // 체전 선발전·평가대회는 시·도 단위 행사라 전국대회로 올리지 않는다
  const isQualifier = /선발|평가|대비/.test(name);
  const host =
    /전국체육대회|소년체육대회/.test(name) && !isQualifier ? '대한체육회' : (SD_HOSTS[item.color] ?? '주최 측 공고');
  const isLocal = item.color === SD_LOCAL_COLOR && !(/전국/.test(name) && !isQualifier);
  const scale = isGyeonggi ? '경기도 시·군' : isLocal ? '시·도 대회' : '전국대회';
  const req = detail?.request;
  const dot = (iso) => iso.replace(/-/g, '.');
  return {
    id: `sd-${item.id}`,
    name,
    start,
    end,
    place: detail?.place || '장소 미정',
    category: isLifestyle ? 'lifestyle' : 'domestic',
    scope: isGyeonggi ? 'gyeonggi' : 'national',
    kind: isLifestyle ? `${scale} · 생활체육` : scale,
    organizer: host,
    deadline: req ? `참가신청 ${dot(req.start)} ~ ${dot(req.end)}${req.end < today ? ' (마감)' : ''}` : undefined,
    url: `${SD_PAGE}?SearchDate=${start}`,
    urlLabel: '스포츠다이어리 대회 일정',
    verifiedAt: today,
    sourceId: 'sportsdiary',
    sourceName: '스포츠다이어리',
  };
}

async function syncSportsDiary(today, log) {
  const name = '스포츠다이어리 — 대한유도회·연맹·시도 대회';
  try {
    const [y, m] = today.split('-').map(Number);
    const months = [];
    for (let i = -SD_MONTHS_BACK; i <= SD_MONTHS_AHEAD; i += 1) {
      const d = new Date(Date.UTC(y, m - 1 + i, 1));
      months.push(`${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}`);
    }
    const post = (path_, body) => fetchText(`${SD_BASE}/${path_}`, { method: 'POST', body, headers: { referer: SD_PAGE } });
    const lists = await mapLimit(months, 3, async (month) => {
      const text = (await post('Result/institute-search_json.asp', `GameYear=${month.slice(0, 4)}&match_month=${month}&EnterType=`)).trim();
      // 일정이 없는 달은 "]" 만 돌려준다
      return text.startsWith('[') ? JSON.parse(text) : [];
    });
    const byId = new Map();
    for (const item of lists.flat()) if (item?.id && item.title && item.start) byId.set(String(item.id), item);
    const gyeonggiCut = addDays(today, -GYEONGGI_PAST_WINDOW_DAYS);
    const nationalCut = addDays(today, -NATIONAL_PAST_WINDOW_DAYS);
    const wanted = [...byId.values()].filter((item) => {
      const cut = GYEONGGI_NAME.test(item.title) && !/전국/.test(item.title) ? gyeonggiCut : nationalCut;
      return (item.end || item.start) >= cut;
    });
    let detailFails = 0;
    const events = (
      await mapLimit(wanted, 4, async (item) => {
        let detail = null;
        try {
          detail = parseSportsDiaryDetail(
            await post('select/institute_select.asp', `GameTitleIDX=${item.id}&Crs_color=${encodeURIComponent(item.color ?? '')}`),
          );
        } catch {
          detailFails += 1;
        }
        return buildSportsDiaryEvent(item, detail, today);
      })
    ).filter(Boolean);
    log(`  sportsdiary: ${months.length}개월 달력 ${byId.size}건 → ${events.length}건 (상세 실패 ${detailFails})`);
    return {
      events,
      source: {
        id: 'sportsdiary',
        name,
        url: SD_PAGE,
        status: 'ok',
        count: events.length,
        fetchedAt: new Date().toISOString(),
        note: `${months[0]}~${months.at(-1)} 달력 ${byId.size}건 중 예정·최근 ${events.length}건 상세 확인${detailFails ? ` (상세 실패 ${detailFails}건은 달력 날짜만)` : ''}`,
      },
    };
  } catch (err) {
    return { events: null, source: makeErrorSource('sportsdiary', name, SD_PAGE, err) };
  }
}

// ───────────────────────────── 5. 구글 뉴스 (대회 소식) ─────────────────────────────

const NEWS_TITLE_OK = /유도/;
const NEWS_TITLE_EVENT = /대회|선수권|체전|그랜드슬램|그랑프리|마스터스|컵|장배|장기/;
const NEWS_TITLE_NOISE = /미사일|유도탄|유도등|분만|유도제|유도선|유도무기|유도장치|자기유도|전자기/;

/** 구글 뉴스 RSS → [{ title, source, url, publishedAt }] (유도 대회 관련 제목만) */
export function parseNewsRss(xml) {
  const items = [];
  for (const block of String(xml ?? '').match(/<item>[\s\S]*?<\/item>/g) ?? []) {
    const pick = (tag) => cleanText(block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? '');
    const source = pick('source');
    const rawTitle = pick('title');
    const title = source && rawTitle.endsWith(` - ${source}`) ? rawTitle.slice(0, -source.length - 3) : rawTitle;
    const url = pick('link');
    const date = new Date(pick('pubDate'));
    if (!title || !/^https?:\/\//.test(url) || Number.isNaN(date.getTime())) continue;
    if (!NEWS_TITLE_OK.test(title) || !NEWS_TITLE_EVENT.test(title) || NEWS_TITLE_NOISE.test(title)) continue;
    items.push({ title, source, url, publishedAt: date.toISOString() });
  }
  return items;
}

/** 최신순 정렬, 같은 기사(제목 앞부분 동일)는 하나만, 기간·개수 제한 */
export function pickNews(items, nowMs, max = NEWS_MAX) {
  const cut = nowMs - NEWS_WINDOW_DAYS * 86_400_000;
  const seen = new Set();
  const out = [];
  for (const it of [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))) {
    const key = normName(it.title).slice(0, 18);
    if (Date.parse(it.publishedAt) < cut || seen.has(key)) continue;
    seen.add(key);
    out.push(it);
    if (out.length >= max) break;
  }
  return out;
}

async function syncNews(now, log) {
  const url = `https://news.google.com/search?q=${encodeURIComponent(NEWS_QUERIES[0])}&hl=ko&gl=KR&ceid=KR:ko`;
  const name = '구글 뉴스 — 유도 대회 소식';
  try {
    let fails = 0;
    const lists = await mapLimit(NEWS_QUERIES, 2, async (q) => {
      try {
        return parseNewsRss(
          await fetchText(`https://news.google.com/rss/search?q=${encodeURIComponent(`${q} when:${NEWS_WINDOW_DAYS}d`)}&hl=ko&gl=KR&ceid=KR:ko`),
        );
      } catch {
        fails += 1;
        return [];
      }
    });
    if (fails === NEWS_QUERIES.length) throw new Error('모든 검색 RSS 요청 실패');
    const items = pickNews(lists.flat(), now.getTime());
    log(`  news: 검색 ${NEWS_QUERIES.length}개 → 기사 ${items.length}건`);
    return {
      items,
      source: {
        id: 'google-news',
        name,
        url,
        status: fails ? 'degraded' : 'ok',
        count: items.length,
        fetchedAt: new Date().toISOString(),
        note: `검색어 ${NEWS_QUERIES.length}개(${NEWS_QUERIES.join(' · ')}) 최근 ${NEWS_WINDOW_DAYS}일 기사 ${items.length}건 — 제목·링크만 수집${fails ? ` (검색 ${fails}개 실패)` : ''}`,
      },
    };
  } catch (err) {
    return { items: null, source: makeErrorSource('google-news', name, url, err) };
  }
}

// ───────────────────────────── 6. IJF ─────────────────────────────

function ijfKind(ev) {
  const name = ev.name ?? '';
  const rank = ev.rankGroup ?? '';
  if (/World University Games/i.test(name)) return '세계대학경기대회';
  if (rank === 'gs') return '그랜드슬램';
  if (rank === 'gp') return '그랑프리';
  if (rank === 'mas') return 'IJF 월드투어 · 마스터스';
  if (rank === 'wc') return /Junior/i.test(name) ? '세계주니어선수권' : '세계선수권';
  if (rank === 'cont_champ') {
    if (/Games/i.test(name)) return '종합경기대회';
    return /junior|cadet|u23/i.test(name) ? '대륙선수권 (청소년)' : '대륙선수권';
  }
  if (rank === 'cont_open') return '컨티넨탈 오픈';
  if (rank === 'cont_cup') return /cadet/i.test(name) ? '컨티넨탈컵 (카뎃)' : /junior/i.test(name) ? '컨티넨탈컵 (주니어)' : '컨티넨탈컵';
  if (rank === 'kata') return '카타 대회';
  return '국제대회';
}

/** 주요 대회 외에 함께 싣는 대회: 시니어 랭킹 포인트가 걸린 컨티넨탈 오픈 + 아시아에서 열리는 대회 (훈련캠프·단체전 제외) */
export function isExtraIjfEvent(ev) {
  const name = ev.name ?? '';
  if (ev.isTeams || /mixed\s*team|training\s*camp|\bO?TC\b|\bITC\b/i.test(name)) return false;
  return ev.rankGroup === 'cont_open' || ev.continentName === 'Asia';
}

function isMajorIjfEvent(ev) {
  const name = ev.name ?? '';
  const rank = ev.rankGroup ?? '';
  if (/mixed\s*team|\bteams\b/i.test(name) && !/Games/i.test(name)) return false;
  if (IJF_MAJOR_RANKS.has(rank)) {
    if (rank === 'cont_champ') {
      if (/\b(junior|youth|u23|kata|veterans?|ne-waza|cadet)\b/i.test(name)) return false;
      if (!/senior|games/i.test(name)) return false;
    }
    return true;
  }
  if (rank === 'oth' && /World University Games|Olympic Games|Youth Olympic/i.test(name)) return true;
  return false;
}

async function syncIjf(today, log) {
  const url = 'https://ijf.org/events';
  try {
    const data = await fetchJson(IJF_COMPETITIONS);
    const list = Array.isArray(data?.list) ? data.list : [];
    const upcoming = list.filter((e) => e.dateTo && e.dateTo.slice(0, 10) >= today);
    const major = upcoming.filter(isMajorIjfEvent);
    const picked = upcoming.filter((e) => isMajorIjfEvent(e) || isExtraIjfEvent(e));
    log(`  IJF competitions: total ${list.length}, upcoming ${upcoming.length}, major ${major.length}, picked ${picked.length}`);
    const events = picked
      .filter((e) => e.externalId || e.name)
      .map((e) => {
        const start = e.dateFrom.slice(0, 10);
        const end = e.dateTo.slice(0, 10);
        const id = `ijf-${e.externalId || hash6(normName(e.name))}`;
        const year = start.slice(0, 4);
        return {
          id,
          name: cleanText(e.name).replace(/\s+/g, ' '),
          start,
          end,
          place: `${cleanText(e.city) || '미정'} (${cleanText(e.countryName) || '국제'})`,
          category: 'international',
          scope: 'national',
          kind: ijfKind(e),
          organizer: 'IJF',
          url: e.externalId ? `https://ijf.org/events/${e.externalId}` : 'https://ijf.org/events',
          urlLabel: 'IJF 대회 페이지',
          extraLinks: [
            {
              label: year === '2026' ? 'IJF 2026 캘린더(PDF)' : 'IJF 2027 캘린더(PDF)',
              url: year === '2026' ? IJF_CALENDAR_2026 : IJF_CALENDAR_2027,
            },
          ],
          verifiedAt: today,
          sourceId: 'ijf-competitions',
          sourceName: 'IJF',
        };
      })
      .sort((a, b) => a.start.localeCompare(b.start));

    return {
      events,
      source: {
        id: 'ijf-competitions',
        name: 'IJF 대회 캘린더 (공식 API)',
        url,
        status: 'ok',
        count: events.length,
        fetchedAt: new Date().toISOString(),
        note: `API 전체 ${list.length}건 중 예정 ${upcoming.length}건 → 주요 국제대회 ${major.length}건 + 컨티넨탈 오픈·아시아 대회 ${events.length - major.length}건`,
      },
    };
  } catch (err) {
    return { events: null, source: makeErrorSource('ijf-competitions', 'IJF 대회 캘린더 (공식 API)', url, err) };
  }
}

async function checkRuleWatch(today) {
  const url = 'https://ijf.org/news';
  try {
    const data = await fetchJson(IJF_ARTICLES);
    const list = Array.isArray(data?.list) ? data.list : [];
    const pattern = /(rule|rules|refereeing|penalt|shido|yuko|score change|new rules)/i;
    const matches = list
      .filter((a) => pattern.test(`${a.title ?? ''} ${a.slug ?? ''} ${a.summary ?? ''}`))
      .slice(0, 5)
      .map((a) => ({
        title: cleanText(a.title ?? ''),
        url: `https://ijf.org/news/${a.slug}`,
        publishedAt: (a.publishedAt ?? '').slice(0, 10),
      }));
    return {
      id: 'ijf-rules-watch',
      name: 'IJF 규칙 관련 공지 감시',
      url,
      status: 'ok',
      count: matches.length,
      fetchedAt: new Date().toISOString(),
      note:
        matches.length > 0
          ? `최신 기사 ${list.length}건 중 규칙 관련 ${matches.length}건 발견 — 규칙 탭 반영 검토 필요`
          : `최신 기사 ${list.length}건 확인 — 새 규칙 개정 공지 없음 (2026 시즌 규칙 v21.01.2026 기준 유지)`,
    };
  } catch (err) {
    return makeErrorSource('ijf-rules-watch', 'IJF 규칙 관련 공지 감시', url, err);
  }
}

// ───────────────────────────── 7. 보조 소스 점검 ─────────────────────────────

async function checkGyeonggiSports() {
  const url = 'https://ggsports.or.kr/gg_sports_notice/notice_weeklyreport';
  try {
    const weekly = await fetchText(url);
    const text = cleanText(weekly);
    const hasJudo = text.includes('유도');
    const latest = text.match(/주간일정\((\d{4})\.(\d{1,2})\.(\d{1,2})/);
    const groupsHtml = await fetchText('https://ggsports.or.kr/gg_sports_group/sports_games/groups-status');
    const judoEntry = cleanText(groupsHtml).includes('유도');
    return {
      id: 'ggsports',
      name: '경기도체육회 (주간일정·종목단체)',
      url,
      status: 'ok',
      count: 0,
      fetchedAt: new Date().toISOString(),
      note: judoEntry
        ? `종목단체에 경기도유도회 등재 확인 · 주간일정 게시물은 ${latest ? `${latest[1]}.${latest[2]}.${latest[3]}` : '미확인'} 기준으로 최신이며 유도 일정 ${hasJudo ? '있음' : '없음'} (대회 일정 데이터로는 미사용)`
        : '종목단체 페이지에서 유도회 항목을 찾지 못함',
    };
  } catch (err) {
    return makeErrorSource('ggsports', '경기도체육회 (주간일정·종목단체)', url, err);
  }
}

async function checkSuwonJudo() {
  const url = 'http://suwonjudo.co.kr/36';
  try {
    const html = await fetchText(url);
    const titles = [...html.matchAll(/id="collapse_header_(\d+)"[\s\S]*?<span class="table-cell"[^>]*>\s*([^<]+?)\s*<\/span>/g)].map(
      (m) => cleanText(m[2]),
    );
    const unique = [...new Set(titles)].filter(Boolean);
    const has2027Tournament = unique.some((t) => /2027/.test(t) && /대회|접수|개최/.test(t));
    const hasScheduleNotice = unique.some((t) => /주요 일정|일정 안내/.test(t));
    return {
      id: 'suwonjudo',
      name: '수원시유도회 공지사항',
      url,
      status: 'ok',
      count: 0,
      fetchedAt: new Date().toISOString(),
      note: has2027Tournament
        ? `2027 대회 관련 공지 ${unique.filter((t) => /2027/.test(t) && /대회/.test(t)).length}건 감지 — 수동 확인 필요`
        : `공지 ${unique.length}건 확인 · ${hasScheduleNotice ? '2026 하반기~2027 상반기 일정 공지에 2027년 1월 중 선발 전지훈련만 있고 확정 대회 일정 없음' : '2027 대회 일정 공지 없음'}`,
      count: unique.length,
    };
  } catch (err) {
    return makeErrorSource('suwonjudo', '수원시유도회 공지사항', url, err);
  }
}

// ───────────────────────────── 8. 공식 출처 링크 점검 ─────────────────────────────

async function collectSourceUrls() {
  const urls = new Set([
    KJA_BASE + '/News/Notice/list.asp',
    KJA_BASE + '/Match/Country/schedule.asp',
    'https://ijf.org/',
    IJF_CALENDAR_2026,
    IJF_CALENDAR_2027,
    YUSULGA_GYEONGGI,
    YUSULGA_ALL,
    'https://judowang.com/category/judo-calendar/',
    'https://ggsports.or.kr/gg_sports_notice/notice_weeklyreport',
    'http://suwonjudo.co.kr/36',
  ]);
  for (const file of ['rules.ts', 'sources.ts']) {
    try {
      const text = await readFile(path.join(DATA_DIR, file), 'utf8');
      for (const m of text.matchAll(/https?:\/\/[^\s'"`]+/g)) {
        const u = m[0].replace(/[),;]+$/, '');
        if (/%20|%EA%B2%BD/.test(u)) continue; // 검색/지역 URL 제외
        urls.add(u);
      }
    } catch {
      /* ignore */
    }
  }
  return [...urls];
}

async function runLinkChecks(log) {
  const urls = await collectSourceUrls();
  const results = await mapLimit(urls, 4, async (url) => checkLink(url));
  const failed = results.filter((r) => !r.ok);
  log(`  link checks: ${results.length - failed.length}/${results.length} ok`);
  return {
    checkedAt: new Date().toISOString(),
    total: results.length,
    ok: results.length - failed.length,
    failed: failed.map((f) => ({ url: f.url, status: f.status, error: f.error })),
  };
}

// ───────────────────────────── 공통 실패 처리 · 병합 ─────────────────────────────

function makeErrorSource(id, name, url, err) {
  return {
    id,
    name,
    url,
    status: 'error',
    count: 0,
    fetchedAt: new Date().toISOString(),
    note: `수집 실패 — 직전 검증 데이터를 보존합니다: ${err instanceof Error ? err.message : String(err)}`,
  };
}

/** 먼저 온 출처를 기준으로 삼고, 같은 대회의 다른 출처는 빈 항목을 채우고 링크로 남긴다. */
export function mergeSyncedEvents(primary, secondary) {
  const merged = [];
  for (const e of [...primary, ...secondary]) {
    const base = merged.find((m) => isSameEvent(m, e));
    if (!base) {
      merged.push({ ...e });
      continue;
    }
    for (const field of ['deadline', 'participation', 'region', 'note']) {
      if (!base[field] && e[field]) base[field] = e[field];
    }
    if (/미정/.test(base.place) && e.place && !/미정/.test(e.place)) base.place = e.place;
    const links = base.extraLinks ?? [];
    if (e.url && e.url !== base.url && !links.some((l) => l.url === e.url) && links.length < 4) {
      base.extraLinks = [...links, { label: e.urlLabel, url: e.url }];
    }
  }
  // 같은 id 충돌 방지
  const ids = new Set();
  const out = [];
  for (const e of merged) {
    let id = e.id;
    if (ids.has(id)) id = `${id}-${hash6(id)}`;
    ids.add(id);
    out.push({ ...e, id });
  }
  return out.sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name));
}

function isJudoEventLike(e) {
  return (
    e &&
    typeof e.id === 'string' &&
    typeof e.name === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(e.start ?? '') &&
    /^\d{4}-\d{2}-\d{2}$/.test(e.end ?? '') &&
    e.start <= e.end
  );
}

async function loadPrevious() {
  try {
    const raw = JSON.parse(await readFile(OUT_EVENTS, 'utf8'));
    const events = Array.isArray(raw?.events) ? raw.events.filter(isJudoEventLike) : [];
    const meta = JSON.parse(await readFile(OUT_META, 'utf8'));
    let news = [];
    try {
      const rawNews = JSON.parse(await readFile(OUT_NEWS, 'utf8'));
      news = Array.isArray(rawNews?.items) ? rawNews.items : [];
    } catch {
      /* 첫 실행에는 파일이 없다 */
    }
    return { events, meta, news };
  } catch {
    return { events: [], meta: null, news: [] };
  }
}

function fallbackFromPrevious(prevEvents, sourceId) {
  return prevEvents.filter((e) => e.sourceId === sourceId);
}

// ───────────────────────────── 메인 ─────────────────────────────

async function main() {
  const now = new Date();
  const today = toKstDateString(now);
  const log = (msg) => console.log(msg);
  log(`[sync-judo-data] 시작 ${now.toISOString()} (KST ${today})`);

  const prev = await loadPrevious();
  const sources = [];
  let collected = [];

  const mergeResult = (result) => {
    const srcList = Array.isArray(result.sources) ? result.sources : result.source ? [result.source] : [];
    for (const s of srcList) sources.push(s);
    if (result.events === null) {
      for (const s of srcList) {
        const kept = fallbackFromPrevious(prev.events, s.id);
        if (kept.length > 0) {
          s.status = 'degraded';
          s.count = kept.length;
          s.note += ` (이전 데이터 ${kept.length}건 유지)`;
        }
        collected = collected.concat(kept);
      }
      return;
    }
    collected = collected.concat(result.events ?? []);
  };

  try {
    mergeResult(await syncKja(today, log));
  } catch (err) {
    log(`  KJA 예외: ${err.message}`);
  }
  try {
    mergeResult(await syncYusulgaGyeonggi(today, log));
  } catch (err) {
    log(`  yusulga gyeonggi 예외: ${err.message}`);
  }
  try {
    mergeResult(await syncYusulgaAll(today, log));
  } catch (err) {
    log(`  yusulga all 예외: ${err.message}`);
  }
  try {
    mergeResult(await syncJudowangGyeonggi(today, log));
  } catch (err) {
    log(`  judowang 예외: ${err.message}`);
  }
  try {
    mergeResult(await syncSportsDiary(today, log));
  } catch (err) {
    log(`  sportsdiary 예외: ${err.message}`);
  }
  try {
    mergeResult(await syncIjf(today, log));
  } catch (err) {
    log(`  IJF 예외: ${err.message}`);
  }

  // 실패한 소스가 있는데 직전 데이터도 없으면 상태만 기록
  if (sources.length === 0) {
    throw new Error('모든 소스 수집 실패 — 기존 데이터를 유지합니다.');
  }

  // 대회 소식: 실패하면 직전 기사 목록을 그대로 둔다
  const news = await syncNews(now, log);
  if (news.items === null && prev.news.length > 0) {
    news.source.status = 'degraded';
    news.source.count = prev.news.length;
    news.source.note += ` (이전 기사 ${prev.news.length}건 유지)`;
  }
  const newsItems = news.items ?? prev.news;
  sources.push(news.source);

  const ruleWatchSource = await checkRuleWatch(today);
  const ggsportsSource = await checkGyeonggiSports();
  const suwonSource = await checkSuwonJudo();
  sources.push(ruleWatchSource, ggsportsSource, suwonSource);

  const linkChecks = await runLinkChecks(log);

  const events = mergeSyncedEvents(collected, []);
  // 기존 검증 데이터 보존: 이번에 하나도 못 얻었으면 직전 이벤트 유지
  let finalEvents = events;
  if (finalEvents.length === 0 && prev.events.length > 0) {
    log('  수집 결과 0건 — 직전 검증 데이터를 보존합니다.');
    finalEvents = prev.events;
  }

  const totals = {
    events: finalEvents.length,
    gyeonggi: finalEvents.filter((e) => e.scope === 'gyeonggi').length,
    national: finalEvents.filter((e) => e.scope !== 'gyeonggi').length,
    international: finalEvents.filter((e) => e.category === 'international').length,
    upcoming: finalEvents.filter((e) => e.end >= today).length,
    past: finalEvents.filter((e) => e.end < today).length,
  };

  const outEvents = { syncedAt: now.toISOString(), syncedDateKst: today, events: finalEvents };
  const outMeta = {
    lastSyncedAt: now.toISOString(),
    lastSyncedDateKst: today,
    sources,
    ruleWatch: {
      checkedAt: ruleWatchSource.fetchedAt,
      status: ruleWatchSource.status,
      items: [],
    },
    linkChecks,
    totals,
  };

  await writeFile(OUT_EVENTS, `${JSON.stringify(outEvents, null, 2)}\n`, 'utf8');
  await writeFile(OUT_META, `${JSON.stringify(outMeta, null, 2)}\n`, 'utf8');
  await writeFile(OUT_NEWS, `${JSON.stringify({ syncedAt: now.toISOString(), items: newsItems }, null, 2)}\n`, 'utf8');

  log(`[sync-judo-data] 완료 — 이벤트 ${totals.events}건 (경기도 ${totals.gyeonggi}, 전국·국제 ${totals.national}, 예정 ${totals.upcoming}, 지난 ${totals.past})`);
  for (const s of sources) log(`  - ${s.id}: ${s.status} · ${s.count}건 · ${s.note}`);
  log(`  - linkChecks: ${linkChecks.ok}/${linkChecks.total} ok`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error('[sync-judo-data] 치명적 오류:', err);
    process.exitCode = 1;
  });
}
