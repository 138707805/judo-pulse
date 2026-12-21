/**
 * POST /api/ask — Cloudflare Pages Function
 * 유도 전반 질문에 Workers AI(무료 일일 한도)가 답한다. 대회 일정·IJF 규칙은 앱 내장 데이터를 근거로 넣는다.
 * env.AI 바인딩이 없거나 AI 호출이 실패하면(한도 초과 4006/429 포함) 내장 유도 지식·데이터 기반 폴백 답변을 돌려준다.
 */
import { buildSystemPrompt, fallbackAnswer, sourcesFor, validateQuestion, type AskAnswer } from '../../src/lib/ask';
import { toKstDateString } from '../../src/lib/dday';

export const AI_MODEL = '@cf/meta/llama-3.1-8b-instruct-fast';

/** Workers AI 바인딩 중 여기서 쓰는 부분만 (별도 타입 패키지 없이) */
export interface AiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface Env {
  AI?: AiBinding;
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

  if (!env.AI) return json(fallbackAnswer(question, today));

  try {
    const res = await env.AI.run(AI_MODEL, {
      messages: [
        { role: 'system', content: buildSystemPrompt(today, question) },
        { role: 'user', content: question },
      ],
      max_tokens: 600,
      temperature: 0.2,
    });
    const answer = readAiText(res);
    if (!answer) return json({ ...fallbackAnswer(question, today), fallbackReason: 'empty' });
    const out: AskAnswer = { answer, mode: 'ai', sources: sourcesFor(question, today) };
    return json(out);
  } catch (e) {
    // 무료 일일 한도 초과·일시 오류 → 내장 데이터 폴백 (이유는 fallbackReason 과 로그로 구분)
    return json({ ...fallbackAnswer(question, today), fallbackReason: classifyAiError(e) });
  }
}

export const onRequestPost = (context: { request: Request; env: Env }): Promise<Response> =>
  handleAsk(context.request, context.env);
