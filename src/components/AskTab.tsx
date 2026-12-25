import { useState, type FormEvent } from 'react';
import {
  MAX_HISTORY_TURNS,
  MAX_QUESTION_LENGTH,
  SUGGESTED_QUESTIONS,
  fallbackAnswer,
  validateQuestion,
  type AskAnswer,
  type AskTurn,
} from '../lib/ask';
import { ExternalIcon } from './Icons';

interface AskTabProps {
  today: string;
}

class AskError extends Error {}

/** /api/ask 를 부르고, 함수가 없거나(로컬 vite·미리보기) 실패하면 내장 데이터 폴백으로 답한다. */
export async function requestAnswer(question: string, today: string, history: AskTurn[] = []): Promise<AskAnswer> {
  try {
    const res = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(history.length > 0 ? { question, history } : { question }),
    });
    if (res.status === 400 || res.status === 429) {
      const data = (await res.json().catch(() => ({}))) as { error?: unknown };
      throw new AskError(typeof data.error === 'string' ? data.error : '잠시 후 다시 시도해 주세요.');
    }
    if (res.ok) {
      const data = (await res.json()) as Partial<AskAnswer>;
      if (typeof data.answer === 'string' && data.answer.trim()) {
        return {
          answer: data.answer,
          mode: data.mode === 'ai' ? 'ai' : 'fallback',
          sources: Array.isArray(data.sources) ? data.sources : [],
        };
      }
    }
  } catch (e) {
    if (e instanceof AskError) throw e;
  }
  return fallbackAnswer(question, today);
}

const isWebUrl = (url: unknown): url is string => typeof url === 'string' && /^https?:\/\//.test(url);

export function AskTab({ today }: AskTabProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // 이번 대화의 질문·답변 (최신이 앞) — 직전 2차례는 이어 묻기 맥락으로 함께 보낸다
  const [turns, setTurns] = useState<(AskAnswer & { question: string })[]>([]);
  const result = turns[0];

  const ask = async (raw: string) => {
    const check = validateQuestion(raw);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setQuestion(check.question);
    setError('');
    setLoading(true);
    try {
      const history = turns
        .slice(0, MAX_HISTORY_TURNS)
        .reverse()
        .map((t) => ({ question: t.question, answer: t.answer }));
      const answer = await requestAnswer(check.question, today, history);
      setTurns((prev) => [{ ...answer, question: check.question }, ...prev]);
      setQuestion('');
    } catch (e) {
      setError(e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!loading) void ask(question);
  };

  return (
    <section className="tab-panel" aria-labelledby="ask-title">
      <div className="page-head">
        <p className="purpose-line">유도에 관한 건 뭐든 물어보세요</p>
        <h1 id="ask-title" className="page-title">
          유도 질문하기
        </h1>
        <p className="page-desc">
          기술·굳히기·잡기 싸움, 훈련·체중 관리, 체급, 승단(띠), 도복, 예절·용어부터 대회 일정·IJF 최신 규칙까지 유도
          초보자도 이해하기 쉽게 알려 드려요. 대회 일정·규칙은 앱에 모은 공식 자료를 근거로 답합니다.
        </p>
      </div>

      <form className="ask-form" onSubmit={onSubmit}>
        <label htmlFor="ask-input" className="ask-label">
          궁금한 점을 적어 주세요
        </label>
        <textarea
          id="ask-input"
          className="ask-input"
          rows={3}
          maxLength={MAX_QUESTION_LENGTH}
          placeholder="예: 업어치기 잘하는 법 알려줘"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (!loading) void ask(question);
            }
          }}
        />
        <div className="ask-form-foot">
          <span className="ask-count" aria-live="off">
            {question.length}/{MAX_QUESTION_LENGTH}
          </span>
          <button type="submit" className="btn btn-primary" disabled={loading || !question.trim()}>
            {loading ? '답변 찾는 중…' : '질문 보내기'}
          </button>
        </div>
      </form>

      <div className="keyword-row ask-suggestions">
        <span className="keyword-label">추천 질문</span>
        {SUGGESTED_QUESTIONS.map((q) => (
          <button key={q} type="button" className="kw-chip" disabled={loading} onClick={() => void ask(q)}>
            {q}
          </button>
        ))}
      </div>

      {error && (
        <p className="ask-error" role="alert">
          {error}
        </p>
      )}

      <div aria-live="polite">
        {loading && (
          <p className="ask-status" role="status">
            유도 도우미가 답을 준비하고 있어요…
          </p>
        )}
        {result && !loading && (
          <article className="ask-answer" data-testid="ask-answer" data-mode={result.mode}>
            <div className="ask-answer-head">
              <span className={`ask-mode ask-mode-${result.mode}`}>
                {result.mode === 'ai' ? 'AI 답변' : '앱 자료 요약'}
              </span>
              <p className="ask-question">Q. {result.question}</p>
            </div>
            <p className="ask-text">{result.answer}</p>
            {result.sources.some((s) => isWebUrl(s?.url)) && (
              <div className="rule-sources">
                <span className="rule-sources-label">근거 자료</span>
                <ul>
                  {result.sources
                    .filter((s) => isWebUrl(s?.url))
                    .map((s) => (
                      <li key={s.url}>
                        <a href={s.url} target="_blank" rel="noreferrer noopener">
                          {s.label || s.url}
                          <ExternalIcon size={14} />
                        </a>
                      </li>
                    ))}
                </ul>
              </div>
            )}
            <p className="ask-note">
              {result.mode === 'ai'
                ? 'AI 답변은 틀릴 수 있어요. 기술·훈련은 지도자와 함께 안전하게 연습하고, 대회 일정·규칙은 대한유도회·IJF 공식 공지로 꼭 확인하세요.'
                : 'AI 연결 없이 앱에 내장된 유도 기본 지식·대회 일정·규칙 자료에서 찾은 결과예요. 대회 일정·규칙은 공식 공지로 확인하세요.'}
            </p>
          </article>
        )}
        {turns.length > 0 && !loading && (
          <div className="ask-thread" data-testid="ask-thread">
            <p className="ask-thread-hint">
              이어서 물어보면 앞의 질문을 기억하고 답해요.{' '}
              <button type="button" className="ask-reset" onClick={() => setTurns([])}>
                새 대화 시작
              </button>
            </p>
            {turns.slice(1).map((t, i) => (
              <article key={turns.length - i} className="ask-answer ask-answer-prev">
                <p className="ask-question">Q. {t.question}</p>
                <p className="ask-text">{t.answer}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
