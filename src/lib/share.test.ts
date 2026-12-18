import { describe, expect, it } from 'vitest';
import {
  APP_ORIGIN,
  DEFAULT_PROFILE,
  DEFAULT_SHARE_BASE,
  MAX_LEN,
  buildShareUrl,
  mergeProfile,
  profileFromSearch,
  ribbonText,
  sanitizeProfile,
  shareBaseUrl,
  withHonorific,
} from './share';

describe('sanitizeProfile', () => {
  it('공백을 정리하고 길이를 제한한다', () => {
    const long = '가'.repeat(50);
    const p = sanitizeProfile({ dojo: '  한길   유도관  ', master: long, message: undefined });
    expect(p.dojo).toBe('한길 유도관');
    expect(p.master.length).toBe(MAX_LEN.master);
    expect(p.message).toBe('');
  });
});

describe('profileFromSearch / mergeProfile', () => {
  it('URL 파라미터를 읽는다', () => {
    const p = profileFromSearch('?dojo=%ED%95%9C%EA%B8%B8%EC%9C%A0%EB%8F%84%EA%B4%80&master=%EA%B9%80%EB%8F%84%ED%98%84&msg=%EA%B0%90%EC%82%AC%ED%95%A9%EB%8B%88%EB%8B%A4');
    expect(p).toEqual({ dojo: '한길유도관', master: '김도현', message: '감사합니다' });
  });

  it('URL 값이 저장된 값보다 우선한다', () => {
    const merged = mergeProfile(
      { dojo: '옛 도장', master: '옛 관장', message: '옛 메시지' },
      { dojo: '새 도장', master: '', message: '새 메시지' },
    );
    expect(merged).toEqual({ dojo: '새 도장', master: '옛 관장', message: '새 메시지' });
  });
});

describe('buildShareUrl', () => {
  it('도장·관장님·메시지를 쿼리로 담는다', () => {
    const url = buildShareUrl('https://judo-pulse.pages.dev/?tab=gift&dojo=old', {
      dojo: '한길유도관',
      master: '김도현',
      message: '늘 감사합니다',
    });
    const parsed = new URL(url);
    expect(parsed.origin + parsed.pathname).toBe('https://judo-pulse.pages.dev/');
    expect(parsed.searchParams.get('dojo')).toBe('한길유도관');
    expect(parsed.searchParams.get('master')).toBe('김도현');
    expect(parsed.searchParams.get('msg')).toBe('늘 감사합니다');
    expect(parsed.searchParams.get('tab')).toBeNull();
  });

  it('비어 있는 항목은 넣지 않는다', () => {
    expect(buildShareUrl('https://judo-pulse.pages.dev/', { dojo: '', master: '', message: '' })).toBe(
      'https://judo-pulse.pages.dev/',
    );
    const url = buildShareUrl('https://judo-pulse.pages.dev/', { dojo: '  ', master: '김도현', message: '' });
    expect(new URL(url).searchParams.has('dojo')).toBe(false);
    expect(new URL(url).searchParams.get('master')).toBe('김도현');
  });

  it('주소를 비우면 새 도메인(https://just-judo-news.pages.dev)을 쓴다', () => {
    expect(APP_ORIGIN).toBe('https://just-judo-news.pages.dev');
    expect(DEFAULT_SHARE_BASE).toBe('https://just-judo-news.pages.dev/');
    const url = buildShareUrl(undefined, { dojo: '한길유도관', master: '김도현', message: '' });
    expect(url.startsWith('https://just-judo-news.pages.dev/?')).toBe(true);
    expect(new URL(url).searchParams.get('dojo')).toBe('한길유도관');
  });

  it('shareBaseUrl 은 window.location.origin 과 경로를 쓴다', () => {
    expect(shareBaseUrl()).toBe(`${window.location.origin}${window.location.pathname}`);
  });
});

describe('호칭과 배지 문구', () => {
  it('관장님 호칭을 붙인다', () => {
    expect(withHonorific('김도현')).toBe('김도현 관장님');
    expect(withHonorific('김도현 관장')).toBe('김도현 관장님');
    expect(withHonorific('김도현 관장님')).toBe('김도현 관장님');
    expect(withHonorific('')).toBe('');
  });

  it('배지 문구를 만든다', () => {
    expect(ribbonText({ dojo: '한길유도관', master: '김도현', message: '' })).toBe(
      '한길유도관 김도현 관장님께',
    );
    expect(ribbonText({ dojo: '한길유도관', master: '', message: '' })).toBe('한길유도관 관장님께');
    expect(ribbonText({ dojo: '', master: '김도현', message: '' })).toBe('김도현 관장님께');
    expect(ribbonText({ dojo: '', master: '', message: '' })).toBe('');
  });

  it('기본 도장 배지는 저스트 유도 관장님께', () => {
    expect(DEFAULT_PROFILE.dojo).toBe('저스트 유도');
    expect(ribbonText(DEFAULT_PROFILE)).toBe('저스트 유도 관장님께');
    expect(`TO. ${ribbonText(DEFAULT_PROFILE)}`).toBe('TO. 저스트 유도 관장님께');
  });
});
