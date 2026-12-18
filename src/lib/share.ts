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

/** 도장·관장님·메시지를 담은 선물용 공유 URL */
export function buildShareUrl(baseUrl: string, profile: GiftProfile): string {
  const url = new URL(baseUrl);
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
