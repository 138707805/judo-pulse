import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { GiftProfile } from '../lib/share';
import {
  EMPTY_PROFILE,
  MAX_LEN,
  buildShareUrl,
  ribbonText,
  withHonorific,
} from '../lib/share';
import { CheckIcon, CopyIcon, DownloadIcon, ShareIcon, SmartphoneIcon } from './Icons';

interface GiftTabProps {
  profile: GiftProfile;
  onChange: (next: GiftProfile) => void;
}

function currentBaseUrl(): string {
  if (typeof window === 'undefined') return 'https://judo-pulse.pages.dev/';
  return `${window.location.origin}${window.location.pathname}`;
}

export function GiftTab({ profile, onChange }: GiftTabProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrError, setQrError] = useState(false);
  const [copied, setCopied] = useState<'idle' | 'copied' | 'manual'>('idle');
  const timerRef = useRef<number | null>(null);

  const shareUrl = useMemo(() => buildShareUrl(currentBaseUrl(), profile), [profile]);
  const ribbon = ribbonText(profile);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    let cancelled = false;
    setQrError(false);
    QRCode.toDataURL(shareUrl, {
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#101828', light: '#ffffff' },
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
        title: '유도 펄스 — 대회 일정 · IJF 최신 규칙',
        text: ribbon ? `${ribbon} 유도 대회 일정과 최신 규칙 알리미` : '유도 대회 일정과 IJF 최신 규칙 알리미',
        url: shareUrl,
      });
    } catch {
      /* 사용자가 공유를 취소한 경우 */
    }
  };

  const isDefault = !profile.dojo && !profile.master && !profile.message;

  return (
    <section className="tab-panel" aria-labelledby="gift-title">
      <div className="page-head">
        <h1 id="gift-title" className="page-title">
          관장님께 선물하기
        </h1>
        <p className="page-desc">
          도장 이름과 관장님 성함을 넣으면 앱 위에 전용 배지가 뜨고, 그 내용이 담긴 링크와 QR 코드가 바로
          만들어집니다. 링크를 보내거나 QR을 인쇄해 건네면 됩니다.
        </p>
      </div>

      <div className="gift-preview" data-testid="gift-preview">
        <p className="gift-preview-kicker">선물 배지 미리보기</p>
        <p className="gift-preview-to">
          {ribbon ? `TO. ${ribbon}` : '도장 이름과 관장님 성함을 입력해 보세요'}
        </p>
        <p className="gift-preview-msg">
          {profile.message || '대회 일정과 최신 규칙을 한곳에서 — 유도 펄스'}
        </p>
        <p className="gift-preview-sign">유도 펄스 · 유도 대회 일정 &amp; IJF 규칙 알리미</p>
      </div>

      <div className="form-card">
        <label className="field">
          <span className="field-label">도장 이름</span>
          <input
            type="text"
            value={profile.dojo}
            maxLength={MAX_LEN.dojo}
            placeholder="예: 한길유도관"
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
            <button type="button" className="btn btn-ghost" onClick={() => onChange({ ...EMPTY_PROFILE })}>
              입력 지우기
            </button>
          </div>
        )}
      </div>

      <div className="share-card">
        <h2 className="section-title">공유 링크</h2>
        <div className="share-url-row">
          <input
            className="share-url"
            type="text"
            readOnly
            aria-label="선물 공유 링크"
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
          {copied === 'copied' && '선물 링크를 복사했어요. 카카오톡·문자로 보내보세요.'}
          {copied === 'manual' && '클립보드에 바로 복사할 수 없어요. 위 링크를 길게 눌러 복사하세요.'}
        </p>
      </div>

      <div className="qr-card">
        <h2 className="section-title">QR 코드</h2>
        <div className="qr-box">
          {qrDataUrl ? (
            <img className="qr-img" src={qrDataUrl} alt="관장님께 보낼 선물 링크 QR 코드" width={220} height={220} />
          ) : qrError ? (
            <p className="qr-fallback">QR 코드를 만들지 못했습니다. 위 공유 링크를 대신 보내세요.</p>
          ) : (
            <p className="qr-loading">QR 코드를 만드는 중…</p>
          )}
        </div>
        {qrDataUrl && (
          <div className="qr-actions">
            <a className="btn btn-ghost" href={qrDataUrl} download="judo-pulse-qr.png">
              <DownloadIcon size={17} />
              QR 이미지 저장
            </a>
          </div>
        )}
        <p className="qr-hint">인쇄해서 도장에 붙여 두거나, 사진으로 보내도 바로 열립니다.</p>
      </div>

      <details className="install-guide">
        <summary>
          <SmartphoneIcon size={19} />
          홈 화면에 앱처럼 추가하는 방법
        </summary>
        <ol>
          <li>
            <strong>iPhone · Safari</strong>: 아래 공유 버튼을 누르고 <em>홈 화면에 추가</em>를 선택합니다.
          </li>
          <li>
            <strong>Android · Chrome</strong>: 오른쪽 위 메뉴(⋮)를 누르고 <em>앱 설치</em> 또는 <em>홈 화면에 추가</em>를
            선택합니다.
          </li>
          <li>추가하면 인터넷이 약해도 저장된 일정·규칙을 열 수 있고, 아이콘으로 바로 실행됩니다.</li>
        </ol>
      </details>
    </section>
  );
}
