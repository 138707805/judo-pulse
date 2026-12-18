import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn(async () => 'data:image/png;base64,ZmFrZQ=='),
  },
}));

function setUrl(path: string) {
  window.history.replaceState({}, '', path);
}

describe('<App />', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-18T03:00:00Z')); // KST 2026-12-18 12:00
    localStorage.clear();
    setUrl('/');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('첫 화면에 저스트 유도 뉴스 브랜드와 기본 도장 배지를 보여준다', () => {
    render(<App />);

    expect(screen.getAllByText('저스트 유도 뉴스').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('JUST JUDO NEWS').length).toBeGreaterThanOrEqual(1);
    const ribbon = screen.getByRole('status', { name: '선물 배지' });
    expect(ribbon.textContent).toContain('박달 저스트유도짐 관장님께');
    // 기본 도장명은 주소창 파라미터를 더럽히지 않는다
    expect(window.location.search).not.toContain('dojo=');
  });

  it('첫 화면에 다가오는 대회 히어로와 전체 일정 25개를 보여준다', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: '유도 대회 일정' })).toBeTruthy();
    const hero = screen.getByTestId('hero-card');
    expect(within(hero).getByText('다가오는 대회')).toBeTruthy();
    expect(within(hero).getByText('D-DAY')).toBeTruthy();
    expect(within(hero).getByText(/2026 두샨베 세계마스터스/)).toBeTruthy();
    expect(screen.getAllByTestId('event-card')).toHaveLength(25);
    expect(screen.getByText(/2027 동트는 동해 생활체육전국유도대회/)).toBeTruthy();
  });

  it('분류 필터(국내·국제·생활체육)가 목록을 걸러낸다', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /^국제/ }));
    let cards = screen.getAllByTestId('event-card');
    expect(cards).toHaveLength(19);
    expect(cards.every((c) => c.getAttribute('data-category') === 'international')).toBe(true);

    await user.click(screen.getByRole('button', { name: /^생활체육/ }));
    cards = screen.getAllByTestId('event-card');
    expect(cards).toHaveLength(5);
    expect(cards.every((c) => c.getAttribute('data-category') === 'lifestyle')).toBe(true);

    await user.click(screen.getByRole('button', { name: /^국내/ }));
    cards = screen.getAllByTestId('event-card');
    expect(cards).toHaveLength(1);
    expect(screen.getByText(/2027 회장기전국유도대회/)).toBeTruthy();
    expect(screen.getAllByText('일정 미정').length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /^전체/ }));
    expect(screen.getAllByTestId('event-card')).toHaveLength(25);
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

    await user.click(screen.getByRole('button', { name: '선물 설정' }));
    expect(window.location.search).toContain('tab=gift');
    expect(pushSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: '대회 일정' }));
    expect(window.location.search).not.toContain('tab=');
    expect(pushSpy).not.toHaveBeenCalled();
  });

  it('규칙 변경 탭에서 기존 vs 변경 후 카드 22개와 분류 필터가 동작한다', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '규칙 변경' }));
    expect(screen.getAllByTestId('rule-card')).toHaveLength(22);
    expect(screen.getByText('유효(Yuko) 점수 부활 — 세 번째 득점')).toBeTruthy();
    expect(screen.getAllByText('기존').length).toBe(22);
    expect(screen.getAllByText('변경 후').length).toBe(22);
    expect(screen.getAllByText('도장 지도 포인트').length).toBe(22);

    await user.click(screen.getByRole('button', { name: /^골든스코어/ }));
    const golden = screen.getAllByTestId('rule-card');
    expect(golden).toHaveLength(2);
    expect(golden.every((c) => c.getAttribute('data-category') === 'golden')).toBe(true);

    await user.click(screen.getByRole('button', { name: /^득점/ }));
    expect(screen.getAllByTestId('rule-card')).toHaveLength(5);

    await user.click(screen.getByRole('button', { name: /^잡기/ }));
    expect(screen.getAllByTestId('rule-card')).toHaveLength(5);

    await user.click(screen.getByRole('button', { name: /^반칙·지도/ }));
    expect(screen.getAllByTestId('rule-card')).toHaveLength(10);
  });

  it('선물 설정에서 입력하면 배지·공유 링크·QR 이 바로 바뀐다', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    render(<App />);
    await user.click(screen.getByRole('button', { name: '선물 설정' }));

    await user.clear(screen.getByLabelText('도장 이름'));
    await user.type(screen.getByLabelText('도장 이름'), '한길유도관');
    await user.type(screen.getByLabelText('관장님 성함'), '김도현');
    await user.type(screen.getByLabelText(/한 줄 메시지/), '늘 감사합니다');

    // 헤더 배지
    const ribbon = screen.getByRole('status', { name: '선물 배지' });
    expect(ribbon.textContent).toContain('한길유도관 김도현 관장님께');
    expect(ribbon.textContent).toContain('늘 감사합니다');

    const urlInput = screen.getByLabelText('선물 공유 링크') as HTMLInputElement;
    const parsed = new URL(urlInput.value);
    expect(parsed.searchParams.get('dojo')).toBe('한길유도관');
    expect(parsed.searchParams.get('master')).toBe('김도현');
    expect(parsed.searchParams.get('msg')).toBe('늘 감사합니다');

    // QR 코드 생성
    const qrImg = await screen.findByAltText('관장님께 보낼 선물 링크 QR 코드');
    expect(qrImg.getAttribute('src')).toContain('data:image/png');

    // 복사 버튼
    await user.click(screen.getByRole('button', { name: '링크 복사' }));
    expect(writeText).toHaveBeenCalledWith(urlInput.value);
    expect(await screen.findByText(/선물 링크를 복사했어요/)).toBeTruthy();

    // localStorage 에 저장된다
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem('judo-pulse:profile') ?? '{}');
      expect(saved.dojo).toBe('한길유도관');
    });
  });

  it('공유 링크의 파라미터로 열면 배지와 탭이 적용된다', async () => {
    setUrl(
      '/?tab=gift&dojo=%ED%95%9C%EA%B8%B8%EC%9C%A0%EB%8F%84%EA%B4%80&master=%EA%B9%80%EB%8F%84%ED%98%84&msg=%EA%B0%90%EC%82%AC%ED%95%A9%EB%8B%88%EB%8B%A4',
    );
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: '관장님께 선물하기' })).toBeTruthy();
    const ribbon = screen.getByRole('status', { name: '선물 배지' });
    expect(ribbon.textContent).toContain('한길유도관 김도현 관장님께');
    expect(ribbon.textContent).toContain('감사합니다');
    await screen.findByAltText('관장님께 보낼 선물 링크 QR 코드');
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
});
