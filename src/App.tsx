import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { TabNav } from './components/TabNav';
import { ScheduleTab } from './components/ScheduleTab';
import { RulesTab } from './components/RulesTab';
import { GiftTab } from './components/GiftTab';
import type { TabId } from './types';
import { toKstDateString } from './lib/dday';
import {
  DEFAULT_PROFILE,
  PROFILE_STORAGE_KEY,
  mergeProfile,
  profileFromSearch,
  sanitizeProfile,
  type GiftProfile,
} from './lib/share';
import { JustJudoEmblem } from './components/Brand';
import {
  applyTheme,
  readTheme,
  resolveTheme,
  saveTheme,
  type ResolvedTheme,
  type ThemeSetting,
} from './lib/theme';
import { VERIFIED_AT } from './data/events';

function readTabFromUrl(): TabId {
  if (typeof window === 'undefined') return 'schedule';
  const t = new URLSearchParams(window.location.search).get('tab');
  if (t === 'rules' || t === 'gift' || t === 'schedule') return t;
  return 'schedule';
}

function loadStoredProfile(): GiftProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const stored = sanitizeProfile(JSON.parse(raw) as Partial<GiftProfile>);
    if (!stored.dojo && !stored.master && !stored.message) return { ...DEFAULT_PROFILE };
    return stored;
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

function loadInitialProfile(): GiftProfile {
  const search = typeof window !== 'undefined' ? window.location.search : '';
  return mergeProfile(loadStoredProfile(), profileFromSearch(search));
}

export default function App() {
  const [tab, setTab] = useState<TabId>(readTabFromUrl);
  const [profile, setProfile] = useState<GiftProfile>(loadInitialProfile);
  const [today] = useState<string>(() => toKstDateString(new Date()));
  const [themeSetting, setThemeSetting] = useState<ThemeSetting>(() => readTheme());
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => resolveTheme(readTheme()));

  // 테마 적용
  useEffect(() => {
    setResolvedTheme(applyTheme(themeSetting));
  }, [themeSetting]);

  useEffect(() => {
    if (themeSetting !== 'system' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setResolvedTheme(applyTheme('system'));
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    return undefined;
  }, [themeSetting]);

  // 선물 프로필 저장
  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(sanitizeProfile(profile)));
    } catch {
      /* ignore */
    }
  }, [profile]);

  // 탭·선물 파라미터를 주소창에 맞추되, 브라우저 뒤로가기 기록은 남기지 않는다 (replaceState)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (tab === 'schedule') url.searchParams.delete('tab');
    else url.searchParams.set('tab', tab);

    const clean = sanitizeProfile(profile);
    // 기본 도장 배지(박달 저스트유도짐)는 주소창을 더럽히지 않도록 파라미터에서 뺀다.
    if (clean.dojo && clean.dojo !== DEFAULT_PROFILE.dojo) url.searchParams.set('dojo', clean.dojo);
    else url.searchParams.delete('dojo');
    if (clean.master) url.searchParams.set('master', clean.master);
    else url.searchParams.delete('master');
    if (clean.message) url.searchParams.set('msg', clean.message);
    else url.searchParams.delete('msg');

    const next = `${url.pathname}${url.search}${url.hash}`;
    const cur = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (next !== cur) window.history.replaceState(window.history.state, '', next);
  }, [tab, profile]);

  const toggleTheme = () => {
    const next: ThemeSetting = resolvedTheme === 'dark' ? 'light' : 'dark';
    setThemeSetting(next);
    saveTheme(next);
  };

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        본문으로 건너뛰기
      </a>
      <Header profile={profile} resolvedTheme={resolvedTheme} onToggleTheme={toggleTheme} />
      <TabNav active={tab} onChange={setTab} />

      <main id="main" className="main">
        {tab === 'schedule' && <ScheduleTab today={today} />}
        {tab === 'rules' && <RulesTab />}
        {tab === 'gift' && <GiftTab profile={profile} onChange={setProfile} />}
      </main>

      <footer className="site-footer">
        <p className="footer-brand">
          <JustJudoEmblem size={22} decorative />
          <span>
            저스트 유도 뉴스 <em>JUST JUDO NEWS</em>
          </span>
        </p>
        <p>박달 저스트유도짐 · 대한유도회·IJF 공식 자료 기반</p>
        <p>자료 확인일 {VERIFIED_AT} (KST) · 일정과 규칙은 주최 측 공지에 따라 바뀔 수 있습니다.</p>
      </footer>
    </div>
  );
}
