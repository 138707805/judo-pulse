import type { ResolvedTheme } from '../lib/theme';
import type { GiftProfile } from '../lib/share';
import { ribbonText } from '../lib/share';
import { DownloadIcon, MoonIcon, SettingsIcon, SunIcon } from './Icons';
import { JustJudoEmblem } from './Brand';

interface HeaderProps {
  profile: GiftProfile;
  resolvedTheme: ResolvedTheme;
  onToggleTheme: () => void;
  /** 설정 패널(글자 크기·테마·출처·배지 문구) 열기 */
  onOpenSettings: () => void;
  /** beforeinstallprompt 를 받은 경우 헤더에서 바로 원터치 설치 */
  canInstall?: boolean;
  onInstall?: () => void;
}

export function Header({
  profile,
  resolvedTheme,
  onToggleTheme,
  onOpenSettings,
  canInstall = false,
  onInstall,
}: HeaderProps) {
  const ribbon = ribbonText(profile);
  const isDark = resolvedTheme === 'dark';

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="brand-block">
          <span className="brand-mark" aria-hidden="true">
            <JustJudoEmblem size={40} decorative />
          </span>
          <div className="brand-text">
            <p className="brand-title">저스트 유도 뉴스</p>
            <p className="brand-sub">JUST JUDO NEWS</p>
          </div>
        </div>
        <div className="header-actions">
          {canInstall && (
            <button type="button" className="install-head-btn" onClick={onInstall} aria-label="앱으로 설치">
              <DownloadIcon size={18} />
              <span>앱으로 설치</span>
            </button>
          )}
          <button
            type="button"
            className="icon-btn theme-toggle"
            onClick={onToggleTheme}
            aria-label={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
            title={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
          >
            {isDark ? <SunIcon size={21} /> : <MoonIcon size={21} />}
          </button>
          <button
            type="button"
            className="icon-btn settings-open-btn"
            onClick={onOpenSettings}
            aria-label="설정"
            title="설정"
            aria-haspopup="dialog"
            data-testid="settings-open-header"
          >
            <SettingsIcon size={21} />
          </button>
        </div>
      </div>

      {ribbon && (
        <div className="gift-ribbon" role="status" aria-label="선물 배지">
          <span className="ribbon-dot" aria-hidden="true" />
          <span className="ribbon-text">TO. {ribbon}</span>
          {profile.message && <span className="ribbon-msg">{profile.message}</span>}
        </div>
      )}
    </header>
  );
}
