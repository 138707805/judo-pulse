import { useEffect, useRef } from 'react';
import type { GiftProfile } from '../lib/share';
import { DEFAULT_DOJO_NAME, DEFAULT_PROFILE, MAX_LEN, ribbonText, withHonorific } from '../lib/share';
import {
  FONT_SIZE_OPTIONS,
  fontSizePx,
  normalizeFontSize,
  type FontSizeLevel,
} from '../lib/fontSize';
import type { ThemeSetting } from '../lib/theme';
import { EVENTS } from '../data/events';
import { DATA_VERIFIED_AT, OFFICIAL_SOURCES } from '../data/sources';
import { LAST_SYNC_LABEL, SYNC_META, countOkSources, sourceStatusLabel } from '../data/sync';
import { CloseIcon, ExternalIcon, SettingsIcon } from './Icons';
import { JustJudoEmblem } from './Brand';

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  fontSize: FontSizeLevel;
  onFontSizeChange: (level: FontSizeLevel) => void;
  themeSetting: ThemeSetting;
  onThemeChange: (setting: ThemeSetting) => void;
  profile: GiftProfile;
  onProfileChange: (next: GiftProfile) => void;
}

const THEME_OPTIONS: { id: ThemeSetting; label: string; hint: string }[] = [
  { id: 'system', label: '시스템', hint: '기기 설정' },
  { id: 'light', label: '라이트', hint: '밝은 화면' },
  { id: 'dark', label: '다크', hint: '어두운 화면' },
];

export function SettingsPanel({
  open,
  onClose,
  fontSize,
  onFontSizeChange,
  themeSetting,
  onThemeChange,
  profile,
  onProfileChange,
}: SettingsPanelProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const level = normalizeFontSize(fontSize);
  const currentFont = FONT_SIZE_OPTIONS.find((o) => o.id === level) ?? FONT_SIZE_OPTIONS[1];
  const ribbon = ribbonText(profile);
  const isDefault =
    profile.dojo === DEFAULT_PROFILE.dojo &&
    profile.master === DEFAULT_PROFILE.master &&
    profile.message === DEFAULT_PROFILE.message;

  const updateProfile = (key: keyof GiftProfile, value: string) => {
    onProfileChange({ ...profile, [key]: value });
  };

  return (
    <div
      className="sheet-backdrop settings-backdrop"
      data-testid="settings-backdrop"
      onClick={onClose}
    >
      <div
        className="settings-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        data-testid="settings-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-head">
          <div className="settings-head-title">
            <span className="settings-head-icon" aria-hidden="true">
              <SettingsIcon size={19} />
            </span>
            <div>
              <p className="settings-kicker">저스트 유도 뉴스</p>
              <h2 id="settings-title" className="settings-title">
                설정
              </h2>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="icon-btn"
            aria-label="설정 닫기"
            onClick={onClose}
          >
            <CloseIcon size={19} />
          </button>
        </div>

        <div className="settings-body" data-testid="settings-body">
          <section className="settings-section" aria-labelledby="settings-font-title">
            <div className="settings-section-head">
              <h3 id="settings-font-title" className="settings-section-title">
                글자 크기
              </h3>
              <span className="settings-section-value" data-testid="settings-font-value">
                {currentFont.label} · {fontSizePx(level)}px 기준
              </span>
            </div>
            <div className="segmented segmented-4" role="group" aria-label="글자 크기">
              {FONT_SIZE_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`segmented-btn${level === o.id ? ' is-active' : ''}`}
                  aria-pressed={level === o.id}
                  title={o.hint}
                  data-testid={`font-size-${o.id}`}
                  onClick={() => onFontSizeChange(o.id)}
                >
                  <span
                    className="segmented-sample"
                    aria-hidden="true"
                    style={{ fontSize: `${o.px + 2}px` }}
                  >
                    가
                  </span>
                  <span className="segmented-label">{o.label}</span>
                </button>
              ))}
            </div>
            <p className="settings-hint">바꾸는 즉시 앱 전체 글자 크기에 적용되고, 이 기기에 저장됩니다.</p>
          </section>

          <section className="settings-section" aria-labelledby="settings-theme-title">
            <div className="settings-section-head">
              <h3 id="settings-theme-title" className="settings-section-title">
                테마
              </h3>
              <span className="settings-section-value" data-testid="settings-theme-value">
                {THEME_OPTIONS.find((t) => t.id === themeSetting)?.label ?? '시스템'}
              </span>
            </div>
            <div className="segmented segmented-3" role="group" aria-label="테마">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`segmented-btn${themeSetting === t.id ? ' is-active' : ''}`}
                  aria-pressed={themeSetting === t.id}
                  title={t.hint}
                  data-testid={`theme-${t.id}`}
                  onClick={() => onThemeChange(t.id)}
                >
                  <span className="segmented-label">{t.label}</span>
                  <span className="segmented-sub">{t.hint}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="settings-section" aria-labelledby="settings-badge-title">
            <div className="settings-section-head">
              <h3 id="settings-badge-title" className="settings-section-title">
                배지 문구
              </h3>
              <span className="settings-section-value" data-testid="settings-badge-preview">
                {ribbon ? `TO. ${ribbon}` : '도장 이름을 입력해 주세요'}
              </span>
            </div>
            <div className="settings-badge-preview" aria-hidden="true">
              <JustJudoEmblem size={24} decorative />
              <span>TO. {ribbon || '저스트 유도 관장님께'}</span>
            </div>
            <div className="settings-fields">
              <label className="field">
                <span className="field-label">도장 이름</span>
                <input
                  type="text"
                  value={profile.dojo}
                  maxLength={MAX_LEN.dojo}
                  placeholder={`예: ${DEFAULT_DOJO_NAME}`}
                  onChange={(e) => updateProfile('dojo', e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">관장님 성함</span>
                <input
                  type="text"
                  value={profile.master}
                  maxLength={MAX_LEN.master}
                  placeholder={withHonorific('예: 김도현')}
                  onChange={(e) => updateProfile('master', e.target.value)}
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
                  onChange={(e) => updateProfile('message', e.target.value)}
                />
              </label>
            </div>
            <div className="settings-badge-actions">
              <span className="settings-hint settings-badge-default">
                기본값: TO. 저스트 유도 관장님께
              </span>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onProfileChange({ ...DEFAULT_PROFILE })}
                disabled={isDefault}
                data-testid="settings-badge-reset"
              >
                기본값 초기화
              </button>
            </div>
          </section>

          <section className="settings-section" aria-labelledby="settings-sources-title">
            <div className="settings-section-head">
              <h3 id="settings-sources-title" className="settings-section-title">
                출처 및 데이터 기준일
              </h3>
              <span className="settings-verified" data-testid="settings-verified-at">
                마지막 확인일 {DATA_VERIFIED_AT} (KST)
              </span>
            </div>
            <p className="settings-sources-note">
              대회 일정과 규칙 변경은 아래 공식 자료를 기준으로 정리했습니다. 신청·지도 전에 원문을
              확인하세요.
            </p>

            <div className="sync-status" data-testid="sync-status">
              <div className="sync-status-head">
                <h4 className="sync-status-title">자동 수집 현황</h4>
                <span className="sync-last" data-testid="settings-last-synced">
                  마지막 자동 수집 {LAST_SYNC_LABEL}
                </span>
              </div>
              <p className="sync-summary" data-testid="settings-sync-summary">
                소스 {countOkSources(SYNC_META.sources).ok}/{SYNC_META.sources.length} 정상 · 자동 수집{' '}
                {SYNC_META.totals?.events ?? 0}건 (경기도 {SYNC_META.totals?.gyeonggi ?? 0} · 예정{' '}
                {SYNC_META.totals?.upcoming ?? 0}) · 앱 일정 {EVENTS.length}건
                {SYNC_META.linkChecks
                  ? ` · 공식 출처 링크 ${SYNC_META.linkChecks.ok}/${SYNC_META.linkChecks.total} 정상`
                  : ''}
              </p>
              <ul className="sync-sources" data-testid="sync-sources">
                {SYNC_META.sources.map((src) => (
                  <li
                    key={src.id}
                    className={`sync-source sync-source-${src.status}`}
                    data-testid={`sync-source-${src.id}`}
                  >
                    <span className="sync-dot" aria-hidden="true" />
                    <div className="sync-source-main">
                      <div className="sync-source-top">
                        <strong>{src.name}</strong>
                        <span className={`sync-badge sync-badge-${src.status}`}>
                          {sourceStatusLabel(src.status)}
                        </span>
                        <span className="sync-count">{src.count}건</span>
                      </div>
                      <p className="sync-note">{src.note}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="settings-hint">
                매일 자동으로 다시 수집하며, 일시적으로 실패한 소스는 직전에 검증된 데이터를 그대로 유지합니다.
              </p>
            </div>
            <ul className="settings-sources" data-testid="settings-sources">
              {OFFICIAL_SOURCES.map((group) => (
                <li key={group.id} className="settings-source-group" data-testid={`source-${group.id}`}>
                  <div className="settings-source-org">
                    <strong>{group.organization}</strong>
                    <span>{group.role}</span>
                  </div>
                  <ul className="settings-source-links">
                    {group.links.map((link) => (
                      <li key={link.url}>
                        <a href={link.url} target="_blank" rel="noreferrer noopener">
                          <span>{link.label}</span>
                          <ExternalIcon size={13} />
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            <p className="settings-hint">
              자료 확인일은 {DATA_VERIFIED_AT} 이며, 자동 수집으로 새 일정이 추가·갱신됩니다. 일정·규칙은 주최 측
              공지에 따라 바뀔 수 있습니다.
            </p>
          </section>
        </div>

        <button type="button" className="btn btn-primary settings-done" onClick={onClose}>
          닫기
        </button>
      </div>
    </div>
  );
}
