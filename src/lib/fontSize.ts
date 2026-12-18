export type FontSizeLevel = 'small' | 'normal' | 'large' | 'xlarge';

export interface FontSizeOption {
  id: FontSizeLevel;
  label: string;
  /** 루트(html) 글자 크기 기준 px — 모든 rem 단위가 함께 조절된다 */
  px: number;
  hint: string;
}

export const FONT_SIZE_STORAGE_KEY = 'judo-pulse:font-size';

export const FONT_SIZE_OPTIONS: readonly FontSizeOption[] = [
  { id: 'small', label: '작게', px: 15, hint: '한 화면에 더 많이' },
  { id: 'normal', label: '보통', px: 16, hint: '기본 크기' },
  { id: 'large', label: '크게', px: 18, hint: '조금 더 크게' },
  { id: 'xlarge', label: '아주 크게', px: 20, hint: '가장 크게' },
];

export const DEFAULT_FONT_SIZE: FontSizeLevel = 'normal';

export function normalizeFontSize(value: unknown): FontSizeLevel {
  return value === 'small' || value === 'normal' || value === 'large' || value === 'xlarge'
    ? value
    : DEFAULT_FONT_SIZE;
}

export function readFontSize(): FontSizeLevel {
  try {
    return normalizeFontSize(localStorage.getItem(FONT_SIZE_STORAGE_KEY));
  } catch {
    return DEFAULT_FONT_SIZE;
  }
}

export function saveFontSize(level: FontSizeLevel): void {
  try {
    localStorage.setItem(FONT_SIZE_STORAGE_KEY, normalizeFontSize(level));
  } catch {
    /* ignore */
  }
}

export function fontSizePx(level: FontSizeLevel): number {
  const id = normalizeFontSize(level);
  return FONT_SIZE_OPTIONS.find((o) => o.id === id)?.px ?? 16;
}

/** 문서 루트 글자 크기를 바꿔 앱 전체(rem 단위)를 즉시 조절한다 */
export function applyFontSize(level: FontSizeLevel): void {
  if (typeof document === 'undefined') return;
  const id = normalizeFontSize(level);
  document.documentElement.style.fontSize = `${fontSizePx(id)}px`;
  document.documentElement.dataset.fontSize = id;
}
