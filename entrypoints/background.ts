import { browser } from 'wxt/browser';
import { type AuthChallenge, credentialsFor, type Logins, STORAGE_KEY } from '../lib/logins';

export default defineBackground(() => {
  const answered = new Set<string>();
  const filter = { urls: ['<all_urls>'] };

  browser.webRequest.onAuthRequired.addListener(
    (details, callback) => {
      if (answered.has(details.requestId)) {
        // The server rejected the saved login; fall back to the browser's own prompt.
        callback?.({});
        return;
      }
      browser.storage.local
        .get(STORAGE_KEY)
        .then((stored) => {
          const logins = (stored[STORAGE_KEY] ?? {}) as Logins;
          const credentials = credentialsFor(details as AuthChallenge, logins);
          if (credentials === undefined) {
            callback?.({});
            return;
          }
          answered.add(details.requestId);
          callback?.({ authCredentials: { ...credentials } });
        })
        .catch(() => callback?.({}));
    },
    filter,
    ['asyncBlocking'],
  );

  const forget = ({ requestId }: { requestId: string }) => answered.delete(requestId);
  browser.webRequest.onCompleted.addListener(forget, filter);
  browser.webRequest.onErrorOccurred.addListener(forget, filter);

  browser.action.onClicked.addListener((tab) => {
    const url = new URL(browser.runtime.getURL('/options.html'));
    if (tab.url !== undefined) url.searchParams.set('url', tab.url);
    void browser.tabs.create({ url: url.href });
  });

  browser.runtime.onInstalled.addListener(({ reason }) => {
    if (reason === 'install') void browser.runtime.openOptionsPage();
  });
});
