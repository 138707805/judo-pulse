/**
 * POST /api/ask — Cloudflare Pages Function
 * 유도 전반 질문에 Workers AI(무료 일일 한도)가 답한다. 대회 일정·IJF 규칙은 앱 내장 데이터를 근거로 넣는다.
 * env.AI 바인딩이 없거나 AI 호출이 실패·빈 응답이면(한도 초과 4006/429 포함) GEMINI_API_KEY 가 있을 때 Gemini 로 답하고,
 * 그것도 안 되면 내장 유도 지식·데이터 기반 폴백 답변을 돌려준다.
 */
import {
  buildSystemPrompt,
  fallbackAnswer,
  sanitizeHistory,
  sourcesFor,
  validateQuestion,
  type AskAnswer,
  type AskTurn,
} from '../../src/lib/ask';
import { toKstDateString } from '../../src/lib/dday';

export const AI_MODEL = '@cf/meta/llama-3.1-8b-instruct-fast';

/** Workers AI 바인딩 중 여기서 쓰는 부분만 (별도 타입 패키지 없이) */
export interface AiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface Env {
  AI?: AiBinding;
  /** Google Gemini API 키 (Pages 시크릿). 로그·응답에 절대 남기지 않는다. */
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
}

export const GEMINI_DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_TIMEOUT_MS = 20_000;

/** Gemini 보조 경로: 키가 없거나 실패·빈 응답이면 '' (원인은 이름·메시지만 로그, 키는 가린다). */
export async function askGemini(env: Env, system: string, question: string, history: AskTurn[] = []): Promise<string> {
  const key = env.GEMINI_API_KEY?.trim();
  if (!key) return '';
  const model = env.GEMINI_MODEL?.trim() || GEMINI_DEFAULT_MODEL;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        // 키는 쿼리스트링이 아닌 헤더로 — URL 이 로그에 찍혀도 키가 남지 않게
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [
            ...history.flatMap((t) => [
              { role: 'user', parts: [{ text: t.question }] },
              { role: 'model', parts: [{ text: t.answer }] },
            ]),
            { role: 'user', parts: [{ text: question }] },
          ],
          generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
        }),
        signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      },
    );
    // 응답 본문은 로그에 넣지 않고 상태 코드만 남긴다
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: unknown }[] } }[] };
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    return parts
      .map((p) => (typeof p.text === 'string' ? p.text : ''))
      .join('')
      .trim();
  } catch (e) {
    const name = e instanceof Error ? e.name : typeof e;
    const message = (e instanceof Error ? e.message : String(e)).split(key).join('[redacted]');
    console.error('[ask] Gemini 호출 실패', { name, message });
    return '';
  }
}

/** 폴백 이유 (운영 진단용 선택 필드): 한도 소진 / 그 밖의 AI 호출 오류 / 빈 응답 */
export type FallbackReason = 'quota' | 'error' | 'empty';

const QUOTA_ERROR = /4006|daily free allocation|neuron|429|rate.?limit|too many requests|quota/i;

/** catch 한 오류를 이름·메시지만 남기고 한도 소진인지 가른다. */
export function classifyAiError(e: unknown): FallbackReason {
  const name = e instanceof Error ? e.name : typeof e;
  const message = e instanceof Error ? e.message : String(e);
  console.error('[ask] Workers AI 호출 실패', { name, message });
  return QUOTA_ERROR.test(`${name} ${message}`) ? 'quota' : 'error';
}

export const RATE_LIMIT = { max: 8, windowMs: 60_000 };

// shortcut: isolate 메모리 기반이라 인스턴스마다 따로 센다. 남용이 보이면 Cloudflare Rate Limiting 규칙이나 KV로 옮길 것.
const hits = new Map<string, number[]>();

export function isRateLimited(key: string, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  if (recent.length >= RATE_LIMIT.max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear(); // 메모리 상한
  return false;
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

function readAiText(res: unknown): string {
  if (!res || typeof res !== 'object') return '';
  const r = res as { response?: unknown; choices?: { message?: { content?: unknown } }[] };
  if (typeof r.response === 'string') return r.response.trim();
  const c = r.choices?.[0]?.message?.content;
  return typeof c === 'string' ? c.trim() : '';
}

export async function handleAsk(request: Request, env: Env, now = new Date()): Promise<Response> {
  const ip = request.headers.get('cf-connecting-ip') ?? 'anonymous';
  if (isRateLimited(ip, now.getTime())) {
    return json({ error: '질문이 너무 잦아요. 1분 뒤에 다시 시도해 주세요.' }, 429, { 'retry-after': '60' });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: '요청 형식이 올바르지 않아요.' }, 400);
  }
  const check = validateQuestion((body as { question?: unknown } | null)?.question);
  if (!check.ok) return json({ error: check.error }, 400);

  const today = toKstDateString(now);
  const question = check.question;
  // 이어 묻기: 직전 대화(최대 2차례)를 함께 넘기고, 근거 자료도 앞 질문까지 보고 고른다
  const history = sanitizeHistory((body as { history?: unknown }).history);
  const context = [...history.map((t) => t.question), question].join(' ');

  const system = buildSystemPrompt(today, context);
  // Workers AI 가 답하지 못한 이유 (바인딩이 없으면 undefined → 기존처럼 fallbackReason 없음)
  let reason: FallbackReason | undefined;

  if (env.AI) {
    try {
      const res = await env.AI.run(AI_MODEL, {
        messages: [
          { role: 'system', content: system },
          ...history.flatMap((t) => [
            { role: 'user', content: t.question },
            { role: 'assistant', content: t.answer },
          ]),
          { role: 'user', content: question },
        ],
        max_tokens: 600,
        temperature: 0.2,
      });
      const answer = readAiText(res);
      if (answer) {
        const out: AskAnswer = { answer, mode: 'ai', sources: sourcesFor(context, today) };
        return json(out);
      }
      reason = 'empty';
    } catch (e) {
      // 무료 일일 한도 초과·일시 오류 (이유는 fallbackReason 과 로그로 구분)
      reason = classifyAiError(e);
    }
  }

  const gemini = await askGemini(env, system, question, history);
  if (gemini) {
    const out: AskAnswer = { answer: gemini, mode: 'ai', sources: sourcesFor(context, today) };
    return json(out);
  }

  const fallback = fallbackAnswer(question, today);
  return json(reason ? { ...fallback, fallbackReason: reason } : fallback);
}

export const onRequestPost = (context: { request: Request; env: Env }): Promise<Response> =>
  handleAsk(context.request, context.env);
