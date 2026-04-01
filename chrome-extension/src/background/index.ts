import 'webextension-polyfill';
import { extensionSettingsStorage, siteListStorage } from '@extension/storage';
import type { Site } from '@extension/storage';

const matchesPattern = (url: string, site: Site): boolean => {
  switch (site.matchType) {
    case 'exact':
      return url === site.url_pattern;
    case 'partial':
      return url.includes(site.url_pattern);
    case 'prefix':
      return url.startsWith(site.url_pattern);
    case 'suffix':
      return url.endsWith(site.url_pattern);
  }
};

const shouldBlock = (url: string, siteList: Site[]): boolean =>
  siteList.some(site => site.enabled && matchesPattern(url, site));

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete') return;
  if (!tab.url) return;

  const settings = await extensionSettingsStorage.get();
  if (!settings.enabled) return;

  const siteList = await siteListStorage.get();
  if (!shouldBlock(tab.url, siteList)) return;

  if (settings.showWarningDialog) {
    await chrome.tabs.sendMessage(tabId, { type: 'SHOW_WARNING_DIALOG' });
  } else {
    await chrome.tabs.remove(tabId);
  }
});

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.type === 'CLOSE_TAB' && sender.tab?.id) {
    chrome.tabs.remove(sender.tab.id);
  }
});
