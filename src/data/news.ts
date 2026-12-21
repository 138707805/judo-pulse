import raw from './synced-news.json';

/** scripts/sync-judo-data.mjs 가 구글 뉴스 RSS 에서 모으는 유도 대회 기사 (제목·링크만) */
export interface NewsItem {
  title: string;
  source: string;
  url: string;
  /** ISO 시각 */
  publishedAt: string;
}

export const NEWS: NewsItem[] = (Array.isArray((raw as { items?: NewsItem[] }).items)
  ? ((raw as { items?: NewsItem[] }).items as NewsItem[])
  : []
).filter((n) => typeof n?.title === 'string' && /^https?:\/\//.test(n?.url ?? '') && !Number.isNaN(Date.parse(n?.publishedAt ?? '')));
