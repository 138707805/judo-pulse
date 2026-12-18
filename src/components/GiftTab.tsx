import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { GiftProfile } from '../lib/share';
import {
  DEFAULT_PROFILE,
  DEFAULT_DOJO_NAME,
  MAX_LEN,
  buildShareUrl,
  ribbonText,
  shareBaseUrl,
  withHonorific,
} from '../lib/share';
import type { InstallController } from './InstallPrompt';
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  DownloadIcon,
  GiftIcon,
  SettingsIcon,
  ShareIcon,
  SmartphoneIcon,
} from './Icons';
import { JustJudoEmblem, JustJudoWordmark } from './Brand';

interface GiftTabProps {
  profile: GiftProfile;
  onChange: (next: GiftProfile) => void;
  /** 글자 크기·테마·출처·배지 문구 설정 패널 열기 */
  onOpenSettings?: () => void;
  install?: Pick<InstallController, 'canInstall' | 'isIos' | 'promptInstall' | 'openGuide'>;
}

export function GiftTab({ profile, onChange, onOpenSettings, install }: GiftTabProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrError, setQrError] = useState(false);
  const [copied, setCopied] = useState<'idle' | 'copied' | 'manual'>('idle');
  const timerRef = useRef<number | null>(null);

  const shareUrl = useMemo(() => buildShareUrl(shareBaseUrl(), profile), [profile]);
  const ribbon = ribbonText(profile);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    let cancelled = false;
    setQrError(false);
    QRCode.toDataURL(shareUrl, {
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0c0d12', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [shareUrl]);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const update = (key: keyof GiftProfile, value: string) => {
    onChange({ ...profile, [key]: value });
  };

  const handleCopy = async () => {
    let ok = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        ok = true;
      }
    } catch {
      ok = false;
    }
    setCopied(ok ? 'copied' : 'manual');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied('idle'), 2600);
  };

  const handleShare = async () => {
    try {
      await navigator.share({
        title: '저스트 유도 뉴스 — 대회 일정 · IJF 최신 규칙',
        text: ribbon ? `${ribbon} 유도 대회 일정과 최신 규칙 알리미` : '유도 대회 일정과 IJF 최신 규칙 알리미',
        url: shareUrl,
      });
    } catch {
      /* 사용자가 공유를 취소한 경우 */
    }
  };

  const isDefault =
    profile.dojo === DEFAULT_PROFILE.dojo &&
    profile.master === DEFAULT_PROFILE.master &&
    profile.message === DEFAULT_PROFILE.message;

  return (
    <section className="tab-panel" aria-labelledby="gift-title">
      <div className="page-head">
        <p className="purpose-line">QR·링크로 보내고, 홈 화면에 앱처럼 설치</p>
        <h1 id="gift-title" className="page-title">
          공유하고 설치하기
        </h1>
        <p className="page-desc">
          관장님·관원에게는 <strong>QR 코드나 링크</strong>로 보내고, 내 휴대폰에는 <strong>홈 화면에 추가</strong>해서
          앱처럼 쓰세요. 지금 배지 문구가 링크와 QR에 그대로 담깁니다.
        </p>
      </div>

      {onOpenSettings && (
        <button
          type="button"
          className="settings-entry"
          onClick={onOpenSettings}
          aria-haspopup="dialog"
          data-testid="settings-open-gift"
        >
          <span className="settings-entry-icon" aria-hidden="true">
            <SettingsIcon size={20} />
          </span>
          <span className="settings-entry-text">
            <strong>글자 크기 · 테마 · 출처 설정</strong>
            <span>글자가 작거나 커 보일 때, 화면 테마를 바꿀 때 한 번에</span>
          </span>
          <ArrowRightIcon size={18} className="settings-entry-arrow" />
        </button>
      )}

      <div className="share-card share-primary" data-testid="share-card">
        <div className="qr-brand">
          <JustJudoEmblem size={38} decorative />
          <div className="qr-brand-text">
            <p className="qr-brand-title">저스트 유도 뉴스</p>
            <p className="qr-brand-sub">JUST JUDO NEWS</p>
          </div>
          <JustJudoWordmark width={92} className="qr-wordmark" title="Just Judo" />
        </div>

        <h2 className="section-title">QR 코드로 공유하기</h2>
        <div className="qr-box">
          {qrDataUrl ? (
            <img
              className="qr-img"
              src={qrDataUrl}
              alt="저스트 유도 뉴스 공유 링크 QR 코드"
              width={220}
              height={220}
            />
          ) : qrError ? (
            <p className="qr-fallback">QR 코드를 만들지 못했습니다. 아래 공유 링크를 대신 보내세요.</p>
          ) : (
            <p className="qr-loading">QR 코드를 만드는 중…</p>
          )}
        </div>
        {qrDataUrl && (
          <div className="qr-actions">
            <a className="btn btn-ghost" href={qrDataUrl} download="just-judo-news-qr.png">
              <DownloadIcon size={17} />
              QR 이미지 저장
            </a>
          </div>
        )}
        <p className="qr-hint">인쇄해서 도장에 붙여 두거나, 사진으로 보내도 바로 열립니다.</p>

        <div className="share-url-row">
          <input
            className="share-url"
            type="text"
            readOnly
            aria-label="공유 링크"
            value={shareUrl}
            onFocus={(e) => e.currentTarget.select()}
          />
        </div>
        <div className="share-actions">
          <button type="button" className="btn btn-primary" onClick={handleCopy}>
            {copied === 'copied' ? <CheckIcon size={17} /> : <CopyIcon size={17} />}
            {copied === 'copied' ? '복사됨' : '링크 복사'}
          </button>
          {canShare && (
            <button type="button" className="btn btn-ghost" onClick={handleShare}>
              <ShareIcon size={17} />
              공유하기
            </button>
          )}
        </div>
        <p className="share-status" role="status" aria-live="polite">
          {copied === 'copied' && '링크를 복사했어요. 카카오톡·문자로 보내보세요.'}
          {copied === 'manual' && '클립보드에 바로 복사할 수 없어요. 위 링크를 길게 눌러 복사하세요.'}
        </p>
        <p className="qr-brand-line">JUST JUDO GYM · 저스트 유도</p>
      </div>

      <div className="install-card" data-testid="install-card">
        <div className="install-card-head">
          <span className="install-card-icon" aria-hidden="true">
            <SmartphoneIcon size={22} />
          </span>
          <div>
            <h2 className="section-title">홈 화면에 앱으로 설치</h2>
            <p className="install-card-desc">
              홈 화면에 추가하면 아이콘으로 바로 열고, 인터넷이 약해도 저장된 일정·규칙을 볼 수 있어요.
            </p>
          </div>
        </div>

        {install?.canInstall ? (
          <button
            type="button"
            className="btn btn-primary install-cta"
            onClick={() => void install.promptInstall()}
          >
            <DownloadIcon size={17} />
            앱으로 설치
          </button>
        ) : install?.isIos ? (
          <ol className="install-steps">
            <li>
              <span className="step-num" aria-hidden="true">1</span>
              <span>
                사파리 <strong>하단 가운데의 공유 버튼</strong>(네모 위 ↑)을 누릅니다.
              </span>
            </li>
            <li>
              <span className="step-num" aria-hidden="true">2</span>
              <span>
                <em>홈 화면에 추가</em>를 선택하고 오른쪽 위 <em>추가</em>를 누릅니다.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="install-steps">
            <li>
              <span className="step-num" aria-hidden="true">1</span>
              <span>
                크롬 오른쪽 위 <strong>메뉴(⋮)</strong>를 누릅니다. (PC는 주소창 오른쪽 설치 아이콘)
              </span>
            </li>
            <li>
              <span className="step-num" aria-hidden="true">2</span>
              <span>
                <em>앱 설치</em> 또는 <em>홈 화면에 추가</em>를 선택합니다.
              </span>
            </li>
          </ol>
        )}

        {install && (
          <button type="button" className="text-btn install-more-btn" onClick={install.openGuide}>
            아이폰·안드로이드 설치 방법 한눈에 보기
          </button>
        )}
      </div>

      <details className="badge-editor" data-testid="badge-editor">
        <summary className="badge-editor-summary">
          <span className="badge-editor-icon" aria-hidden="true">
            <GiftIcon size={20} />
          </span>
          <span className="badge-editor-text">
            <span className="badge-editor-title">배지 문구 바꾸기</span>
            <span className="badge-editor-sub" data-testid="gift-preview-summary">
              현재: {ribbon ? `TO. ${ribbon}` : '도장 이름·관장님 성함을 입력해 주세요'}
            </span>
          </span>
          <ChevronDownIcon size={20} className="badge-editor-chevron" />
        </summary>

        <div className="badge-editor-body">
          <p className="badge-editor-hint">
            도장 이름·관장님 성함·한 줄 메시지를 바꾸면 앱 위 배지와 링크·QR 코드가 바로 바뀝니다. 기본값은{' '}
            <strong>저스트 유도</strong>입니다.
          </p>

          <div className="gift-preview" data-testid="gift-preview">
            <p className="gift-preview-brand">
              <JustJudoEmblem size={26} decorative />
              <span>JUST JUDO NEWS</span>
            </p>
            <p className="gift-preview-kicker">배지 미리보기</p>
            <p className="gift-preview-to">
              {ribbon ? `TO. ${ribbon}` : '도장 이름과 관장님 성함을 입력해 보세요'}
            </p>
            <p className="gift-preview-msg">
              {profile.message || '대회 일정과 최신 규칙을 한곳에서 — 저스트 유도 뉴스'}
            </p>
            <p className="gift-preview-sign">저스트 유도 뉴스 · JUST JUDO NEWS</p>
          </div>

          <div className="form-card">
            <label className="field">
              <span className="field-label">도장 이름</span>
              <input
                type="text"
                value={profile.dojo}
                maxLength={MAX_LEN.dojo}
                placeholder={`예: ${DEFAULT_DOJO_NAME}`}
                onChange={(e) => update('dojo', e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">관장님 성함</span>
              <input
                type="text"
                value={profile.master}
                maxLength={MAX_LEN.master}
                placeholder={withHonorific('예: 김도현')}
                onChange={(e) => update('master', e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">
                한 줄 메시지 <span className="field-optional">(선택)</span>
              </span>
              <input
                type="text"
                value={profile.message}
                maxLength={MAX_LEN.message}
                placeholder="예: 늘 좋은 지도 감사합니다. 2027년에도 함께해요!"
                onChange={(e) => update('message', e.target.value)}
              />
            </label>
            {!isDefault && (
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => onChange({ ...DEFAULT_PROFILE })}>
                  기본 배지로 되돌리기
                </button>
              </div>
            )}
          </div>
        </div>
      </details>
    </section>
  );
}
