import { createStorage, StorageEnum } from '../base/index.js';

export type MatchType = 'exact' | 'partial' | 'prefix' | 'suffix';

export type Site = {
  id: string;
  url_pattern: string;
  enabled: boolean;
  matchType: MatchType;
};

export const PRESET_SITES: Site[] = [
  { id: '1', url_pattern: 'youtube.com', enabled: true, matchType: 'partial' },
  { id: '2', url_pattern: 'twitter.com', enabled: true, matchType: 'partial' },
  { id: '3', url_pattern: 'x.com', enabled: true, matchType: 'partial' },
  { id: '4', url_pattern: 'instagram.com', enabled: true, matchType: 'partial' },
  { id: '5', url_pattern: 'tiktok.com', enabled: true, matchType: 'partial' },
  { id: '6', url_pattern: 'facebook.com', enabled: true, matchType: 'partial' },
  { id: '7', url_pattern: 'reddit.com', enabled: true, matchType: 'partial' },
  { id: '8', url_pattern: 'nicovideo.jp', enabled: true, matchType: 'partial' },
];

export const siteListStorage = createStorage<Site[]>('focus-guard-site-list', PRESET_SITES, {
  storageEnum: StorageEnum.Local,
  liveUpdate: true,
});
