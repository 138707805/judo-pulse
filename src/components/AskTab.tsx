import { useState, type FormEvent } from 'react';
import {
  MAX_QUESTION_LENGTH,
  SUGGESTED_QUESTIONS,
  fallbackAnswer,
  validateQuestion,
  type AskAnswer,
} from '../lib/ask';
import { ExternalIcon } from './Icons';

interface AskTabProps {
  today: string;
}

class AskError extends Error {}

/** /api/ask 를 부르고, 함수가 없거나(로컬 vite·미리보기) 실패하면 내장 데이터 폴백으로 답한다. */
export async function requestAnswer(question: string, today: string): Promise<AskAnswer> {
  try {
    const res = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question }),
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
  const [result, setResult] = useState<(AskAnswer & { question: string }) | null>(null);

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
      const answer = await requestAnswer(check.question, today);
      setResult({ ...answer, question: check.question });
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
        <p className="purpose-line">앱에 모인 대회 일정·IJF 규칙으로 답해요</p>
        <h1 id="ask-title" className="page-title">
          유도 질문하기
        </h1>
        <p className="page-desc">
          전국·국제·경기도 시·군·생활체육 대회 일정과 IJF 최신 규칙 자료를 근거로 쉽게 알려 드려요. 자료에 없는 내용은
          모른다고 답합니다.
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
          placeholder="예: 1월에 열리는 국제 대회 알려줘"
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
            앱 자료에서 답을 찾고 있어요…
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
                ? 'AI 답변은 틀릴 수 있어요. 참가 신청·지도 전에는 각 대회 공식 공지와 IJF 문서를 확인하세요.'
                : 'AI 연결 없이 앱에 저장된 자료에서 바로 찾은 결과예요. 자세한 내용은 대회 일정·규칙 변경 탭에서 확인하세요.'}
            </p>
          </article>
        )}
      </div>
    </section>
  );
}
