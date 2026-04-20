/**
 * Ad Shield — https://github.com/aserjam100/adshield
 * Built by @aserjam100. Free to use, free to share.
 *
 * storage.js — shared wrapper around chrome.storage.sync for the allowlist.
 * Loaded as a content script (before site scripts) and also imported by popup/options.
 */

const AdShieldStorage = (() => {
  const STORAGE_KEY = 'enabledSites';
  const DEFAULT_SITES = ['youtube.com'];

  /** Returns the full allowlist as a Promise<string[]>. */
  function getEnabledSites() {
    return new Promise((resolve) => {
      chrome.storage.sync.get({ [STORAGE_KEY]: null }, (result) => {
        if (result[STORAGE_KEY] === null) {
          // First install — seed the default list.
          chrome.storage.sync.set({ [STORAGE_KEY]: DEFAULT_SITES });
          resolve([...DEFAULT_SITES]);
        } else {
          resolve(result[STORAGE_KEY]);
        }
      });
    });
  }

  /** Adds a hostname to the allowlist if not already present. */
  function addSite(hostname) {
    return getEnabledSites().then((sites) => {
      const normalized = normalizeHostname(hostname);
      if (!sites.includes(normalized)) {
        const updated = [...sites, normalized];
        return new Promise((resolve) => {
          chrome.storage.sync.set({ [STORAGE_KEY]: updated }, () => resolve(updated));
        });
      }
      return sites;
    });
  }

  /** Removes a hostname from the allowlist. */
  function removeSite(hostname) {
    return getEnabledSites().then((sites) => {
      const normalized = normalizeHostname(hostname);
      const updated = sites.filter((s) => s !== normalized);
      return new Promise((resolve) => {
        chrome.storage.sync.set({ [STORAGE_KEY]: updated }, () => resolve(updated));
      });
    });
  }

  /** Returns true if the given hostname is in the allowlist. */
  function isSiteEnabled(hostname) {
    return getEnabledSites().then((sites) => {
      const normalized = normalizeHostname(hostname);
      // Match exact hostname or root domain (e.g. "youtube.com" covers "www.youtube.com").
      return sites.some(
        (s) => normalized === s || normalized.endsWith('.' + s)
      );
    });
  }

  /** Strips leading "www." and forces lowercase for consistent storage. */
  function normalizeHostname(hostname) {
    return hostname.toLowerCase().replace(/^www\./, '');
  }

  return { getEnabledSites, addSite, removeSite, isSiteEnabled, normalizeHostname };
})();
