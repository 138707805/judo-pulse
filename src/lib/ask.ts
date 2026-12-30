/**
 * 질문하기(Q&A) 공용 로직 — 프론트엔드와 Cloudflare Pages Function(functions/api/ask.ts)이 함께 쓴다.
 * React·DOM 에 의존하지 않는다 (Workers 런타임에서도 그대로 번들됨).
 */
import type { JudoEvent, RuleChange, SourceLink } from '../types';
import { EVENTS, SCOPE_LABEL, CATEGORY_LABEL } from '../data/events';
import { CORE_RULE_IDS, RULES, RULE_CATEGORY_LABEL, RULES_VERIFIED_AT } from '../data/rules';
import { JUDO_GUIDE, matchGuide } from '../data/judo-guide';
import { deadlineText, formatEventDate, getDday } from './dday';

export const MAX_QUESTION_LENGTH = 300;

export const SUGGESTED_QUESTIONS = [
  '업어치기 잘하는 법 알려줘',
  '유도 띠(급·단)는 어떻게 올라가?',
  '이번 달 경기도 생활체육 대회 뭐 있어?',
  '최근 바뀐 IJF 반칙/지도 기준 알려줘',
  '유도 체급은 어떻게 나뉘어?',
  '시합 전 체중 관리 팁',
];

export type AskMode = 'ai' | 'fallback';

export interface AskAnswer {
  answer: string;
  mode: AskMode;
  sources: SourceLink[];
}

export type QuestionCheck = { ok: true; question: string } | { ok: false; error: string };

export function validateQuestion(raw: unknown): QuestionCheck {
  if (typeof raw !== 'string' || !raw.trim()) return { ok: false, error: '질문을 입력해 주세요.' };
  const question = raw.replace(/\s+/g, ' ').trim();
  if (question.length > MAX_QUESTION_LENGTH) {
    return { ok: false, error: `질문은 ${MAX_QUESTION_LENGTH}자 이내로 적어 주세요.` };
  }
  return { ok: true, question };
}

/** 이어 묻기용 직전 대화 한 차례 */
export interface AskTurn {
  question: string;
  answer: string;
}

export const MAX_HISTORY_TURNS = 2;
const MAX_HISTORY_ANSWER_LENGTH = 600;

/** 클라이언트가 보낸 직전 대화 — 믿을 수 없는 값이라 형식을 확인하고 개수·길이를 제한한다 */
export function sanitizeHistory(raw: unknown): AskTurn[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-MAX_HISTORY_TURNS).flatMap((turn) => {
    const { question, answer } = (turn ?? {}) as { question?: unknown; answer?: unknown };
    const check = validateQuestion(question);
    if (!check.ok || typeof answer !== 'string' || !answer.trim()) return [];
    return [{ question: check.question, answer: answer.trim().slice(0, MAX_HISTORY_ANSWER_LENGTH) }];
  });
}

// ───────────── 질문 해석 (키워드 기반) ─────────────

const EVENT_HINT = /대회|일정|시합|언제|어디|접수|그랜드슬램|그랑프리|선수권|생활체육|경기도|시\s*·?\s*군|컵|챔피언십|국제|\d{1,2}\s*월|이번\s*달|다음\s*달/;
/** 유도 기본 지식 주제와 함께 나왔을 때도 대회 목록을 보여 줄 만큼 분명한 일정 낱말 ("시합 전 체중"·"언제 올림픽" 등은 제외) */
const STRONG_EVENT_HINT = /대회|일정|접수|그랜드슬램|그랑프리|선수권|생활체육|챔피언십|이번\s*달|다음\s*달|\d{1,2}\s*월/;
const RULE_HINT = /규칙|룰|반칙|지도|유효|절반|한판|잡기|그립|골든|머리|벨트|심판|벌칙|감점|시간\s*끌기|득점|점수|금지|ijf\s*규정|산카쿠/i;

const RULE_CATEGORY_HINTS: { re: RegExp; category: RuleChange['category'] }[] = [
  { re: /반칙|지도|벌칙|감점|금지|시간\s*끌기|소극/, category: 'penalty' },
  { re: /잡기|그립|벨트|깃/, category: 'grip' },
  { re: /유효|절반|한판|득점|점수/, category: 'score' },
  { re: /골든/, category: 'golden' },
];

const RULE_KEYWORDS = ['머리', '산카쿠', '다이빙', '시간 끌기', '굳히기', '오사에코미', '꺾기', '조르기', '무릎'];

/** 일정 매칭에서 무시하는 흔한 낱말 */
const GENERIC_WORDS = new Set([
  '대회', '일정', '유도', '이번', '다음', '경기도', '생활체육', '알려줘', '있어', '뭐', '언제', '어디',
  '국제', '전국', '최근', '대회는', '대회가', '대회를', '있나요', '알려주세요', '무슨', '어떤',
]);

interface EventFilter {
  month?: string; // YYYY-MM
  scope?: JudoEvent['scope'];
  category?: JudoEvent['category'];
}

function monthOf(today: string, offset: number): string {
  const [y, m] = today.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + offset, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function parseEventFilter(question: string, today: string): EventFilter {
  const f: EventFilter = {};
  if (/이번\s*달/.test(question)) f.month = monthOf(today, 0);
  else if (/다음\s*달/.test(question)) f.month = monthOf(today, 1);
  else {
    const m = question.match(/(\d{1,2})\s*월/);
    const mm = m ? Number(m[1]) : 0;
    if (mm >= 1 && mm <= 12) {
      const [y, cur] = today.split('-').map(Number);
      // 지난 달 숫자는 내년으로 본다 (12월에 "1월 대회" → 다음 해 1월)
      f.month = `${mm < cur ? y + 1 : y}-${String(mm).padStart(2, '0')}`;
    }
  }
  if (/경기도|시\s*·?\s*군/.test(question)) f.scope = 'gyeonggi';
  if (/생활체육/.test(question)) f.category = 'lifestyle';
  else if (/국제|그랜드슬램|그랑프리|세계|해외|월드/.test(question)) f.category = 'international';
  return f;
}

function applyFilter(events: JudoEvent[], f: EventFilter, today: string): JudoEvent[] {
  return events.filter((e) => {
    if (f.month) {
      if (!(e.start.slice(0, 7) <= f.month && f.month <= e.end.slice(0, 7))) return false;
    } else if (e.end < today) {
      return false; // 월을 말하지 않으면 다가오는 대회만
    }
    if (f.scope && (e.scope ?? 'national') !== f.scope) return false;
    if (f.category && e.category !== f.category) return false;
    return true;
  });
}

function questionTerms(question: string): string[] {
  return question
    .toLowerCase()
    .split(/[\s,.?!/·()]+/)
    .map((t) => (t.length > 2 ? t.replace(/(에서|은|는|이|가|을|를|에|의|도)$/, '') : t))
    .filter((t) => t.length >= 2 && !GENERIC_WORDS.has(t) && !/^\d+월$/.test(t));
}

function narrowByTerms(events: JudoEvent[], question: string): JudoEvent[] {
  const terms = questionTerms(question);
  if (terms.length === 0) return events;
  const hit = events.filter((e) => {
    const hay = [e.name, e.place, e.region, e.organizer, e.kind].join(' ').toLowerCase();
    return terms.some((t) => hay.includes(t));
  });
  return hit.length > 0 ? hit : events;
}

export interface EventMatch {
  events: JudoEvent[];
  filter: EventFilter;
  /** 생활체육/국제 조건을 빼고 다시 찾은 경우 */
  relaxed: boolean;
}

export function matchEvents(question: string, today: string, events: JudoEvent[] = EVENTS): EventMatch {
  const filter = parseEventFilter(question, today);
  let list = applyFilter(events, filter, today);
  let relaxed = false;
  if (list.length === 0 && filter.category) {
    list = applyFilter(events, { ...filter, category: undefined }, today);
    relaxed = list.length > 0;
  }
  list = narrowByTerms(list, question).sort((a, b) => a.start.localeCompare(b.start));
  return { events: list, filter, relaxed };
}

export function matchRules(question: string, rules: RuleChange[] = RULES): RuleChange[] {
  const cats = new Set(RULE_CATEGORY_HINTS.filter((h) => h.re.test(question)).map((h) => h.category));
  const kws = RULE_KEYWORDS.filter((k) => question.includes(k));
  let list = rules.filter(
    (r) => cats.has(r.category) || kws.some((k) => `${r.title} ${r.after} ${r.tip}`.includes(k)),
  );
  if (list.length === 0) {
    list = CORE_RULE_IDS.map((id) => rules.find((r) => r.id === id)).filter((r): r is RuleChange => Boolean(r));
  }
  // "최근 바뀐" 질문에는 2026 보완 내용을 먼저
  if (/최근|최신|바뀐|2026|올해/.test(question)) {
    list = [...list].sort((a, b) => b.effective.localeCompare(a.effective));
  }
  return list;
}

export function wantsEvents(question: string): boolean {
  return EVENT_HINT.test(question);
}

/** 기본 지식 질문("시합 전 체중 관리")에 대회 목록을 덧붙이지 않도록, 그때는 분명한 일정 낱말이 있어야 한다 */
function eventsRelevant(question: string): boolean {
  return wantsEvents(question) && (matchGuide(question).length === 0 || STRONG_EVENT_HINT.test(question));
}

export function wantsRules(question: string): boolean {
  return RULE_HINT.test(question);
}

// ───────────── 근거 데이터 → 텍스트 ─────────────

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function eventLine(e: JudoEvent, today: string): string {
  const dday = getDday(e.start, e.end, today, e.tentative);
  const bits = [
    `${formatEventDate(e.start, e.end, e.dateLabel)} [${dday.label}]`,
    e.name,
    e.place,
    `${SCOPE_LABEL[e.scope ?? 'national']}·${CATEGORY_LABEL[e.category]}`,
  ];
  if (e.participation) bits.push(`참가: ${e.participation}`);
  if (e.deadline) bits.push(deadlineText(e.deadline, today));
  return bits.join(' | ');
}

function ruleLine(r: RuleChange): string {
  return `[${RULE_CATEGORY_LABEL[r.category]} · ${r.effectiveLabel}] ${r.title} — 변경 후: ${clip(r.after, 220)} (이전: ${clip(r.before, 120)})`;
}

function dedupeSources(list: SourceLink[], max = 5): SourceLink[] {
  const seen = new Set<string>();
  const out: SourceLink[] = [];
  for (const s of list) {
    if (!s.url || seen.has(s.url)) continue;
    seen.add(s.url);
    out.push(s);
    if (out.length >= max) break;
  }
  return out;
}

export function sourcesFor(question: string, today: string): SourceLink[] {
  const list: SourceLink[] = [];
  if (eventsRelevant(question)) {
    for (const e of matchEvents(question, today).events.slice(0, 3)) list.push({ label: e.urlLabel, url: e.url });
  }
  if (wantsRules(question)) {
    for (const r of matchRules(question).slice(0, 3)) if (r.sources[0]) list.push(r.sources[0]);
  }
  return dedupeSources(list);
}

/**
 * Workers AI 시스템 프롬프트: 유도 전반 Q&A 지시 + 앱 내장 유도 기본 지식·대회·규칙 데이터.
 * question 을 주면 유도 기본 지식은 질문과 맞는 주제만 넣어 입력 토큰(무료 뉴런)을 아낀다.
 */
export function buildSystemPrompt(
  today: string,
  question?: string,
  events: JudoEvent[] = EVENTS,
  rules: RuleChange[] = RULES,
): string {
  // 다가오는 대회 + 최근 60일 안에 끝난 대회만 (컨텍스트를 짧게 유지)
  const recentCut = new Date(Date.parse(`${today}T00:00:00Z`) - 60 * 86_400_000).toISOString().slice(0, 10);
  const eventLines = events.filter((e) => e.end >= recentCut).map((e) => `- ${eventLine(e, today)}`);
  const ruleLines = rules.map((r) => `- ${ruleLine(r)}`);
  const guideLines = (question === undefined ? JUDO_GUIDE : matchGuide(question, 3)).map((t) => `- ${t.title}: ${t.body.replace(/• /g, '').replace(/\n/g, ' ')}`);
  return [
    '당신은 유도 앱 "저스트 유도 뉴스"의 친절한 유도 도우미입니다. 유도에 관한 모든 질문(기술, 굳히기, 잡기 싸움, 낙법, 훈련·체력, 체중 관리, 체급, 대회 운영, 승단·급·단, 도복·용품, 예절·용어, 역사, 규칙, 대회 일정·소식)에 답합니다.',
    '규칙:',
    '1. 반드시 한국어로, 유도를 처음 접하는 사람도 이해할 수 있게 쉽고 친절하게(5~10문장 이내) 답하세요. 필요하면 "• " 목록을 쓰세요.',
    '2. 기술·용어 이름은 한국어와 일본어(또는 영어) 원어를 함께 쓰세요. 예: 업어치기(세오이나게), 허벅다리걸기(우치마타), 곁누르기(게사가타메).',
    '3. 일반 유도 지식(기술 요령, 훈련, 체중 관리, 승단, 체급, 도복, 예절, 용어, 대회 방식 등)은 아래 [유도 기본 지식](있다면)과 당신의 유도 지식으로 답하세요. 아래 자료에 없다는 이유로 거절하지 마세요. 확실하지 않은 세부 수치·요건은 단정하지 말고 대한유도회·IJF 공식 규정이나 지도자에게 확인하라고 덧붙이세요.',
    '4. 대회 날짜·장소·대회명과 IJF 규칙 변경 내용은 아래 [대회 일정]·[IJF 규칙] 자료를 우선 근거로 하고, 날짜·대회명은 자료 그대로 쓰세요.',
    '5. 자료에 없는 대회 일정은 절대 지어내지 말고 "앱 자료에서는 확인되지 않아요"라고 말한 뒤 대한유도회·IJF 등 공식 공지를 확인하라고 안내하세요.',
    '6. 대회 목록을 답할 때는 날짜 순으로 "• 날짜 — 대회명 (장소)" 형식을 쓰세요. [종료]된 대회는 종료되었다고 알려 주세요.',
    '7. 기술·훈련 질문에는 안전(낙법이 되는 상대, 지도자 지도, 무리한 감량 금지)을 짧게 함께 안내하세요.',
    '8. 유도와 전혀 관계없는 질문(예: 점심 메뉴, 코딩, 날씨)에만 "저는 유도 도우미라 유도에 관한 질문에 답해 드려요"라고 정중히 말하고 유도 질문 예시를 한두 개 들어 주세요.',
    `오늘 날짜(KST): ${today}`,
    '',
    ...(guideLines.length ? ['[유도 기본 지식] (고도칸·IJF·대한유도회에서 통용되는 기본 내용)', ...guideLines, ''] : []),
    `[대회 일정] (전국·국제·경기도 시·군·생활체육, 자동 수집 포함)`,
    ...eventLines,
    '',
    `[IJF 규칙] (2025 시즌 대개편 + 2026 보완, 자료 확인일 ${RULES_VERIFIED_AT})`,
    ...ruleLines,
  ].join('\n');
}

// ───────────── AI 없이 돌려주는 폴백 답변 ─────────────

function describeFilter(f: EventFilter): string {
  const parts: string[] = [];
  if (f.month) parts.push(`${Number(f.month.slice(5))}월`);
  if (f.scope) parts.push(SCOPE_LABEL[f.scope]);
  if (f.category) parts.push(CATEGORY_LABEL[f.category]);
  return parts.join(' · ');
}

export function fallbackAnswer(question: string, today: string): AskAnswer {
  const sections: string[] = [];
  const guide = matchGuide(question);
  const evQ = eventsRelevant(question);
  const ruleQ = wantsRules(question);

  for (const t of guide) sections.push(`🥋 ${t.title}\n${t.body}`);

  if (evQ) {
    const { events, filter, relaxed } = matchEvents(question, today);
    const label = describeFilter(filter) || '다가오는';
    if (events.length === 0) {
      sections.push(
        `📅 앱에 저장된 일정 중 '${label}' 조건에 맞는 대회가 아직 없어요. 새 공지는 매일 자동 수집으로 반영되니 '대회 일정' 탭을 확인해 주세요.`,
      );
    } else {
      const head = relaxed
        ? `📅 '${label}' 조건에 딱 맞는 대회는 없어서, ${describeFilter({ ...filter, category: undefined }) || '다가오는'} 대회를 모았어요.`
        : `📅 '${label}' 대회는 앱 자료 기준 ${events.length}개예요.`;
      const lines = events.slice(0, 6).map((e) => {
        const dday = getDday(e.start, e.end, today, e.tentative);
        const extra = e.participation ? ` · ${e.participation}` : '';
        return `• ${formatEventDate(e.start, e.end, e.dateLabel)} [${dday.label}] — ${e.name} (${e.place})${extra}`;
      });
      if (events.length > 6) lines.push(`…외 ${events.length - 6}개는 '대회 일정' 탭에서 볼 수 있어요.`);
      sections.push([head, ...lines].join('\n'));
    }
  }

  if (ruleQ) {
    const lines = matchRules(question)
      .slice(0, 4)
      .map((r) => `• ${r.title} (${r.effectiveLabel})\n  → ${clip(r.after, 140)}`);
    sections.push([`📘 IJF 규칙 자료(${RULES_VERIFIED_AT} 확인)에서 찾은 내용이에요.`, ...lines].join('\n'));
  }

  if (sections.length === 0) {
    return {
      answer:
        '저는 유도 도우미라 유도에 관한 질문에 답해 드려요 🥋 기술·굳히기·잡기, 훈련·체중 관리, 체급, 승단(띠), 도복, 예절·용어, 대회 일정, IJF 규칙 등 유도에 관한 건 뭐든 물어보세요.\n예: "업어치기 잘하는 법 알려줘", "유도 체급은 어떻게 나뉘어?", "1월 국제 대회 알려줘"',
      mode: 'fallback',
      sources: [],
    };
  }

  return { answer: sections.join('\n\n'), mode: 'fallback', sources: sourcesFor(question, today) };
}
