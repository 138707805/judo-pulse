import { useCallback, useEffect, useState } from 'react';
import {
  readBannerDismissed,
  saveBannerDismissed,
  isIosDevice,
  isStandaloneMode,
  type BeforeInstallPromptEvent,
} from '../lib/install';
import { CloseIcon, DownloadIcon, ShareIcon, SmartphoneIcon } from './Icons';

export interface InstallController {
  /** beforeinstallprompt 를 받아 바로 설치 버튼을 제공할 수 있는지 */
  canInstall: boolean;
  /** 이미 홈 화면 앱으로 열고 있는지 */
  standalone: boolean;
  isIos: boolean;
  /** 첫 화면 설치 배너를 닫았는지 */
  dismissed: boolean;
  /** iPhone·안드로이드 설치 안내 시트가 열려 있는지 */
  sheetOpen: boolean;
  promptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  dismissBanner: () => void;
  openGuide: () => void;
  closeGuide: () => void;
  /** iPhone·안드로이드 2단계 설치 안내 (공유·설치 탭에서도 표시) */
  openGuideForInstall: () => void;
}

export function useInstallPrompt(): InstallController {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState<boolean>(() => isStandaloneMode());
  const [isIos] = useState<boolean>(() => isIosDevice());
  const [dismissed, setDismissed] = useState<boolean>(() => readBannerDismissed());
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      // 브라우저 기본 미니 배너 대신 우리 버튼으로 설치하게 한다
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setStandalone(true);
      setSheetOpen(false);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferred) return 'unavailable';
    try {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      setDeferred(null);
      setSheetOpen(false);
      return choice.outcome;
    } catch {
      return 'unavailable';
    }
  }, [deferred]);

  const dismissBanner = useCallback(() => {
    setDismissed(true);
    saveBannerDismissed();
  }, []);

  const openGuide = useCallback(() => setSheetOpen(true), []);
  const closeGuide = useCallback(() => setSheetOpen(false), []);

  return {
    canInstall: Boolean(deferred) && !standalone,
    standalone,
    isIos,
    dismissed,
    sheetOpen,
    promptInstall,
    dismissBanner,
    openGuide,
    closeGuide,
    openGuideForInstall: openGuide,
  };
}

interface InstallBannerProps {
  install: InstallController;
}

/** 첫 화면 상단의 앱 설치 배너 — 한 번 누르면 바로 설치, iPhone 은 2단계 안내 */
export function InstallBanner({ install }: InstallBannerProps) {
  if (install.standalone || install.dismissed) return null;

  return (
    <div className="install-banner" data-testid="install-banner" role="region" aria-label="앱 설치 안내">
      <span className="install-banner-icon" aria-hidden="true">
        <SmartphoneIcon size={22} />
      </span>
      <div className="install-banner-text">
        <p className="install-banner-title">홈 화면에 추가하고 앱처럼 열기</p>
        <p className="install-banner-sub">
          {install.canInstall ? '아래 버튼 한 번이면 돼요.' : '주소창 없이 아이콘으로 바로 열려요.'}
        </p>
      </div>
      {install.canInstall ? (
        <button type="button" className="btn btn-primary install-banner-btn" onClick={() => void install.promptInstall()}>
          <DownloadIcon size={17} />
          앱으로 설치
        </button>
      ) : (
        <button type="button" className="btn btn-ghost install-banner-btn" onClick={install.openGuide}>
          설치 방법
        </button>
      )}
      <button
        type="button"
        className="install-banner-close"
        aria-label="설치 안내 닫기"
        onClick={install.dismissBanner}
      >
        <CloseIcon size={18} />
      </button>
    </div>
  );
}

interface InstallGuideSheetProps {
  install: InstallController;
}

/** iPhone Safari 등에서는 2단계로 간단히 알려주는 설치 안내 시트 */
export function InstallGuideSheet({ install }: InstallGuideSheetProps) {
  const { sheetOpen, closeGuide } = install;

  useEffect(() => {
    if (!sheetOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeGuide();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen, closeGuide]);

  if (!sheetOpen) return null;

  return (
    <div className="sheet-backdrop" data-testid="install-sheet-backdrop" onClick={closeGuide}>
      <div
        className="install-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-sheet-title"
        data-testid="install-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="install-sheet-head">
          <h2 id="install-sheet-title" className="install-sheet-title">
            홈 화면에 앱처럼 추가하기
          </h2>
          <button type="button" className="icon-btn" aria-label="닫기" onClick={closeGuide}>
            <CloseIcon size={19} />
          </button>
        </div>

        {install.canInstall && (
          <button
            type="button"
            className="btn btn-primary install-sheet-cta"
            onClick={() => void install.promptInstall()}
          >
            <DownloadIcon size={17} />
            앱으로 설치
          </button>
        )}

        <section className={`install-sheet-block${install.isIos ? ' is-detected' : ''}`}>
          <h3 className="install-sheet-sub">
            <ShareIcon size={17} />
            iPhone · Safari (2단계)
          </h3>
          <ol className="install-steps">
            <li>
              <span className="step-num" aria-hidden="true">
                1
              </span>
              <span>
                사파리 <strong>하단 가운데의 공유 버튼</strong>(네모 위 ↑)을 누릅니다.
              </span>
            </li>
            <li>
              <span className="step-num" aria-hidden="true">
                2
              </span>
              <span>
                목록에서 <em>홈 화면에 추가</em>를 선택하고 오른쪽 위 <em>추가</em>를 누릅니다.
              </span>
            </li>
          </ol>
        </section>

        <section className={`install-sheet-block${!install.isIos ? ' is-detected' : ''}`}>
          <h3 className="install-sheet-sub">
            <SmartphoneIcon size={17} />
            Android · Chrome (2단계)
          </h3>
          <ol className="install-steps">
            <li>
              <span className="step-num" aria-hidden="true">
                1
              </span>
              <span>
                크롬 오른쪽 위 <strong>메뉴(⋮)</strong>를 누릅니다. (또는 위의 <em>앱으로 설치</em> 버튼)
              </span>
            </li>
            <li>
              <span className="step-num" aria-hidden="true">
                2
              </span>
              <span>
                <em>앱 설치</em> 또는 <em>홈 화면에 추가</em>를 선택합니다.
              </span>
            </li>
          </ol>
        </section>

        <p className="install-sheet-note">
          추가하면 아이콘으로 바로 열리고, 인터넷이 약해도 저장된 일정·규칙을 볼 수 있어요.
        </p>

        <button type="button" className="btn btn-ghost install-sheet-close" onClick={closeGuide}>
          닫기
        </button>
      </div>
    </div>
  );
}
