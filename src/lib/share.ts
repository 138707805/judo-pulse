export interface GiftProfile {
  dojo: string;
  master: string;
  message: string;
}

/** 기본 도장 배지 — 박달 저스트유도짐 관장님께 */
export const DEFAULT_PROFILE: GiftProfile = { dojo: '박달 저스트유도짐', master: '', message: '' };
export const DEFAULT_DOJO_NAME = '저스트유도짐';

export const MAX_LEN = { dojo: 30, master: 20, message: 80 } as const;

export const PROFILE_STORAGE_KEY = 'judo-pulse:profile';

/** 운영 도메인 — window.location.origin 을 쓸 수 없을 때 공유 링크의 기본 주소 */
export const APP_ORIGIN = 'https://just-judo-news.pages.dev';
export const DEFAULT_SHARE_BASE = `${APP_ORIGIN}/`;

/** 현재 페이지가 열린 주소(경로 포함)를 공유 기본 주소로 쓴다. 없으면 새 운영 도메인. */
export function shareBaseUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_SHARE_BASE;
  return `${window.location.origin}${window.location.pathname}`;
}

function clip(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

export function sanitizeProfile(input: Partial<GiftProfile> | null | undefined): GiftProfile {
  return {
    dojo: clip(input?.dojo, MAX_LEN.dojo),
    master: clip(input?.master, MAX_LEN.master),
    message: clip(input?.message, MAX_LEN.message),
  };
}

export function hasProfile(profile: GiftProfile): boolean {
  return Boolean(profile.dojo || profile.master || profile.message);
}

/** 공유 링크에 들어 있는 dojo / master / msg 파라미터 읽기 */
export function profileFromSearch(search: string): GiftProfile {
  const params = new URLSearchParams(search);
  return sanitizeProfile({
    dojo: params.get('dojo') ?? '',
    master: params.get('master') ?? '',
    message: params.get('msg') ?? '',
  });
}

/** 저장된 값 위에 URL 파라미터 값을 덮어쓴다 (파라미터가 우선). */
export function mergeProfile(stored: Partial<GiftProfile>, fromUrl: Partial<GiftProfile>): GiftProfile {
  const s = sanitizeProfile(stored);
  const u = sanitizeProfile(fromUrl);
  return {
    dojo: u.dojo || s.dojo,
    master: u.master || s.master,
    message: u.message || s.message,
  };
}

/** 도장·관장님·메시지를 담은 선물용 공유 URL (주소를 비우면 새 도메인 사용) */
export function buildShareUrl(baseUrl: string | undefined | null, profile: GiftProfile): string {
  const url = new URL(baseUrl || DEFAULT_SHARE_BASE);
  url.hash = '';
  url.searchParams.delete('tab');
  url.searchParams.delete('dojo');
  url.searchParams.delete('master');
  url.searchParams.delete('msg');
  const p = sanitizeProfile(profile);
  if (p.dojo) url.searchParams.set('dojo', p.dojo);
  if (p.master) url.searchParams.set('master', p.master);
  if (p.message) url.searchParams.set('msg', p.message);
  return url.toString();
}

/** 관장님 호칭: '김도현' → '김도현 관장님', '김도현 관장' → '김도현 관장님' */
export function withHonorific(name: string): string {
  const n = name.trim();
  if (!n) return '';
  if (/님$/.test(n)) return n;
  if (/(관장|사범|선생|교수|박사|코치)$/.test(n)) return `${n}님`;
  return `${n} 관장님`;
}

/** 헤더·미리보기용 배지 문구 */
export function ribbonText(profile: GiftProfile): string {
  const { dojo, master } = sanitizeProfile(profile);
  if (dojo && master) return `${dojo} ${withHonorific(master)}께`;
  if (dojo) return `${dojo} 관장님께`;
  if (master) return `${withHonorific(master)}께`;
  return '';
}
