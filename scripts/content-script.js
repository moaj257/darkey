"use strict";

const STYLE_ID = "darkey-auto-style";
const CLASS_NAME = "darkey-auto-applied";
const FOCUS_CLASS = "darkey-focus-enabled";
const FOCUS_OVERLAY_STYLE_ID = "darkey-focus-style";
const BLOCKED_CLASS = "darkey-blocked";
const AD_STYLE_ID = "darkey-ad-style";

const DARK_CSS = `
:root, html, body {
  background-color: #0f1115 !important;
  color: #e8ecf5 !important;
}
* {
  border-color: rgba(255,255,255,0.08) !important;
  box-shadow: none !important;
}
img, video, picture, canvas, iframe {
  filter: brightness(0.9) contrast(1.05) saturate(0.9);
}
`;

const LIGHT_CSS = `
:root, html, body {
  background-color: #f7f8fb !important;
  color: #0d1117 !important;
}
* {
  border-color: rgba(0,0,0,0.08) !important;
  box-shadow: none !important;
}
img, video, picture, canvas, iframe {
  filter: brightness(1.02) contrast(0.98) saturate(1.05);
}
`;

const FOCUS_KEYWORDS = [
  "programming",
  "coding",
  "developer",
  "software",
  "code",
  "architecture",
  "design pattern",
  "design patterns",
  "software design",
  "javascript",
  "typescript",
  "python",
  "java",
  "c++",
  "c#",
  "go",
  "golang",
  "rust",
  "react",
  "reactjs",
  "react.js",
  "nextjs",
  "flutter",
  "dart",
  "mobile",
  "android",
  "ios",
  "cross platform",
  "node",
  "nodejs",
  "node.js",
  "express",
  "useeffect",
  "use effect",
  "vscode",
  "vs code",
  "visual studio code",
  "algorithm",
  "data structure",
  "system design",
  "data structures and algorithms",
  "cs50",
  "leetcode",
  "django",
  "flask",
  "spring",
  "spring boot",
  "linux",
  "bash",
  "shell",
  "terminal",
  "devops",
  "ci/cd",
  "cicd",
  "pipeline",
  "jenkins",
  "github actions",
  "gitlab ci",
  "azure devops",
  "git",
  "github",
  "gitlab",
  "bitbucket",
  "docker",
  "kubernetes",
  "helm",
  "argo",
  "terraform",
  "ansible",
  "sre",
  "observability",
  "monitoring",
  "ai",
  "artificial intelligence",
  "machine learning",
  "ml",
  "deep learning",
  "neural network",
  "neural networks",
  "transformer",
  "transformers",
  "llm",
  "llms",
  "gpt",
  "chatgpt",
  "stable diffusion",
  "computer vision",
  "cv",
  "nlp",
  "natural language processing"
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildKeywordRegex(keyword) {
  const parts = keyword.trim().split(/\s+/).map(escapeRegex);
  const pattern = parts.join("\\s+");
  // Whole-word/phrase match: no letters/numbers immediately before or after.
  return new RegExp(`(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])`, "iu");
}

const FOCUS_REGEXES = FOCUS_KEYWORDS.map(buildKeywordRegex);

let focusObserver;
let focusEnabled = false;
let lastUrl = location.href;
let reapplyTimeout;
let adStyleEl;
let currentTabId;

function applyStyle(enabled) {
  const style = document.getElementById(STYLE_ID) || document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = enabled ? DARK_CSS : LIGHT_CSS;
  if (!style.isConnected) {
    document.documentElement.appendChild(style);
  }
  document.documentElement.classList.toggle(CLASS_NAME, true);
}

function isYouTube() {
  return location.host.includes("youtube.com");
}

function titleMatchesProgramming(text) {
  const value = (text || "").toLowerCase();
  return FOCUS_REGEXES.some((re) => re.test(value));
}

function getVideoText(el) {
  const titleEl = el.querySelector("#video-title");
  const primary =
    titleEl?.textContent ||
    titleEl?.getAttribute("title") ||
    titleEl?.getAttribute("aria-label");
  const thumbLabel = el.querySelector("a#thumbnail")?.getAttribute("aria-label");
  const fallback = el.innerText;
  return (primary || thumbLabel || fallback || "").trim();
}

function ensureFocusStyle() {
  if (document.getElementById(FOCUS_OVERLAY_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = FOCUS_OVERLAY_STYLE_ID;
  style.textContent = `
.${BLOCKED_CLASS} {
  position: relative !important;
}
.${BLOCKED_CLASS}::after {
  content: "Darkey Focus mode is on — this video is disabled";
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 12px;
  font-weight: 800;
  font-size: 15px;
  color: #fff;
  background: rgba(17, 21, 30, 0.78);
  backdrop-filter: blur(4px);
  border-radius: 10px;
  z-index: 5;
}
.${BLOCKED_CLASS} #thumbnail,
.${BLOCKED_CLASS} img {
  filter: blur(2px) brightness(0.75);
}
.${BLOCKED_CLASS} * {
  pointer-events: none !important;
}
`;
  document.documentElement.appendChild(style);
}

function applyAdBlock(enabled) {
  if (!enabled) {
    adStyleEl?.remove();
    adStyleEl = null;
    return;
  }
  if (!adStyleEl) {
    adStyleEl = document.createElement("style");
    adStyleEl.id = AD_STYLE_ID;
  }
  adStyleEl.textContent = `
/* Generic ad hiders */
*[class*="ad-"], *[class*="ads-"], *[id*="ad-"], *[id*="ads-"],
*[class*="advert"], *[id*="advert"], *[class*="sponsor"], *[id*="sponsor"],
*[class*="promo"], *[id*="promo"],
iframe[src*="doubleclick"],
iframe[src*="googlesyndication"],
iframe[src*="adservice"],
iframe[src*="googleads"],
iframe[src*="googleadservices"],
*[data-google-query-id],
*[href*="doubleclick"], *[href*="adservice"], *[href*="googleads"], *[href*="googleadservices"],
ins.adsbygoogle,
.ad, .ads, .advert, .sponsored {
  display: none !important;
}
*[class*="ad-"]::after, *[class*="ads-"]::after, *[id*="ad-"]::after, *[id*="ads-"]::after,
*[class*="advert"]::after, *[id*="advert"]::after, *[class*="sponsor"]::after, *[id*="sponsor"]::after,
*[class*="promo"]::after, *[id*="promo"]::after,
iframe[src*="doubleclick"]::after,
iframe[src*="googlesyndication"]::after,
iframe[src*="adservice"]::after,
iframe[src*="googleads"]::after,
iframe[src*="googleadservices"]::after,
*[data-google-query-id]::after,
*[href*="doubleclick"]::after, *[href*="adservice"]::after, *[href*="googleads"]::after, *[href*="googleadservices"]::after,
ins.adsbygoogle::after,
.ad::after, .ads::after, .advert::after, .sponsored {
  display: none !important;
  height: 0 !important;
  width: 0 !important;
}
/* YouTube specific */
ytd-promoted-sparkles-web-renderer,
ytd-promoted-video-renderer,
ytd-ad-slot-renderer,
#masthead-ad,
.ytd-display-ad-renderer,
.ytp-ad-module,
.ytp-ad-overlay-container,
.ytp-ad-image-overlay,
.ytp-ad-player-overlay,
ytm-promoted-sparkles-web-renderer,
ytm-promoted-video-renderer {
  display: none !important;
}
`;
  if (!adStyleEl.isConnected) {
    document.documentElement.appendChild(adStyleEl);
  }
}

function filterYouTubeItems(on) {
  if (!isYouTube()) return;
  ensureFocusStyle();

  const selectors = [
    "ytd-rich-item-renderer",
    "ytd-rich-grid-media",
    "ytd-compact-video-renderer",
    "ytd-grid-video-renderer",
    "ytd-video-renderer",
    "ytd-playlist-video-renderer",
    "ytd-grid-playlist-renderer",
    "ytd-radio-renderer",
    "ytd-search-refinement-card-renderer"
  ];

  const applyFilter = () => {
    selectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        const titleText = getVideoText(el);
        const match = titleMatchesProgramming(titleText);
        if (on && !match) {
          el.classList.add(BLOCKED_CLASS);
        } else {
          el.classList.remove(BLOCKED_CLASS);
        }
      });
    });

    const hideSelectors = [
      "ytd-rich-section-renderer #shorts-container",
      "ytd-reel-shelf-renderer",
      "ytd-merch-shelf-renderer",
      "ytd-promoted-sparkles-web-renderer",
      "ytd-ad-slot-renderer"
    ];
    hideSelectors.forEach((sel) => {
      let selector = document.querySelectorAll(sel);
      selector && selector.forEach((el) => {
        el.style.display = on ? "none" : "";
      });
    });
  };

  applyFilter();

  if (focusObserver) {
    focusObserver.disconnect();
  }

  if (on) {
    focusObserver = new MutationObserver(() => applyFilter());
    focusObserver.observe(document.body, { childList: true, subtree: true, attributes: false });
    document.documentElement.classList.add(FOCUS_CLASS);
  } else {
    focusObserver = null;
    document.documentElement.classList.remove(FOCUS_CLASS);
  }
}

function applyFocusMode(enabled) {
  if (!isYouTube()) return;
  focusEnabled = enabled;
  filterYouTubeItems(enabled);
}

function handleNavigationChange() {
  if (lastUrl === location.href) return;
  lastUrl = location.href;
  if (focusEnabled) {
    filterYouTubeItems(true);
  }
}

function scheduleReapply() {
  if (!focusEnabled || !isYouTube()) return;
  clearTimeout(reapplyTimeout);
  reapplyTimeout = setTimeout(() => filterYouTubeItems(true), 200);
}

function patchHistory(method) {
  const original = history[method];
  history[method] = function patchedHistory() {
    const res = original.apply(this, arguments);
    queueMicrotask(handleNavigationChange);
    return res;
  };
}

async function init() {
  try {
    const state = await chrome.runtime.sendMessage({ type: "darkey:getState" });
    if (state?.error) {
      throw new Error(state.error);
    }
    currentTabId = state?.tabId;
    applyStyle(state?.enabled ?? true);
    applyAdBlock(state?.adBlock ?? true);
    applyFocusMode(state?.focusMode ?? false);
  } catch (e) {
    // Fallback to defaults if message fails.
    applyStyle(true);
    applyAdBlock(true);
    applyFocusMode(false);
  }
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && currentTabId !== undefined) {
    const key = `tab-${currentTabId}-enabled`;
    if (changes[key]) {
      applyStyle(Boolean(changes[key].newValue));
    }
  }
  if (area === "sync" && changes.adBlock) {
    applyAdBlock(Boolean(changes.adBlock.newValue));
  }
  if (area === "sync" && changes.focusMode) {
    applyFocusMode(Boolean(changes.focusMode.newValue));
  }
});

chrome.runtime.onMessage.addListener((msg, _, sendResponse) => {
  if (msg?.type === "darkey:refresh") {
    init().then(() => sendResponse()).catch(() => sendResponse());
    return true; // keep the channel open
  }
  return undefined;
});

// Handle SPA navigations on YouTube so focus re-applies without manual toggle.
patchHistory("pushState");
patchHistory("replaceState");
window.addEventListener("popstate", handleNavigationChange);
window.addEventListener("yt-navigate-finish", handleNavigationChange);
window.addEventListener("yt-page-data-updated", handleNavigationChange);
window.addEventListener("scroll", scheduleReapply, { passive: true });

init();

