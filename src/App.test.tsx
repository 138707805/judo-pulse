import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { EVENTS } from './data/events';
import { RULES } from './data/rules';
import { matchesEventQuery } from './components/ScheduleTab';
import { matchesRuleQuery } from './components/RulesTab';
import { FAVORITES_STORAGE_KEY } from './lib/favorites';
import { INSTALL_DISMISS_KEY, type BeforeInstallPromptEvent } from './lib/install';

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn(async () => 'data:image/png;base64,ZmFrZQ=='),
  },
}));

function setUrl(path: string) {
  window.history.replaceState({}, '', path);
}

function makeBeforeInstallPrompt() {
  const event = new Event('beforeinstallprompt') as BeforeInstallPromptEvent;
  Object.defineProperty(event, 'prompt', { value: vi.fn(async () => undefined) });
  Object.defineProperty(event, 'userChoice', {
    value: Promise.resolve({ outcome: 'accepted' as const, platform: 'web' }),
  });
  Object.defineProperty(event, 'platforms', { value: ['web'] });
  return event;
}

describe('<App />', () => {
  const originalUA = navigator.userAgent;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-18T03:00:00Z')); // KST 2026-12-18 12:00
    localStorage.clear();
    setUrl('/');
    Object.defineProperty(navigator, 'userAgent', { value: originalUA, configurable: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('첫 화면에 저스트 유도 뉴스 브랜드, 한 줄 앱 소개와 기본 도장 배지를 보여준다', () => {
    render(<App />);

    expect(screen.getAllByText('저스트 유도 뉴스').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('JUST JUDO NEWS').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByTestId('purpose-line').textContent).toBe(
      '국내외 유도 대회 일정과 IJF 최신 개정 규칙을 한눈에',
    );
    const ribbon = screen.getByRole('status', { name: '선물 배지' });
    expect(ribbon.textContent).toContain('TO. 저스트 유도 관장님께');
    // 기본 도장명은 주소창 파라미터를 더럽히지 않는다
    expect(window.location.search).not.toContain('dojo=');
  });

  it('첫 화면에 다가오는 대회 히어로와 전체 일정(기본+자동수집+경기도)을 보여준다', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: '유도 대회 일정' })).toBeTruthy();
    const hero = screen.getByTestId('hero-card');
    expect(within(hero).getByText('다가오는 대회')).toBeTruthy();
    expect(within(hero).getByText('D-DAY')).toBeTruthy();
    expect(within(hero).getByText(/2026 두샨베 세계마스터스/)).toBeTruthy();
    expect(EVENTS.length).toBeGreaterThanOrEqual(39);
    expect(screen.getAllByTestId('event-card')).toHaveLength(EVENTS.length);
    expect(screen.getByText(/2027 동트는 동해 생활체육전국유도대회/)).toBeTruthy();
    // 경기도·시군 지난 대회도 '최근에 열린 대회'로 함께 보인다
    expect(screen.getByTestId('past-section')).toBeTruthy();
    expect(screen.getByText(/2026 수원특례시장배 유도대회/)).toBeTruthy();
  });

  it('분류 필터(전체·전국·국제·경기도·시군·생활체육)가 목록을 걸러낸다', async () => {
    const user = userEvent.setup();
    render(<App />);

    const filters = screen.getByRole('group', { name: '대회 분류 필터' });
    const national = EVENTS.filter((e) => (e.scope ?? 'national') === 'national');
    const gyeonggi = EVENTS.filter((e) => e.scope === 'gyeonggi');
    const lifestyle = EVENTS.filter((e) => e.category === 'lifestyle');
    expect(gyeonggi.length).toBeGreaterThanOrEqual(10);

    await user.click(within(filters).getByRole('button', { name: /^전국·국제/ }));
    let cards = screen.getAllByTestId('event-card');
    expect(cards).toHaveLength(national.length);
    expect(cards.every((c) => c.getAttribute('data-scope') === 'national')).toBe(true);

    await user.click(within(filters).getByRole('button', { name: /^경기도·시군/ }));
    cards = screen.getAllByTestId('event-card');
    expect(cards).toHaveLength(gyeonggi.length);
    expect(cards.every((c) => c.getAttribute('data-scope') === 'gyeonggi')).toBe(true);
    expect(screen.getByTestId('gyeonggi-hint')).toBeTruthy();
    expect(screen.getByTestId('past-section')).toBeTruthy();
    expect(screen.getAllByText('경기도·시군').length).toBeGreaterThanOrEqual(gyeonggi.length);
    expect(screen.getByText(/2026년 제2회 성남시장배 유도대회/)).toBeTruthy();
    expect(screen.getByText(/2026 경기도지사배 유도대회/)).toBeTruthy();
    expect(screen.getByText(/제50회 추계 경기도회장배 유도대회/)).toBeTruthy();
    expect(screen.getAllByText(/생활체육부/).length).toBeGreaterThanOrEqual(1);

    await user.click(within(filters).getByRole('button', { name: /^생활체육/ }));
    cards = screen.getAllByTestId('event-card');
    expect(cards).toHaveLength(lifestyle.length);
    expect(cards.every((c) => c.getAttribute('data-category') === 'lifestyle')).toBe(true);

    await user.click(within(filters).getByRole('button', { name: /^전체/ }));
    expect(screen.getAllByTestId('event-card')).toHaveLength(EVENTS.length);
  });

  it('대회 일정 검색이 대회명·장소·도시로 걸러내고 검색어를 지우면 되돌아온다', async () => {
    const user = userEvent.setup();
    render(<App />);

    const search = screen.getByLabelText('대회 검색');
    await user.type(search, '부산');
    const expected = EVENTS.filter((e) => matchesEventQuery(e, '부산'));
    expect(expected.length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByTestId('event-card')).toHaveLength(expected.length);
    expect(screen.getByText(/2026 부산광역시 회장배 유도대회/)).toBeTruthy();
    // 검색 중에는 다가오는 대회 히어로를 숨긴다
    expect(screen.queryByTestId('hero-card')).toBeNull();
    expect(screen.getByText(/‘부산’ 검색 결과/)).toBeTruthy();

    await user.clear(search);
    await user.type(search, '프랑스파리');
    const empty = screen.getByTestId('schedule-empty');
    expect(empty).toBeTruthy();
    await user.click(within(empty).getByRole('button', { name: '검색어 지우기' }));
    expect(screen.getAllByTestId('event-card')).toHaveLength(EVENTS.length);
    expect(screen.getByTestId('hero-card')).toBeTruthy();
  });

  it('빠른 검색어 칩을 누르면 검색어가 채워지고 다시 누르면 해제된다', async () => {
    const user = userEvent.setup();
    render(<App />);

    const chips = within(screen.getByLabelText('빠른 검색어'));
    await user.click(chips.getByRole('button', { name: '그랜드슬램' }));
    expect((screen.getByLabelText('대회 검색') as HTMLInputElement).value).toBe('그랜드슬램');
    const grandSlam = EVENTS.filter((e) => matchesEventQuery(e, '그랜드슬램')).length;
    expect(screen.getAllByTestId('event-card')).toHaveLength(grandSlam);

    await user.click(chips.getByRole('button', { name: '그랜드슬램' }));
    expect(screen.getAllByTestId('event-card')).toHaveLength(EVENTS.length);
  });

  it('탭을 바꾸면 replaceState만 쓰고 pushState로 뒤로가기 기록을 쌓지 않는다', async () => {
    const user = userEvent.setup();
    const pushSpy = vi.spyOn(window.history, 'pushState');
    const replaceSpy = vi.spyOn(window.history, 'replaceState');
    render(<App />);

    await user.click(screen.getByRole('button', { name: '규칙 변경' }));
    expect(screen.getByRole('heading', { level: 1, name: 'IJF 최신 경기규칙 변경' })).toBeTruthy();
    expect(window.location.search).toContain('tab=rules');
    expect(pushSpy).not.toHaveBeenCalled();
    expect(replaceSpy).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '규칙 변경' }).getAttribute('aria-current')).toBe('page');

    await user.click(screen.getByRole('button', { name: '공유·설치' }));
    expect(window.location.search).toContain('tab=gift');
    expect(pushSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: '대회 일정' }));
    expect(window.location.search).not.toContain('tab=');
    expect(pushSpy).not.toHaveBeenCalled();
  });

  it('규칙 변경 탭: 핵심 Top 5와 22개 아코디언 카드가 있고 분류 필터가 동작한다', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '규칙 변경' }));
    expect(screen.getAllByTestId('rule-card')).toHaveLength(22);
    expect(screen.getAllByTestId('core-item')).toHaveLength(5);
    const core = screen.getByTestId('core-summary');
    expect(within(core).getByText('핵심 변경 Top 5')).toBeTruthy();
    expect(within(core).getByText('유효(Yuko) 점수 부활 — 세 번째 득점')).toBeTruthy();

    // 기본은 접힌 상태 — 상세(기존/변경 후/지도 포인트)는 보이지 않는다
    expect(screen.queryAllByText('기존')).toHaveLength(0);
    expect(screen.queryAllByText('변경 후')).toHaveLength(0);
    expect(screen.queryAllByText('도장 지도 포인트')).toHaveLength(0);
    expect(screen.getAllByTestId('rule-card').every((c) => c.getAttribute('data-open') === 'false')).toBe(true);
    // 접힌 카드에도 한 줄 핵심(변경 후 요약)은 보인다
    expect(screen.getByText(/유효 부활\. 측면·근측면 착지/)).toBeTruthy();

    const filters = screen.getByRole('group', { name: '규칙 분류 필터' });
    await user.click(within(filters).getByRole('button', { name: /^골든스코어/ }));
    const golden = screen.getAllByTestId('rule-card');
    expect(golden).toHaveLength(2);
    expect(golden.every((c) => c.getAttribute('data-category') === 'golden')).toBe(true);

    await user.click(within(filters).getByRole('button', { name: /^득점/ }));
    expect(screen.getAllByTestId('rule-card')).toHaveLength(5);

    await user.click(within(filters).getByRole('button', { name: /^잡기/ }));
    expect(screen.getAllByTestId('rule-card')).toHaveLength(5);

    await user.click(within(filters).getByRole('button', { name: /^반칙·지도/ }));
    expect(screen.getAllByTestId('rule-card')).toHaveLength(10);

    await user.click(within(filters).getByRole('button', { name: /^전체/ }));
    expect(screen.getAllByTestId('rule-card')).toHaveLength(22);
  });

  it('규칙 카드를 누르면 기존 vs 변경 후·도장 지도 포인트 상세가 펼쳐지고, 모두 펼치기/접기가 동작한다', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '규칙 변경' }));

    const firstCard = screen.getAllByTestId('rule-card')[0];
    const toggle = within(firstCard).getByRole('button', { expanded: false });
    await user.click(toggle);
    expect(within(firstCard).getByRole('button', { expanded: true })).toBeTruthy();
    expect(firstCard.getAttribute('data-open')).toBe('true');
    expect(within(firstCard).getByText('기존')).toBeTruthy();
    expect(within(firstCard).getByText('변경 후')).toBeTruthy();
    expect(within(firstCard).getByText('도장 지도 포인트')).toBeTruthy();
    expect(within(firstCard).getAllByRole('link').length).toBeGreaterThanOrEqual(1);

    await user.click(within(firstCard).getByRole('button', { expanded: true }));
    expect(firstCard.getAttribute('data-open')).toBe('false');
    expect(within(firstCard).queryByText('기존')).toBeNull();

    await user.click(screen.getByRole('button', { name: '모두 펼치기' }));
    expect(screen.getAllByTestId('rule-card').every((c) => c.getAttribute('data-open') === 'true')).toBe(true);
    expect(screen.getAllByText('기존')).toHaveLength(22);
    expect(screen.getAllByText('변경 후')).toHaveLength(22);
    expect(screen.getAllByText('도장 지도 포인트')).toHaveLength(22);

    await user.click(screen.getByRole('button', { name: '모두 접기' }));
    expect(screen.getAllByTestId('rule-card').every((c) => c.getAttribute('data-open') === 'false')).toBe(true);
  });

  it('규칙 검색과 인기 키워드 칩(유효·잡기·지도·골든스코어)이 동작하고, Top 5 를 누르면 해당 카드가 펼쳐진다', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '규칙 변경' }));

    const keywords = screen.getByRole('group', { name: '인기 검색어' });
    for (const word of ['유효', '잡기', '지도', '골든스코어']) {
      expect(within(keywords).getByRole('button', { name: word })).toBeTruthy();
    }

    await user.click(within(keywords).getByRole('button', { name: '골든스코어' }));
    expect((screen.getByLabelText('규칙 검색') as HTMLInputElement).value).toBe('골든스코어');
    expect(screen.getAllByTestId('rule-card')).toHaveLength(RULES.filter((r) => matchesRuleQuery(r, '골든스코어')).length);
    expect(screen.getAllByTestId('rule-card').every((c) => c.getAttribute('data-category') === 'golden')).toBe(true);

    await user.click(screen.getByRole('button', { name: '검색어 지우기' }));
    const search = screen.getByLabelText('규칙 검색');
    await user.type(search, '유효');
    const expected = RULES.filter((r) => matchesRuleQuery(r, '유효')).length;
    expect(expected).toBeGreaterThan(0);
    expect(expected).toBeLessThan(22);
    expect(screen.getAllByTestId('rule-card')).toHaveLength(expected);

    await user.clear(search);
    expect(screen.getAllByTestId('rule-card')).toHaveLength(22);

    // 핵심 Top 5 첫 항목 클릭 → 해당 카드가 펼쳐진다
    const firstCore = screen.getAllByTestId('core-item')[0];
    await user.click(firstCore);
    const opened = screen.getAllByTestId('rule-card').find((c) => c.getAttribute('data-open') === 'true');
    expect(opened).toBeTruthy();
    expect(within(opened!).getByText('유효(Yuko) 점수 부활 — 세 번째 득점')).toBeTruthy();
    expect(within(opened!).getByText('기존')).toBeTruthy();
  });

  it('공유·설치 탭: QR·링크가 먼저 보이고 배지 문구는 접힌 패널에서 바꾸면 배지·링크·QR 이 바로 바뀐다', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    render(<App />);
    await user.click(screen.getByRole('button', { name: '공유·설치' }));

    expect(screen.getByRole('heading', { level: 1, name: '공유하고 설치하기' })).toBeTruthy();
    expect(screen.getByTestId('share-card')).toBeTruthy();
    expect(screen.getByTestId('install-card')).toBeTruthy();
    // 배지 편집 패널은 기본이 접힘
    const editor = screen.getByTestId('badge-editor') as HTMLDetailsElement;
    expect(editor.open).toBe(false);
    expect(screen.getByTestId('gift-preview-summary').textContent).toContain('TO. 저스트 유도 관장님께');

    await user.clear(screen.getByLabelText('도장 이름'));
    await user.type(screen.getByLabelText('도장 이름'), '한길유도관');
    await user.type(screen.getByLabelText('관장님 성함'), '김도현');
    await user.type(screen.getByLabelText(/한 줄 메시지/), '늘 감사합니다');

    // 헤더 배지
    const ribbon = screen.getByRole('status', { name: '선물 배지' });
    expect(ribbon.textContent).toContain('한길유도관 김도현 관장님께');
    expect(ribbon.textContent).toContain('늘 감사합니다');
    expect(screen.getByTestId('gift-preview-summary').textContent).toContain('TO. 한길유도관 김도현 관장님께');

    const urlInput = screen.getByLabelText('공유 링크') as HTMLInputElement;
    const parsed = new URL(urlInput.value);
    expect(parsed.origin).toBe(window.location.origin);
    expect(parsed.searchParams.get('dojo')).toBe('한길유도관');
    expect(parsed.searchParams.get('master')).toBe('김도현');
    expect(parsed.searchParams.get('msg')).toBe('늘 감사합니다');

    // QR 코드 생성
    const qrImg = await screen.findByAltText('저스트 유도 뉴스 공유 링크 QR 코드');
    expect(qrImg.getAttribute('src')).toContain('data:image/png');

    // 복사 버튼
    await user.click(screen.getByRole('button', { name: '링크 복사' }));
    expect(writeText).toHaveBeenCalledWith(urlInput.value);
    expect(await screen.findByText(/링크를 복사했어요/)).toBeTruthy();

    // localStorage 에 저장된다
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem('judo-pulse:profile') ?? '{}');
      expect(saved.dojo).toBe('한길유도관');
    });
  });

  it('공유 링크의 파라미터로 열면 배지와 탭이 적용된다 (tab=gift·tab=share 모두)', async () => {
    setUrl(
      '/?tab=share&dojo=%ED%95%9C%EA%B8%B8%EC%9C%A0%EB%8F%84%EA%B4%80&master=%EA%B9%80%EB%8F%84%ED%98%84&msg=%EA%B0%90%EC%82%AC%ED%95%A9%EB%8B%88%EB%8B%A4',
    );
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: '공유하고 설치하기' })).toBeTruthy();
    const ribbon = screen.getByRole('status', { name: '선물 배지' });
    expect(ribbon.textContent).toContain('한길유도관 김도현 관장님께');
    expect(ribbon.textContent).toContain('감사합니다');
    await screen.findByAltText('저스트 유도 뉴스 공유 링크 QR 코드');
  });

  it('테마 버튼을 누르면 다크 모드로 바뀌고 저장된다', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(document.documentElement.dataset.theme).toBe('light');
    await user.click(screen.getByRole('button', { name: '다크 모드로 전환' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('judo-pulse:theme')).toBe('dark');

    await user.click(screen.getByRole('button', { name: '라이트 모드로 전환' }));
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('설치 배너: beforeinstallprompt 를 받으면 원터치 "앱으로 설치" 버튼이 헤더와 배너에 나타나고 누르면 prompt 를 호출한다', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 이벤트가 없을 때는 아이폰이 아니므로 2단계 안내를 여는 "설치 방법" 버튼이 보인다
    expect(screen.getByTestId('install-banner')).toBeTruthy();
    expect(screen.getByRole('button', { name: '설치 방법' })).toBeTruthy();

    const promptEvent = makeBeforeInstallPrompt();
    act(() => {
      window.dispatchEvent(promptEvent);
    });

    const installButtons = await screen.findAllByRole('button', { name: '앱으로 설치' });
    expect(installButtons.length).toBeGreaterThanOrEqual(2); // 헤더 + 배너
    await user.click(installButtons[0]);
    expect(promptEvent.prompt).toHaveBeenCalledTimes(1);
  });

  it('설치 배너: iPhone Safari 에서는 "설치 방법" 을 누르면 2단계 안내 시트가 열리고 닫힌다', async () => {
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',
      configurable: true,
    });
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '설치 방법' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('홈 화면에 앱처럼 추가하기')).toBeTruthy();
    expect(within(dialog).getByText(/하단 가운데의 공유 버튼/)).toBeTruthy();
    expect(within(dialog).getAllByText(/홈 화면에 추가/).length).toBeGreaterThanOrEqual(2);
    expect(dialog.querySelectorAll('.step-num').length).toBe(4); // iPhone 2단계 + Android 2단계

    await user.click(within(dialog).getAllByRole('button', { name: '닫기' })[0]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('설치 배너 닫기를 누르면 다시 보이지 않고 localStorage 에 저장된다', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '설치 안내 닫기' }));
    expect(screen.queryByTestId('install-banner')).toBeNull();
    expect(localStorage.getItem(INSTALL_DISMISS_KEY)).toBe('1');
  });

  it('설정: 헤더 버튼으로 열고 글자 크기 4단계를 바꾸면 루트 font-size 와 저장소에 즉시 반영된다', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(document.documentElement.style.fontSize).toBe('16px');

    await user.click(screen.getByRole('button', { name: '설정' }));
    const dialog = screen.getByRole('dialog', { name: '설정' });
    expect(within(dialog).getAllByRole('button', { name: '작게' })).toHaveLength(1);
    expect(within(dialog).getByRole('button', { name: '보통' }).getAttribute('aria-pressed')).toBe('true');

    await user.click(within(dialog).getByRole('button', { name: '크게' }));
    expect(document.documentElement.style.fontSize).toBe('18px');
    expect(document.documentElement.dataset.fontSize).toBe('large');
    expect(localStorage.getItem('judo-pulse:font-size')).toBe('large');
    expect(within(dialog).getByTestId('settings-font-value').textContent).toContain('크게');
    expect(within(dialog).getByRole('button', { name: '크게' }).getAttribute('aria-pressed')).toBe('true');

    await user.click(within(dialog).getByRole('button', { name: '아주 크게' }));
    expect(document.documentElement.style.fontSize).toBe('20px');
    expect(localStorage.getItem('judo-pulse:font-size')).toBe('xlarge');

    await user.click(within(dialog).getByRole('button', { name: '작게' }));
    expect(document.documentElement.style.fontSize).toBe('15px');
    expect(localStorage.getItem('judo-pulse:font-size')).toBe('small');

    await user.click(within(dialog).getByRole('button', { name: '보통' }));
    expect(document.documentElement.style.fontSize).toBe('16px');
    expect(localStorage.getItem('judo-pulse:font-size')).toBe('normal');

    await user.click(within(dialog).getByRole('button', { name: '설정 닫기' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('설정: 저장된 글자 크기로 앱을 다시 열면 그 크기로 시작한다', () => {
    localStorage.setItem('judo-pulse:font-size', 'xlarge');
    render(<App />);
    expect(document.documentElement.style.fontSize).toBe('20px');
    expect(document.documentElement.dataset.fontSize).toBe('xlarge');
  });

  it('설정: 테마를 시스템·라이트·다크로 바꾸고 저장한다', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '설정' }));
    const dialog = screen.getByRole('dialog', { name: '설정' });

    await user.click(within(dialog).getByRole('button', { name: /^다크/ }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('judo-pulse:theme')).toBe('dark');
    expect(within(dialog).getByRole('button', { name: /^다크/ }).getAttribute('aria-pressed')).toBe('true');

    await user.click(within(dialog).getByRole('button', { name: /^라이트/ }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('judo-pulse:theme')).toBe('light');

    await user.click(within(dialog).getByRole('button', { name: /^시스템/ }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('judo-pulse:theme')).toBe('system');
    expect(within(dialog).getByTestId('settings-theme-value').textContent).toBe('시스템');
  });

  it('설정: 배지 문구를 바꾸면 헤더 배지에 반영되고 기본값 초기화로 되돌린다', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '설정' }));
    const dialog = screen.getByRole('dialog', { name: '설정' });

    const dojoInput = within(dialog).getByLabelText('도장 이름') as HTMLInputElement;
    expect(dojoInput.value).toBe('저스트 유도');
    expect(within(dialog).getByTestId('settings-badge-preview').textContent).toBe('TO. 저스트 유도 관장님께');
    expect(within(dialog).getByTestId('settings-badge-reset')).toBeDisabled();

    await user.clear(dojoInput);
    await user.type(dojoInput, '한길유도관');
    await user.type(within(dialog).getByLabelText('관장님 성함'), '김도현');
    await user.type(within(dialog).getByLabelText(/한 줄 메시지/), '늘 감사합니다');

    expect(within(dialog).getByTestId('settings-badge-preview').textContent).toBe(
      'TO. 한길유도관 김도현 관장님께',
    );
    const ribbon = screen.getByRole('status', { name: '선물 배지' });
    expect(ribbon.textContent).toContain('TO. 한길유도관 김도현 관장님께');
    expect(ribbon.textContent).toContain('늘 감사합니다');

    const reset = within(dialog).getByTestId('settings-badge-reset');
    expect(reset).not.toBeDisabled();
    await user.click(reset);

    expect(dojoInput.value).toBe('저스트 유도');
    expect((within(dialog).getByLabelText('관장님 성함') as HTMLInputElement).value).toBe('');
    expect(within(dialog).getByTestId('settings-badge-preview').textContent).toBe('TO. 저스트 유도 관장님께');
    expect(screen.getByRole('status', { name: '선물 배지' }).textContent).toContain('TO. 저스트 유도 관장님께');
    expect(within(dialog).getByTestId('settings-badge-reset')).toBeDisabled();
  });

  it('설정: 공유·설치 탭에서도 열 수 있고 공식 출처·마지막 확인일(2026-12-18)을 보여준다', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '공유·설치' }));
    expect(screen.getByText('JUST JUDO GYM · 저스트 유도')).toBeTruthy();

    await user.click(screen.getByTestId('settings-open-gift'));
    const dialog = screen.getByRole('dialog', { name: '설정' });
    const sources = within(dialog).getByTestId('settings-sources');
    for (const org of ['대한유도회', '유술가들', '유도왕닷컴', '수원시유도회', '경기도체육회', 'IJF (국제유도연맹)', 'British Judo', 'Judo Australia']) {
      expect(within(sources).getByText(org)).toBeTruthy();
    }
    const links = within(sources).getAllByRole('link');
    expect(links.length).toBeGreaterThanOrEqual(10);
    for (const a of links) {
      expect(a.getAttribute('href')).toMatch(/^https?:\/\//);
      expect(a.getAttribute('target')).toBe('_blank');
    }
    expect(within(dialog).getByTestId('settings-verified-at').textContent).toBe(
      '마지막 확인일 2026-12-18 (KST)',
    );
    // 자동 수집 현황: 마지막 수집 시각·소스별 상태
    expect(within(dialog).getByTestId('settings-last-synced').textContent).toContain('마지막 자동 수집');
    expect(within(dialog).getByTestId('settings-last-synced').textContent).toContain('KST');
    expect(within(dialog).getByTestId('settings-sync-summary').textContent).toMatch(/소스 \d+\/\d+ 정상/);
    expect(within(dialog).getByTestId('sync-source-yusulga-gyeonggi')).toBeTruthy();
    expect(within(dialog).getByTestId('sync-source-judowang-gyeonggi')).toBeTruthy();
    expect(within(dialog).getByTestId('sync-source-ijf-competitions')).toBeTruthy();
    expect(within(dialog).getByTestId('sync-source-kja-schedule')).toBeTruthy();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('대회 일정 탭: 관심 대회를 저장하면 관심 대회 필터에 모이고 다시 열어도 남는다', async () => {
    const user = userEvent.setup();
    const view = render(<App />);

    const filters = screen.getByRole('group', { name: '대회 분류 필터' });
    await user.click(within(filters).getByRole('button', { name: /^관심 대회/ }));
    expect(screen.getByTestId('schedule-empty').textContent).toContain('저장한 관심 대회가 없어요');

    await user.click(within(filters).getByRole('button', { name: /^전체/ }));
    const card = screen.getAllByTestId('event-card')[0];
    const name = within(card).getByRole('heading', { level: 3 }).textContent;
    const save = within(card).getByRole('button', { name: '관심 대회' });
    expect(save.getAttribute('aria-pressed')).toBe('false');
    await user.click(save);
    expect(save.getAttribute('aria-pressed')).toBe('true');
    expect(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '[]')).toHaveLength(1);

    // 다시 열어도 저장한 대회가 남아 있다
    view.unmount();
    render(<App />);
    await user.click(
      within(screen.getByRole('group', { name: '대회 분류 필터' })).getByRole('button', { name: /^관심 대회/ }),
    );
    const savedCards = screen.getAllByTestId('event-card');
    expect(savedCards).toHaveLength(1);
    expect(within(savedCards[0]).getByRole('heading', { level: 3 }).textContent).toBe(name);

    await user.click(within(savedCards[0]).getByRole('button', { name: '관심 대회' }));
    expect(screen.getByTestId('schedule-empty')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '[]')).toHaveLength(0);
  });

  it('대회 일정 탭: 날짜가 확정된 예정 대회에만 캘린더에 추가(.ics) 링크가 있다', () => {
    render(<App />);

    const cards = screen.getAllByTestId('event-card');
    const upcoming = cards.find((c) => c.getAttribute('data-state') === 'upcoming')!;
    const link = within(upcoming).getByRole('link', { name: '캘린더에 추가' });
    expect(link.getAttribute('href')).toMatch(/^data:text\/calendar;charset=utf-8,BEGIN%3AVCALENDAR/);
    expect(link.getAttribute('download')).toMatch(/\.ics$/);

    // 접수 마감(12.23)이 5일 남은 대회는 카드에 '마감 D-5'가 붙고, .ics 에 [접수 마감] 일정이 함께 들어간다
    const soon = screen.getAllByTestId('deadline-soon')[0];
    expect(soon.textContent).toBe('마감 D-5');
    const soonLink = within(soon.closest('[data-testid="event-card"]') as HTMLElement).getByRole('link', {
      name: '캘린더에 추가',
    });
    expect(decodeURIComponent(soonLink.getAttribute('href') ?? '')).toContain('SUMMARY:[접수 마감] ');

    for (const state of ['past', 'tentative']) {
      const other = cards.find((c) => c.getAttribute('data-state') === state)!;
      expect(within(other).queryByRole('link', { name: '캘린더에 추가' })).toBeNull();
    }
  });

  it('대회 일정 탭: 자동 수집한 대회 소식을 보여주고 더 보기로 펼친다', async () => {
    const user = userEvent.setup();
    render(<App />);
    const section = screen.getByTestId('news-section');
    expect(within(section).getByRole('heading', { name: '대회 소식' })).toBeTruthy();
    const links = within(section).getAllByRole('link');
    expect(links).toHaveLength(6);
    for (const a of links) {
      expect(a.getAttribute('href')).toMatch(/^https?:\/\//);
      expect(a.getAttribute('target')).toBe('_blank');
      expect(a.getAttribute('rel')).toContain('noopener');
    }
    const more = within(section).getByRole('button', { name: /소식 더 보기/ });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    await user.click(more);
    expect(within(section).getAllByRole('link').length).toBeGreaterThan(6);
    expect(within(section).getByRole('button', { name: '소식 접기' }).getAttribute('aria-expanded')).toBe('true');
    // 설정의 수집 상태에도 새 출처가 보인다
    await user.click(screen.getAllByRole('button', { name: /설정/ })[0]);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByTestId('sync-source-sportsdiary')).toBeTruthy();
    expect(within(dialog).getByTestId('sync-source-google-news')).toBeTruthy();
  });

  it('질문하기 탭: 추천 질문 칩을 누르면 API 가 없을 때도(로컬) 내장 데이터 답변 카드를 보여준다', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    const user = userEvent.setup();
    setUrl('/?tab=ask');
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: '유도 질문하기' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: '최근 바뀐 IJF 반칙/지도 기준 알려줘' }));

    const card = await screen.findByTestId('ask-answer');
    expect(fetchSpy).toHaveBeenCalledWith('/api/ask', expect.objectContaining({ method: 'POST' }));
    expect(card.getAttribute('data-mode')).toBe('fallback');
    expect(within(card).getByText('앱 자료 요약')).toBeTruthy();
    expect(within(card).getByText(/IJF 규칙 자료/)).toBeTruthy();
    expect(within(card).getAllByRole('link').length).toBeGreaterThan(0);
  });

  it('질문하기 탭: 유도 전반 안내 문구와 추천 질문 6개를 보여주고, 기술 질문에도 내장 지식으로 답한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    const user = userEvent.setup();
    setUrl('/?tab=ask');
    render(<App />);

    expect(screen.getByText('유도에 관한 건 뭐든 물어보세요')).toBeTruthy();
    expect(screen.queryByText(/IJF 규칙으로 답해요/)).toBeNull();
    for (const q of [
      '업어치기 잘하는 법 알려줘',
      '유도 띠(급·단)는 어떻게 올라가?',
      '이번 달 경기도 생활체육 대회 뭐 있어?',
      '최근 바뀐 IJF 반칙/지도 기준 알려줘',
      '유도 체급은 어떻게 나뉘어?',
      '시합 전 체중 관리 팁',
    ]) {
      expect(screen.getByRole('button', { name: q })).toBeTruthy();
    }

    await user.click(screen.getByRole('button', { name: '업어치기 잘하는 법 알려줘' }));
    const card = await screen.findByTestId('ask-answer');
    expect(card.getAttribute('data-mode')).toBe('fallback');
    expect(within(card).getByText(/세오이나게/)).toBeTruthy();
    expect(within(card).getByText(/유도 기본 지식/)).toBeTruthy();
  });

  it('질문하기 탭: AI 답변을 받으면 AI 배지와 함께 보여주고, 429 는 안내 문구로 알린다', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ answer: '이번 달 경기도 대회는 2개예요.', mode: 'ai', sources: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: '질문이 너무 잦아요. 1분 뒤에 다시 시도해 주세요.' }), { status: 429 }),
      );
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '질문하기' }));
    expect(window.location.search).toContain('tab=ask');

    await user.type(screen.getByLabelText('궁금한 점을 적어 주세요'), '경기도 대회');
    await user.click(screen.getByRole('button', { name: '질문 보내기' }));
    const card = await screen.findByTestId('ask-answer');
    expect(within(card).getByText('AI 답변')).toBeTruthy();
    expect(within(card).getByText('이번 달 경기도 대회는 2개예요.')).toBeTruthy();

    // 답을 받으면 입력란이 비워지고, 이어 묻기에는 직전 질문·답변이 함께 전송된다
    const input = screen.getByLabelText('궁금한 점을 적어 주세요') as HTMLTextAreaElement;
    expect(input.value).toBe('');
    expect(JSON.parse(String(fetchSpy.mock.calls[0][1]?.body))).toEqual({ question: '경기도 대회' });
    await user.type(input, '신청은 언제까지야?');
    await user.click(screen.getByRole('button', { name: '질문 보내기' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('1분 뒤에');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(fetchSpy.mock.calls[1][1]?.body))).toEqual({
      question: '신청은 언제까지야?',
      history: [{ question: '경기도 대회', answer: '이번 달 경기도 대회는 2개예요.' }],
    });
    // 실패한 질문은 입력란에 남고, 새 대화를 시작하면 이전 답변이 지워진다
    expect(input.value).toBe('신청은 언제까지야?');
    await user.click(screen.getByRole('button', { name: '새 대화 시작' }));
    expect(screen.queryByTestId('ask-answer')).toBeNull();
  });
});
