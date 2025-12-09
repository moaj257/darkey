"use strict";

const toggleBtn = document.getElementById("toggleBtn");
const statusEl = document.getElementById("status");
const adCard = document.getElementById("adCard");
const adBtn = document.getElementById("adBtn");
const adStatus = document.getElementById("adStatus");
const focusCard = document.getElementById("ytCard");
const focusBtn = document.getElementById("focusBtn");
const ytStatus = document.getElementById("ytStatus");

function setLoadingDark(isLoading) {
  toggleBtn.disabled = isLoading;
}

function setLoadingAd(isLoading) {
  adBtn.disabled = isLoading;
}

function setLoadingFocus(isLoading) {
  focusBtn.disabled = isLoading;
}

async function readSetting(tabId) {
  if (tabId === undefined) return true;
  const res = await chrome.storage.local.get(`tab-${tabId}-enabled`);
  const value = res[`tab-${tabId}-enabled`];
  return value === undefined ? true : value;
}

async function readAdSetting() {
  const { adBlock = true } = await chrome.storage.sync.get("adBlock");
  return adBlock;
}

async function readFocusSetting() {
  const { focusMode = false } = await chrome.storage.sync.get("focusMode");
  return focusMode;
}

async function writeSetting(tabId, enabled) {
  if (tabId === undefined) return;
  await chrome.storage.local.set({ [`tab-${tabId}-enabled`]: enabled });
}

async function writeAdSetting(enabled) {
  await chrome.storage.sync.set({ adBlock: enabled });
}

async function writeFocusSetting(enabled) {
  await chrome.storage.sync.set({ focusMode: enabled });
}

async function updateUI(tabId) {
  const enabled = await readSetting(tabId);
  toggleBtn.dataset.state = enabled ? "on" : "off";
  toggleBtn.ariaPressed = String(enabled);
  toggleBtn.setAttribute("aria-label", enabled ? "Turn dark mode off" : "Turn dark mode on");
  statusEl.textContent = enabled
    ? "Dark mode will be injected on every page you visit."
    : "Light mode will be applied to reset pages.";
}

async function updateAdUI() {
  const enabled = await readAdSetting();
  adBtn.dataset.state = enabled ? "on" : "off";
  adBtn.ariaPressed = String(enabled);
  adBtn.setAttribute("aria-label", enabled ? "Turn ad blocking off" : "Turn ad blocking on");
  adStatus.textContent = enabled
    ? "Ads will be hidden where possible."
    : "Ad blocking is off.";
}

async function updateFocusUI(show) {
  const enabled = await readFocusSetting();
  focusCard.hidden = !show;
  if (!show) return;
  focusBtn.dataset.state = enabled ? "on" : "off";
  focusBtn.ariaPressed = String(enabled);
  focusBtn.setAttribute(
    "aria-label",
    enabled ? "Turn YouTube focus mode off" : "Turn YouTube focus mode on"
  );
  ytStatus.textContent = enabled
    ? "Showing programming-related videos; hiding distractions."
    : "Focus disabled. YouTube shows normal feed.";
}

async function toggle(tabId) {
  try {
    setLoadingDark(true);
    const current = await readSetting(tabId);
    await writeSetting(tabId, !current);
    await updateUI(tabId);
    // Ask the active tab to update immediately so the user sees the effect.
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      await chrome.tabs.sendMessage(tab.id, { type: "darkey:refresh" }).catch(() => {
        // Tab may not accept messages (e.g., Chrome pages); ignore.
      });
    }
  } finally {
    setLoadingDark(false);
  }
}

async function toggleAd() {
  try {
    setLoadingAd(true);
    const current = await readAdSetting();
    await writeAdSetting(!current);
    await updateAdUI();
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      await chrome.tabs.sendMessage(tab.id, { type: "darkey:refresh" }).catch(() => {});
    }
  } finally {
    setLoadingAd(false);
  }
}

async function toggleFocus() {
  try {
    setLoadingFocus(true);
    const current = await readFocusSetting();
    await writeFocusSetting(!current);
    await updateFocusUI(true);
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      await chrome.tabs.sendMessage(tab.id, { type: "darkey:refresh" }).catch(() => {});
    }
  } finally {
    setLoadingFocus(false);
  }
}

let currentTabId;

toggleBtn.addEventListener("click", () => toggle(currentTabId));
adBtn.addEventListener("click", toggleAd);
focusBtn.addEventListener("click", toggleFocus);

async function initPopup() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentTabId = tab?.id;
  const onYouTube = tab?.url?.includes("youtube.com");
  await updateUI(currentTabId);
  await updateAdUI();
  await updateFocusUI(Boolean(onYouTube));
}

initPopup();

