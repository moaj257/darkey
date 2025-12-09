"use strict";

// Service worker to manage per-tab state.
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return;

  if (msg.type === "darkey:getState") {
    const tabId = sender?.tab?.id ?? msg.tabId;
    if (tabId === undefined) {
      sendResponse({ error: "no-tab" });
      return;
    }
    Promise.all([
      chrome.storage.local.get(`tab-${tabId}-enabled`),
      chrome.storage.sync.get(["focusMode", "adBlock"])
    ]).then(([localState, syncState]) => {
      const enabled = localState[`tab-${tabId}-enabled`];
      sendResponse({
        tabId,
        enabled: enabled !== undefined ? enabled : true,
        focusMode: syncState.focusMode ?? false,
        adBlock: syncState.adBlock ?? true
      });
    }).catch(() => sendResponse({ error: "storage-error" }));
    return true; // async
  }
});

