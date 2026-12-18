import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_FONT_SIZE,
  FONT_SIZE_OPTIONS,
  FONT_SIZE_STORAGE_KEY,
  applyFontSize,
  fontSizePx,
  normalizeFontSize,
  readFontSize,
  saveFontSize,
} from './fontSize';

describe('글자 크기 설정', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.style.fontSize = '';
    delete document.documentElement.dataset.fontSize;
  });

  it('4단계(작게·보통·크게·아주 크게)를 제공한다', () => {
    expect(FONT_SIZE_OPTIONS.map((o) => o.label)).toEqual(['작게', '보통', '크게', '아주 크게']);
    expect(fontSizePx('small')).toBeLessThan(fontSizePx('normal'));
    expect(fontSizePx('normal')).toBeLessThan(fontSizePx('large'));
    expect(fontSizePx('large')).toBeLessThan(fontSizePx('xlarge'));
  });

  it('저장된 값이 없거나 잘못되면 보통으로 읽는다', () => {
    expect(readFontSize()).toBe(DEFAULT_FONT_SIZE);
    expect(normalizeFontSize('giant')).toBe('normal');
    expect(normalizeFontSize(null)).toBe('normal');
  });

  it('저장하고 다시 읽는다', () => {
    saveFontSize('xlarge');
    expect(localStorage.getItem(FONT_SIZE_STORAGE_KEY)).toBe('xlarge');
    expect(readFontSize()).toBe('xlarge');
  });

  it('루트 font-size 를 즉시 바꾼다', () => {
    applyFontSize('small');
    expect(document.documentElement.style.fontSize).toBe('15px');
    expect(document.documentElement.dataset.fontSize).toBe('small');
    applyFontSize('large');
    expect(document.documentElement.style.fontSize).toBe('18px');
    applyFontSize('xlarge');
    expect(document.documentElement.style.fontSize).toBe('20px');
    applyFontSize('normal');
    expect(document.documentElement.style.fontSize).toBe('16px');
  });
});
