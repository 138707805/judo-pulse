// @vitest-environment node
import {
  AI_MODEL,
  GEMINI_DEFAULT_MODEL,
  RATE_LIMIT,
  classifyAiError,
  handleAsk,
  onRequestPost,
  type Env,
} from '../../functions/api/ask';

let ipSeq = 0;
const NOW = new Date('2026-12-19T03:00:00Z');

function req(body: unknown, ip = `10.0.0.${++ipSeq}`): Request {
  return new Request('https://just-judo-news.pages.dev/api/ask', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('POST /api/ask', () => {
  it('env.AI 바인딩이 없으면 내장 데이터 폴백으로 답한다', async () => {
    const res = await onRequestPost({ request: req({ question: '최근 바뀐 IJF 반칙/지도 기준 알려줘' }), env: {} });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.mode).toBe('fallback');
    expect(data.answer).toContain('IJF 규칙');
    expect(data.sources.length).toBeGreaterThan(0);
  });

  it('AI 바인딩이 있으면 데이터 컨텍스트를 시스템 프롬프트로 넣어 호출한다', async () => {
    const run = vi.fn().mockResolvedValue({ response: '12월 경기도 대회는 2개예요.' });
    const env: Env = { AI: { run } };
    const res = await handleAsk(req({ question: '이번 달 경기도 대회 뭐 있어?' }), env, NOW);
    const data = await res.json();
    expect(data).toMatchObject({ mode: 'ai', answer: '12월 경기도 대회는 2개예요.' });
    expect(run).toHaveBeenCalledTimes(1);
    const [model, input] = run.mock.calls[0];
    expect(model).toBe(AI_MODEL);
    expect(input.messages[0].role).toBe('system');
    expect(input.messages[0].content).toContain('[대회 일정]');
    expect(input.messages[0].content).toContain('경기도지사배');
    expect(input.messages[1]).toEqual({ role: 'user', content: '이번 달 경기도 대회 뭐 있어?' });
  });

  it('일반 유도 질문은 관련 유도 기본 지식을 프롬프트에 넣고, 한도 초과(4006) 시 유도 지식 폴백으로 답한다', async () => {
    const run = vi.fn().mockResolvedValue({ response: '업어치기는 세오이나게라고 해요.' });
    const ok = await (await handleAsk(req({ question: '업어치기 잘하는 법 알려줘' }), { AI: { run } }, NOW)).json();
    expect(ok.mode).toBe('ai');
    expect(run.mock.calls[0][1].messages[0].content).toContain('업어치기(세오이나게) 잘하는 법:');

    const limited: Env = {
      AI: { run: vi.fn().mockRejectedValue(new Error('4006: you have used up your daily free allocation of 10,000 neurons')) },
    };
    const data = await (await handleAsk(req({ question: '업어치기 잘하는 법 알려줘' }), limited, NOW)).json();
    expect(data.mode).toBe('fallback');
    expect(data.answer).toContain('세오이나게');
  });

  it('AI 호출이 실패하거나 빈 답이면 폴백으로 답한다', async () => {
    const failing: Env = { AI: { run: vi.fn().mockRejectedValue(new Error('daily limit')) } };
    expect((await (await handleAsk(req({ question: '유효 알려줘' }), failing, NOW)).json()).mode).toBe('fallback');
    const empty: Env = { AI: { run: vi.fn().mockResolvedValue({}) } };
    expect((await (await handleAsk(req({ question: '유효 알려줘' }), empty, NOW)).json()).mode).toBe('fallback');
  });

  it('폴백 이유를 fallbackReason 으로 구분하고(quota/error/empty), 오류는 이름·메시지만 로그로 남긴다', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const ask = async (run: Env['AI']) => (await handleAsk(req({ question: '유효 알려줘' }), { AI: run }, NOW)).json();

    const quota = await ask({ run: vi.fn().mockRejectedValue(new Error('4006: you have used up your daily free allocation of 10,000 neurons')) });
    expect(quota).toMatchObject({ mode: 'fallback', fallbackReason: 'quota' });
    expect(quota.answer).toContain('유효');
    expect(Array.isArray(quota.sources)).toBe(true);
    expect(errSpy).toHaveBeenLastCalledWith('[ask] Workers AI 호출 실패', {
      name: 'Error',
      message: '4006: you have used up your daily free allocation of 10,000 neurons',
    });

    expect((await ask({ run: vi.fn().mockRejectedValue(new Error('429 Too Many Requests')) })).fallbackReason).toBe('quota');
    const other = new TypeError('3040: Capacity temporarily exceeded');
    expect((await ask({ run: vi.fn().mockRejectedValue(other) })).fallbackReason).toBe('error');
    expect(errSpy).toHaveBeenLastCalledWith('[ask] Workers AI 호출 실패', { name: 'TypeError', message: other.message });

    const logged = errSpy.mock.calls.length;
    expect((await ask({ run: vi.fn().mockResolvedValue({ response: '  ' }) })).fallbackReason).toBe('empty');
    expect(errSpy.mock.calls.length).toBe(logged); // 빈 응답은 오류 로그 없음

    // AI 정상 응답·바인딩 없음에는 fallbackReason 을 붙이지 않는다
    expect(await ask({ run: vi.fn().mockResolvedValue({ response: '답' }) })).not.toHaveProperty('fallbackReason');
    expect(await (await handleAsk(req({ question: '유효 알려줘' }), {}, NOW)).json()).not.toHaveProperty('fallbackReason');

    expect(classifyAiError('neuron limit')).toBe('quota');
    expect(classifyAiError(new Error('network down'))).toBe('error');
    errSpy.mockRestore();
  });

  describe('Gemini 보조 경로', () => {
    const KEY = 'test-gemini-key-SECRET-123';
    const QUOTA = new Error('4006: you have used up your daily free allocation of 10,000 neurons');
    const geminiOk = (text: string) =>
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }, { text: ' 꼭 낙법부터!' }] } }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    let errSpy: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    });
    afterEach(() => vi.restoreAllMocks());

    it('Workers AI 4006 한도 초과 + 키 있음 → 헤더로 키를 보내 Gemini 로 답한다 (mode: ai)', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(geminiOk('업어치기는 세오이나게예요.'));
      const env: Env = { AI: { run: vi.fn().mockRejectedValue(QUOTA) }, GEMINI_API_KEY: KEY };
      const data = await (await handleAsk(req({ question: '업어치기 잘하는 법 알려줘' }), env, NOW)).json();

      expect(data).toEqual({ answer: '업어치기는 세오이나게예요. 꼭 낙법부터!', mode: 'ai', sources: [] });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
      expect(GEMINI_DEFAULT_MODEL).toBe('gemini-3.5-flash-lite');
      expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
      expect(url).not.toContain(KEY);
      expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe(KEY);
      const body = JSON.parse(init.body as string);
      expect(body.systemInstruction.parts[0].text).toContain('업어치기(세오이나게) 잘하는 법:');
      expect(body.systemInstruction.parts[0].text).toContain('[IJF 규칙]');
      expect(body.contents).toEqual([{ role: 'user', parts: [{ text: '업어치기 잘하는 법 알려줘' }] }]);
      expect(body.generationConfig).toEqual({ temperature: 0.2, maxOutputTokens: 1024 });
    });

    it('env.AI 없음 + 키 있음 → Gemini 로 답하고, GEMINI_MODEL 로 모델을 바꿀 수 있다', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(geminiOk('유효는 5초 누르기예요.'));
      const env: Env = { GEMINI_API_KEY: KEY, GEMINI_MODEL: 'gemini-flash-lite-latest' };
      const data = await (await handleAsk(req({ question: '유효 알려줘' }), env, NOW)).json();
      expect(data.mode).toBe('ai');
      expect(data.answer).toContain('유효는 5초');
      expect(data.sources.length).toBeGreaterThan(0);
      expect(String(fetchSpy.mock.calls[0][0])).toContain('/models/gemini-flash-lite-latest:generateContent');
    });

    it('Workers AI 실패 + Gemini 도 실패 → 내장 폴백, fallbackReason 유지, 키는 로그·응답에 남지 않는다', async () => {
      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(new Response(`{"error":{"message":"API key ${KEY} invalid"}}`, { status: 403 }))
        .mockRejectedValueOnce(new TypeError(`connect failed with key ${KEY}`))
        .mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [] }), { status: 200 }));
      const env: Env = { AI: { run: vi.fn().mockRejectedValue(QUOTA) }, GEMINI_API_KEY: KEY };

      for (const expectedReason of ['quota', 'quota', 'quota']) {
        const res = await handleAsk(req({ question: '유효 알려줘' }), env, NOW);
        const text = await res.text();
        expect(text).not.toContain(KEY);
        const data = JSON.parse(text);
        expect(data).toMatchObject({ mode: 'fallback', fallbackReason: expectedReason });
        expect(data.answer).toContain('유효');
      }
      const logs = JSON.stringify(errSpy.mock.calls);
      expect(logs).not.toContain(KEY);
      expect(errSpy).toHaveBeenCalledWith('[ask] Gemini 호출 실패', { name: 'Error', message: 'Gemini HTTP 403' });
      expect(errSpy).toHaveBeenCalledWith('[ask] Gemini 호출 실패', {
        name: 'TypeError',
        message: 'connect failed with key [redacted]',
      });

      // Workers AI 빈 응답 + Gemini 실패 → empty
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('', { status: 500 }));
      const empty: Env = { AI: { run: vi.fn().mockResolvedValue({}) }, GEMINI_API_KEY: KEY };
      expect((await (await handleAsk(req({ question: '유효 알려줘' }), empty, NOW)).json()).fallbackReason).toBe('empty');
    });

    it('키가 없으면 Gemini 를 부르지 않고 기존 폴백 규칙대로 답한다', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      const failing: Env = { AI: { run: vi.fn().mockRejectedValue(QUOTA) }, GEMINI_API_KEY: '  ' };
      expect(await (await handleAsk(req({ question: '유효 알려줘' }), failing, NOW)).json()).toMatchObject({
        mode: 'fallback',
        fallbackReason: 'quota',
      });
      expect(await (await handleAsk(req({ question: '유효 알려줘' }), {}, NOW)).json()).not.toHaveProperty(
        'fallbackReason',
      );
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  it('이어 묻기: 직전 대화(최대 2차례·답변 600자)를 AI 메시지에 넣고 형식이 틀린 항목은 버린다', async () => {
    const run = vi.fn(async (_model: string, _input: Record<string, unknown>) => ({ response: '12월 23일까지예요.' }));
    const history = [
      { question: '옛 질문', answer: '옛 답' },
      { question: 42, answer: '형식 오류' },
      { question: '업어치기 알려줘', answer: '가'.repeat(900) },
    ];
    const res = await handleAsk(req({ question: '그럼 연습은 어떻게 해?', history }), { AI: { run } }, NOW);
    expect((await res.json()).mode).toBe('ai');
    const { messages } = run.mock.calls[0][1] as unknown as { messages: { role: string; content: string }[] };
    expect(messages.map((m) => m.role)).toEqual(['system', 'user', 'assistant', 'user']);
    expect(messages[1].content).toBe('업어치기 알려줘');
    expect(messages[2].content).toHaveLength(600);
    expect(messages[3].content).toBe('그럼 연습은 어떻게 해?');
    // 근거 지식은 앞 질문(업어치기)까지 보고 고른다
    expect(messages[0].content).toContain('업어치기');
  });

  it('이어 묻기: Gemini 에는 user/model 순서의 contents 로 넘긴다', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '답' }] } }] }), { status: 200 }),
    );
    try {
      const history = [{ question: '업어치기 알려줘', answer: '이렇게 해요.' }];
      await handleAsk(req({ question: '그럼 연습은?', history }), { GEMINI_API_KEY: 'k' }, NOW);
      const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body)) as { contents: { role: string }[] };
      expect(body.contents.map((c) => c.role)).toEqual(['user', 'model', 'user']);
    } finally {
      fetchMock.mockRestore();
    }
  });

  it('잘못된 요청·빈 질문·너무 긴 질문은 400', async () => {
    expect((await handleAsk(req('not json'), {}, NOW)).status).toBe(400);
    expect((await handleAsk(req({ question: '  ' }), {}, NOW)).status).toBe(400);
    const long = await handleAsk(req({ question: '가'.repeat(301) }), {}, NOW);
    expect(long.status).toBe(400);
    expect((await long.json()).error).toContain('300자');
  });

  it('같은 IP 가 1분에 너무 많이 물으면 429', async () => {
    const ip = '203.0.113.7';
    for (let i = 0; i < RATE_LIMIT.max; i++) {
      expect((await handleAsk(req({ question: '유효' }, ip), {}, NOW)).status).toBe(200);
    }
    const limited = await handleAsk(req({ question: '유효' }, ip), {}, NOW);
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBe('60');
    // 1분이 지나면 다시 허용
    const later = new Date(NOW.getTime() + RATE_LIMIT.windowMs + 1);
    expect((await handleAsk(req({ question: '유효' }, ip), {}, later)).status).toBe(200);
  });
});
