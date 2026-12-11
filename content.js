/**
 * DoomShield — Cross-Platform Content Script
 *
 * Scans text, image, carousel, and video (long & short) posts across
 * X (Twitter), Reddit, YouTube (including Shorts & Watch player), and Instagram
 * (including Feed, Explore, Modals, and Reels) using batched rAF updates.
 */

(() => {
  if (globalThis.__DOOMSHIELD_CONTENT_LOADED__) return;
  globalThis.__DOOMSHIELD_CONTENT_LOADED__ = true;

  const { DEFAULT_PACKS: PACKS, DEFAULT_SETTINGS: DEFAULTS, buildCustomPack: makeCustomPack } = globalThis;
  const classifier = globalThis.DoomShieldClassifier;

  if (!PACKS || !DEFAULTS || !classifier) {
    return;
  }

  const PLATFORM = detectPlatform(window.location.hostname);
  if (!PLATFORM) return;

  const SELECTORS = {
    x: 'article[data-testid="tweet"], div[data-testid="trend"], div[data-testid="notification"], li[role="listitem"]',
    reddit: [
      "article",
      "shreddit-post",
      "shreddit-comment",
      'div[data-testid="post-container"]',
      'div[data-testid="search-post-unit"]',
      'div[data-testid="search-post-with-content-preview"]',
      'article[data-testid="post-unit"]',
      ".thing"
    ].join(", "),
    youtube: [
      "ytd-rich-item-renderer",
      "ytd-video-renderer",
      "ytd-grid-video-renderer",
      "ytd-compact-video-renderer",
      "ytd-playlist-video-renderer",
      "ytd-reel-item-renderer",
      "ytd-reel-video-renderer",
      "ytd-comment-thread-renderer",
      "ytm-video-with-context-renderer",
      "ytm-rich-item-renderer",
      "ytm-compact-video-renderer",
      "ytm-reel-item-renderer",
      "ytm-reel-player-overlay-renderer",
      "ytm-shorts-lockup-view-model",
      "ytm-shorts-lockup-view-model-v2",
      "yt-lockup-view-model"
    ].join(", "),
    instagram: 'article, div[role="presentation"], a[href*="/reel/"], a[href*="/reels/"], a[href*="/p/"]'
  };

  const GENERIC_ALT_OR_ARIA = new Set([
    "image",
    "photo",
    "video",
    "embedded video",
    "gif",
    "thumbnail",
    "avatar",
    "profile photo",
    "profile picture",
    "post image",
    "double tap to like",
    "like",
    "unlike",
    "comment",
    "share post",
    "save",
    "remove",
    "more options",
    "play",
    "pause",
    "audio is muted",
    "toggle audio",
    "control",
    "next",
    "go back",
    "close",
    "subscribe"
  ]);

  const SHADOW_OVERLAY_CSS = `
    :host(.doomshield-positioned) { position: relative !important; }
    :host(.doomshield-blocked) { min-height: 140px !important; overflow: hidden !important; }
    :host(.doomshield-blocked) > *:not(.doomshield-overlay):not(.doomshield-official-badge):not(style) {
      filter: blur(26px) saturate(0.15) brightness(0.4) !important;
      opacity: 0.1 !important;
      pointer-events: none !important;
      user-select: none !important;
    }
    .doomshield-overlay {
      position: absolute !important; inset: 0 !important; z-index: 2147483640 !important;
      box-sizing: border-box !important; display: flex !important; flex-direction: column !important;
      align-items: center !important; justify-content: center !important; gap: 8px !important;
      padding: 14px 16px !important; margin: 0 !important; border-radius: 12px !important;
      border: 1px solid rgba(52, 211, 153, 0.36) !important;
      background: rgba(10, 14, 20, 0.88) !important;
      backdrop-filter: blur(18px) saturate(0.65) !important;
      -webkit-backdrop-filter: blur(18px) saturate(0.65) !important;
      color: #f1f5f9 !important;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      font-size: 13px !important; line-height: 1.4 !important; text-align: center !important;
      pointer-events: auto !important;
    }
    .doomshield-overlay-header { display: inline-flex !important; align-items: center !important; justify-content: center !important; gap: 6px !important; max-width: 100% !important; }
    .doomshield-shield-icon { width: 15px !important; height: 15px !important; flex-shrink: 0 !important; color: #34d399 !important; }
    .doomshield-badge {
      display: inline-block !important; font-size: 10px !important; font-weight: 700 !important;
      letter-spacing: 0.08em !important; text-transform: uppercase !important; color: #6ee7b7 !important;
      background: rgba(16, 185, 129, 0.14) !important; border: 1px solid rgba(52, 211, 153, 0.35) !important;
      border-radius: 999px !important; padding: 2px 9px !important; max-width: 100% !important;
      overflow: hidden !important; text-overflow: ellipsis !important; white-space: nowrap !important;
    }
    .doomshield-quote { margin: 0 !important; padding: 0 !important; max-width: 340px !important; font-size: 13px !important; font-weight: 500 !important; color: #e2e8f0 !important; }
    .doomshield-actions { display: flex !important; flex-wrap: wrap !important; align-items: center !important; justify-content: center !important; gap: 8px !important; margin-top: 2px !important; }
    .doomshield-reason {
      display: inline-flex !important; align-items: center !important; padding: 4px 10px !important;
      border-radius: 999px !important; font-size: 11px !important; font-weight: 600 !important;
      color: #fde68a !important; background: rgba(245, 158, 11, 0.15) !important;
      border: 1px solid rgba(251, 191, 36, 0.36) !important; max-width: 260px !important;
      overflow: hidden !important; text-overflow: ellipsis !important; white-space: nowrap !important;
    }
    .doomshield-reveal-btn {
      appearance: none !important; min-height: 28px !important; padding: 5px 12px !important;
      border-radius: 8px !important; border: 1px solid rgba(148, 163, 184, 0.42) !important;
      background: rgba(30, 41, 59, 0.92) !important; color: #f8fafc !important;
      font-size: 12px !important; font-weight: 600 !important; cursor: pointer !important;
    }
    .doomshield-official-badge {
      position: absolute !important; top: 8px !important; right: 44px !important; z-index: 2147483635 !important;
      display: inline-flex !important; align-items: center !important; padding: 3px 9px !important;
      border-radius: 999px !important; border: 1px solid rgba(52, 211, 153, 0.48) !important;
      background: rgba(6, 78, 59, 0.9) !important; color: #ecfdf5 !important;
      font-family: system-ui, -apple-system, sans-serif !important; font-size: 11px !important; font-weight: 600 !important;
      pointer-events: none !important; user-select: none !important;
    }
  `;

  const cardSignatures = new WeakMap();
  const guardedVideos = new WeakMap();
  const countedSignatures = new Set();
  const MAX_COUNTED_SIGNATURES = 1200;

  let currentSettings = { ...DEFAULTS };
  let pendingCards = new Set();
  let scanScheduled = false;
  let drainInProgress = false;
  let pendingBlockIncrements = 0;
  let counterFlushActive = false;

  function detectPlatform(hostname) {
    const host = String(hostname || "").toLowerCase();
    if (host === "x.com" || host === "twitter.com" || host.endsWith(".x.com") || host.endsWith(".twitter.com")) {
      return "x";
    }
    if (host === "www.reddit.com" || host === "old.reddit.com" || host.endsWith(".reddit.com")) {
      return "reddit";
    }
    if (host === "www.youtube.com" || host === "m.youtube.com" || host.endsWith(".youtube.com")) {
      return "youtube";
    }
    if (host === "www.instagram.com" || host.endsWith(".instagram.com")) {
      return "instagram";
    }
    return null;
  }

  const EXT_API =
    typeof globalThis.browser !== "undefined" && globalThis.browser?.storage
      ? globalThis.browser
      : typeof globalThis.chrome !== "undefined"
        ? globalThis.chrome
        : null;

  function isExtensionContextValid() {
    return Boolean(EXT_API && EXT_API.runtime && EXT_API.runtime.id && EXT_API.storage && EXT_API.storage.local);
  }

  async function loadSettings() {
    if (!isExtensionContextValid()) return { ...DEFAULTS };
    try {
      const stored = await EXT_API.storage.local.get(Object.keys(DEFAULTS));
      return {
        ...DEFAULTS,
        ...stored,
        activePacks: Array.isArray(stored.activePacks) ? stored.activePacks : [...DEFAULTS.activePacks],
        customKeywords: Array.isArray(stored.customKeywords) ? stored.customKeywords : []
      };
    } catch {
      return { ...DEFAULTS };
    }
  }

  function enqueueBlockedIncrement() {
    pendingBlockIncrements += 1;
    void flushBlockedCount();
  }

  async function flushBlockedCount() {
    if (counterFlushActive || !isExtensionContextValid()) return;
    counterFlushActive = true;

    try {
      while (pendingBlockIncrements > 0) {
        const delta = pendingBlockIncrements;
        pendingBlockIncrements = 0;
        const { blockedCount = 0 } = await EXT_API.storage.local.get("blockedCount");
        const nextCount = Math.max(0, Number(blockedCount) || 0) + delta;
        currentSettings.blockedCount = nextCount;
        await EXT_API.storage.local.set({ blockedCount: nextCount });
      }
    } catch {
      // Ignore storage errors if extension context is reloaded mid-session.
    } finally {
      counterFlushActive = false;
      if (pendingBlockIncrements > 0) {
        void flushBlockedCount();
      }
    }
  }

  function isMeaningfulAlt(text) {
    const clean = String(text || "").trim();
    if (clean.length < 3) return false;
    return !GENERIC_ALT_OR_ARIA.has(clean.toLowerCase());
  }

  function collectUniqueTexts(parts) {
    const seen = new Set();
    const out = [];
    for (const part of parts) {
      const clean = String(part || "").replace(/\s+/g, " ").trim();
      if (!clean || seen.has(clean)) continue;
      seen.add(clean);
      out.push(clean);
    }
    return out.join(" ");
  }

  function getFallbackCardText(card, skipHeader = false) {
    const parts = [];
    for (const child of card.children) {
      if (
        child.classList.contains("doomshield-overlay") ||
        child.classList.contains("doomshield-official-badge")
      ) {
        continue;
      }
      if (skipHeader && child.tagName === "HEADER") continue;
      parts.push(child.textContent);
    }
    return parts.join(" ");
  }

  function isInstagramReelCard(el) {
    return el instanceof Element && el.getAttribute("data-doomshield-ig-reel") === "1";
  }

  function isValidCard(el) {
    if (!(el instanceof Element) || !el.isConnected) return false;
    if (el.closest(".doomshield-overlay")) return false;

    if (PLATFORM === "x") {
      if (el.matches('li[role="listitem"]')) {
        if (el.parentElement?.closest('article[data-testid="tweet"]')) return false;
        if (el.querySelector('article[data-testid="tweet"]')) return false;
        return Boolean(el.querySelector('a[href*="/status/"]') && el.querySelector("img, video"));
      }
      if (el.matches('div[data-testid="trend"], div[data-testid="notification"]')) {
        return !el.parentElement?.closest('article[data-testid="tweet"]');
      }
      return true;
    }

    if (PLATFORM === "reddit") {
      if (el.matches("article")) {
        return Boolean(el.querySelector("shreddit-post")) && !el.parentElement?.closest("shreddit-post");
      }
      if (el.matches("shreddit-post")) {
        const outerArticle = el.parentElement?.closest("article");
        if (outerArticle && outerArticle.querySelectorAll("shreddit-post").length === 1) {
          return false;
        }
        return true;
      }
      if (el.matches("shreddit-comment")) {
        return !el.parentElement?.closest("shreddit-comment");
      }
      if (el.matches(".thing") && el.parentElement?.closest(".thing")) return false;
      if (el.matches('div[data-testid="post-container"]') && el.parentElement?.closest("shreddit-post, article")) {
        return false;
      }
      return true;
    }

    if (PLATFORM === "youtube") {
      if (el.id === "player-container-inner" || el.id === "movie_player") return true;
      if (el.parentElement?.closest(SELECTORS.youtube)) return false;
      return true;
    }

    if (PLATFORM === "instagram") {
      if (el.matches("article")) return true;
      if (isInstagramReelCard(el)) {
        return !el.parentElement?.closest("article") && Boolean(el.querySelector("video"));
      }
      if (el.matches('div[role="presentation"]')) {
        if (el.parentElement?.closest("article")) return false;
        if (!el.closest('[role="dialog"]')) return false;
        if (el.querySelector("article")) return false;
        return Boolean(el.querySelector("img, video"));
      }
      if (el.matches('a[href*="/reel/"], a[href*="/reels/"], a[href*="/p/"]')) {
        if (el.parentElement?.closest("article")) return false;
        if (el.parentElement?.closest('[role="dialog"] div[role="presentation"]')) return false;
        if (el.parentElement?.closest('[data-doomshield-ig-reel="1"]')) return false;
        return Boolean(el.querySelector("img, video"));
      }
    }

    return true;
  }

  function extractFromX(card) {
    const textParts = [];
    const tweetTexts = card.querySelectorAll('div[data-testid="tweetText"]');
    for (const node of tweetTexts) {
      textParts.push(node.textContent);
    }

    const cardWrappers = card.querySelectorAll('div[data-testid="card.wrapper"], div[data-testid="quoteTweet"]');
    for (const wrapper of cardWrappers) {
      textParts.push(wrapper.textContent);
    }

    const mediaImgs = card.querySelectorAll('div[data-testid="tweetPhoto"] img[alt], img[alt]');
    for (const img of mediaImgs) {
      if (img.closest('div[data-testid="Tweet-User-Avatar"]')) continue;
      const alt = img.getAttribute("alt");
      if (isMeaningfulAlt(alt)) textParts.push(alt);
    }

    const mediaLabels = card.querySelectorAll('div[data-testid="videoComponent"] [aria-label], div[data-testid="videoPlayer"] [aria-label]');
    for (const node of mediaLabels) {
      const label = node.getAttribute("aria-label");
      if (isMeaningfulAlt(label)) textParts.push(label);
    }

    if (card.matches('div[data-testid="trend"], div[data-testid="notification"], li[role="listitem"]') || textParts.length === 0) {
      textParts.push(getFallbackCardText(card));
    }

    let authorHandle = "";
    const userNameBlock = card.querySelector('div[data-testid="User-Name"], div[data-testid="User-Names"]');
    if (userNameBlock) {
      const spans = userNameBlock.querySelectorAll("span");
      for (const span of spans) {
        const value = (span.textContent || "").trim();
        if (/^@[A-Za-z0-9_]{1,30}$/.test(value)) {
          authorHandle = value;
          break;
        }
      }
      if (!authorHandle) {
        const link = userNameBlock.querySelector('a[href^="/"]');
        const href = link?.getAttribute("href") || "";
        const seg = href.replace(/^\//, "").split(/[/?#]/)[0];
        if (seg) authorHandle = `@${seg}`;
      }
    }

    const isVerified = Boolean(userNameBlock?.querySelector('svg[data-testid="icon-verified"]'));
    const hasMedia = Boolean(
      card.querySelector(
        'div[data-testid="tweetPhoto"], div[data-testid="videoPlayer"], div[data-testid="videoComponent"], div[data-testid="card.wrapper"], video, img[src*="pbs.twimg.com/media"], img[src*="video_thumb"]'
      )
    );

    return {
      text: collectUniqueTexts(textParts),
      authorHandle,
      isVerified,
      hasMedia
    };
  }

  function extractFromReddit(card) {
    const postEl = card.matches("shreddit-post, shreddit-comment")
      ? card
      : card.querySelector("shreddit-post") || card;

    const textParts = [];
    const attrTitle = postEl.getAttribute("post-title");
    if (attrTitle) textParts.push(attrTitle);

    const subreddit = postEl.getAttribute("subreddit-prefixed-name");
    if (subreddit) textParts.push(subreddit);

    const contentHref = postEl.getAttribute("content-href") || postEl.getAttribute("permalink") || "";
    if (contentHref) {
      const slug = contentHref.split("/").filter(Boolean).pop();
      if (slug && slug.length > 4) {
        textParts.push(slug.replace(/[_-]+/g, " "));
      }
    }

    const contentNodes = card.querySelectorAll(
      '[slot="title"], [slot="text-body"], [slot="comment"], h1, h2, h3, a[data-testid="post-title"], .title a.title, .md, p'
    );
    for (const node of contentNodes) {
      if (node.closest(".doomshield-overlay")) continue;
      textParts.push(node.textContent);
    }

    const imgs = card.querySelectorAll("img[alt]");
    for (const img of imgs) {
      const alt = img.getAttribute("alt");
      if (isMeaningfulAlt(alt)) textParts.push(alt);
    }

    // Also include light-DOM card text for Reddit Search units & fallback cards.
    textParts.push(getFallbackCardText(card));

    let authorHandle = postEl.getAttribute("author") || postEl.getAttribute("data-author") || "";
    if (!authorHandle) {
      const authorLink = card.querySelector('a[href^="/user/"], a[href*="/u/"], a.author');
      if (authorLink) {
        authorHandle = (authorLink.textContent || "").trim();
      }
    }
    if (authorHandle && !authorHandle.startsWith("u/") && !authorHandle.startsWith("@")) {
      authorHandle = `u/${authorHandle}`;
    }

    const hasMedia = Boolean(
      card.querySelector(
        'video, shreddit-player, gallery-carousel, [slot="post-media-container"] img, img.preview-img, img[src*="redd.it"], a.thumbnail img'
      )
    );

    return {
      text: collectUniqueTexts(textParts),
      authorHandle,
      isVerified: false,
      hasMedia
    };
  }

  function extractFromYouTube(card) {
    const textParts = [];
    const titleNodes = card.querySelectorAll(
      [
        "#video-title",
        "#video-title-link",
        "h2",
        "h3",
        ".yt-lockup-metadata-view-model__title",
        ".shortsLockupViewModelHostMetadataTitle",
        ".ytShortsLockupViewModelHostMetadataTitle",
        ".ytShortsVideoTitleViewModelHost",
        "ytd-reel-player-header-renderer",
        "yt-shorts-video-title-view-model",
        ".yt-core-attributed-string",
        "#description-text",
        ".metadata-snippet-text",
        "#content-text"
      ].join(", ")
    );
    for (const node of titleNodes) {
      if (node.closest(".doomshield-overlay")) continue;
      textParts.push(node.textContent);
    }

    const ariaLinks = card.querySelectorAll("a[aria-label]");
    for (const link of ariaLinks) {
      const label = link.getAttribute("aria-label");
      if (isMeaningfulAlt(label) && label.length > 6) textParts.push(label);
    }

    const imgs = card.querySelectorAll("img[alt]");
    for (const img of imgs) {
      const alt = img.getAttribute("alt");
      if (isMeaningfulAlt(alt)) textParts.push(alt);
    }

    textParts.push(getFallbackCardText(card));

    let authorHandle = "";
    const handleLink = card.querySelector('a[href^="/@"], a[href*="youtube.com/@"]');
    if (handleLink) {
      const href = handleLink.getAttribute("href") || "";
      const match = href.match(/\/(@[A-Za-z0-9._-]+)/);
      if (match) {
        authorHandle = match[1];
      }
    }
    if (!authorHandle) {
      const channelNode = card.querySelector(
        "ytd-channel-name a, #channel-name a, #author-text, .ytm-badge-and-byline-item-byline"
      );
      if (channelNode) {
        authorHandle = (channelNode.textContent || "").trim();
      }
    }

    const isVerified = Boolean(
      card.querySelector('ytd-badge-supported-renderer[aria-label*="Verified"], [aria-label="Verified"]')
    );
    const hasMedia = !card.matches("ytd-comment-thread-renderer");

    return {
      text: collectUniqueTexts(textParts),
      authorHandle,
      isVerified,
      hasMedia
    };
  }

  function extractFromInstagram(card) {
    const textParts = [];

    const imgs = card.querySelectorAll("img[alt]");
    for (const img of imgs) {
      const alt = img.getAttribute("alt");
      if (isMeaningfulAlt(alt)) textParts.push(alt);
    }

    const videos = card.querySelectorAll("video[aria-label]");
    for (const video of videos) {
      const label = video.getAttribute("aria-label");
      if (isMeaningfulAlt(label)) textParts.push(label);
    }

    const ariaNodes = card.querySelectorAll("[aria-label]");
    for (const node of ariaNodes) {
      if (node.closest(".doomshield-overlay")) continue;
      const label = node.getAttribute("aria-label");
      if (isMeaningfulAlt(label) && label.length >= 10) textParts.push(label);
    }

    const textNodes = card.querySelectorAll('h1, h2, h3, span, p, li, a[href*="/explore/tags/"]');
    for (const node of textNodes) {
      if (node.closest(".doomshield-overlay")) continue;
      if (node.closest("header")) continue;
      if (node.closest("button") || node.tagName === "TIME") continue;
      const value = (node.textContent || "").trim();
      if (value && value.length >= 2) {
        textParts.push(value);
      }
    }

    if (textParts.length === 0) {
      textParts.push(getFallbackCardText(card, true));
    }

    let authorHandle = "";
    const headerLink = card.querySelector('header a[href^="/"]');
    const candidateLinks = headerLink
      ? [headerLink]
      : Array.from(card.querySelectorAll('a[role="link"][href^="/"], a[href^="/"]'));

    for (const link of candidateLinks) {
      const href = link.getAttribute("href") || "";
      if (/^\/(p|reel|reels|explore|stories|direct|accounts)\b/i.test(href)) continue;
      const match = href.match(/^\/([A-Za-z0-9._]{2,35})\/?$/);
      if (match) {
        authorHandle = `@${match[1]}`;
        break;
      }
    }

    if (!authorHandle) {
      for (const img of imgs) {
        const alt = img.getAttribute("alt") || "";
        const byMatch = alt.match(/(?:Photo|Video|Reel) by (?:@)?([A-Za-z0-9._]{2,35})/i);
        if (byMatch) {
          authorHandle = `@${byMatch[1]}`;
          break;
        }
      }
    }

    const isVerified = Boolean(card.querySelector('svg[aria-label="Verified"]'));
    const hasMedia = Boolean(card.querySelector("video, img"));

    return {
      text: collectUniqueTexts(textParts),
      authorHandle,
      isVerified,
      hasMedia
    };
  }

  function extractPostData(card) {
    if (PLATFORM === "x") return extractFromX(card);
    if (PLATFORM === "reddit") return extractFromReddit(card);
    if (PLATFORM === "youtube") return extractFromYouTube(card);
    if (PLATFORM === "instagram") return extractFromInstagram(card);
    return { text: "", authorHandle: "", isVerified: false, hasMedia: false };
  }

  function getPackMetadata(packId) {
    if (packId === "custom") {
      return makeCustomPack(currentSettings.customKeywords) || PACKS.doomsday;
    }
    return PACKS[packId] || PACKS.doomsday;
  }

  function createShieldIconSvg() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("doomshield-shield-icon");

    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z");
    svg.appendChild(path);
    return svg;
  }

  function getAllVideosInside(card) {
    const videos = Array.from(card.querySelectorAll("video"));
    if (card.shadowRoot) {
      videos.push(...card.shadowRoot.querySelectorAll("video"));
    }
    return videos;
  }

  function enforceVideoBlockState(card, shouldBlock) {
    if (shouldBlock) {
      card.dataset.doomshieldBlocked = "1";
    } else {
      delete card.dataset.doomshieldBlocked;
    }

    for (const video of getAllVideosInside(card)) {
      if (shouldBlock) {
        if (!guardedVideos.has(video)) {
          const onPlay = () => {
            if (card.dataset.doomshieldBlocked === "1") {
              try {
                video.muted = true;
                video.pause();
              } catch {
                // Ignore playback restrictions.
              }
            }
          };
          guardedVideos.set(video, onPlay);
          video.addEventListener("play", onPlay);
        }

        if (video.dataset.doomshieldWasMuted === undefined) {
          video.dataset.doomshieldWasMuted = video.muted ? "1" : "0";
        }
        try {
          video.muted = true;
          if (!video.paused) video.pause();
        } catch {
          // Ignore playback restrictions.
        }
      } else if (video.dataset.doomshieldWasMuted !== undefined) {
        video.muted = video.dataset.doomshieldWasMuted === "1";
        delete video.dataset.doomshieldWasMuted;
      }
    }
  }

  function setChildrenInert(card, shouldInert) {
    for (const child of card.children) {
      if (child.classList.contains("doomshield-overlay") || child.classList.contains("doomshield-official-badge")) {
        continue;
      }
      if (shouldInert) {
        if (!child.hasAttribute("inert")) {
          child.setAttribute("inert", "");
          child.setAttribute("data-doomshield-inert", "1");
        }
      } else if (child.getAttribute("data-doomshield-inert") === "1") {
        child.removeAttribute("inert");
        child.removeAttribute("data-doomshield-inert");
      }
    }
  }

  function getOverlayMountRoot(card) {
    if (card.shadowRoot && !card.shadowRoot.querySelector("slot:not([name])")) {
      if (!card.shadowRoot.querySelector('style[data-doomshield-shadow-style="1"]')) {
        const styleEl = document.createElement("style");
        styleEl.setAttribute("data-doomshield-shadow-style", "1");
        styleEl.textContent = SHADOW_OVERLAY_CSS;
        card.shadowRoot.appendChild(styleEl);
      }
      return card.shadowRoot;
    }
    return card;
  }

  function removeBlockOverlay(card) {
    card.classList.remove("doomshield-blocked");
    enforceVideoBlockState(card, false);
    setChildrenInert(card, false);

    const mountRoot = getOverlayMountRoot(card);
    for (const overlay of mountRoot.querySelectorAll(":scope > .doomshield-overlay")) {
      overlay.remove();
    }
    if (!mountRoot.querySelector(":scope > .doomshield-official-badge")) {
      card.classList.remove("doomshield-positioned");
    }
  }

  function removeOfficialBadge(card) {
    const mountRoot = getOverlayMountRoot(card);
    for (const badge of mountRoot.querySelectorAll(":scope > .doomshield-official-badge")) {
      badge.remove();
    }
    if (!card.classList.contains("doomshield-blocked")) {
      card.classList.remove("doomshield-positioned");
    }
  }

  function ensureCardPositioned(card) {
    card.setAttribute("data-doomshield-platform", PLATFORM);
    if (getComputedStyle(card).position === "static") {
      card.classList.add("doomshield-positioned");
    }
  }

  function preventAnchorClickWhileBlocked(event) {
    const card = event.currentTarget;
    if (!card.classList.contains("doomshield-blocked")) return;
    if (event.target instanceof Element && event.target.closest(".doomshield-reveal-btn")) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  function applyBlockOverlay(card, decision, signature, countIfNew = true) {
    removeOfficialBadge(card);
    ensureCardPositioned(card);

    const mountRoot = getOverlayMountRoot(card);
    const nextReasonText = `Blocked: ${decision.reason || "Spoiler detected"}`;
    const existingOverlay = mountRoot.querySelector(":scope > .doomshield-overlay");
    if (existingOverlay) {
      const existingReasonEl = existingOverlay.querySelector(".doomshield-reason");
      if (
        card.classList.contains("doomshield-blocked") &&
        existingReasonEl?.textContent === nextReasonText
      ) {
        enforceVideoBlockState(card, true);
        return;
      }
      existingOverlay.remove();
    }

    card.classList.add("doomshield-blocked");
    enforceVideoBlockState(card, true);
    setChildrenInert(card, true);

    if (card.tagName === "A" && !card.dataset.doomshieldAnchorGuarded) {
      card.dataset.doomshieldAnchorGuarded = "1";
      card.addEventListener("click", preventAnchorClickWhileBlocked);
    }

    const pack = getPackMetadata(decision.packId);

    const overlay = document.createElement("div");
    overlay.className = "doomshield-overlay";
    overlay.setAttribute("role", "region");
    overlay.setAttribute("aria-label", `${pack.title} spoiler shield`);

    const header = document.createElement("div");
    header.className = "doomshield-overlay-header";
    header.appendChild(createShieldIconSvg());

    const badge = document.createElement("span");
    badge.className = "doomshield-badge";
    badge.textContent = pack.badge;
    header.appendChild(badge);

    const quote = document.createElement("p");
    quote.className = "doomshield-quote";
    quote.textContent = pack.quote;

    const actions = document.createElement("div");
    actions.className = "doomshield-actions";

    const reasonPill = document.createElement("span");
    reasonPill.className = "doomshield-reason";
    reasonPill.textContent = nextReasonText;

    const revealBtn = document.createElement("button");
    revealBtn.type = "button";
    revealBtn.className = "doomshield-reveal-btn";
    revealBtn.textContent = "Reveal Anyway";
    revealBtn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      card.dataset.doomshieldRevealed = signature;
      removeBlockOverlay(card);
    });

    actions.appendChild(reasonPill);
    actions.appendChild(revealBtn);

    overlay.appendChild(header);
    overlay.appendChild(quote);
    overlay.appendChild(actions);

    mountRoot.appendChild(overlay);

    if (countIfNew && !countedSignatures.has(signature)) {
      if (countedSignatures.size >= MAX_COUNTED_SIGNATURES) {
        const oldest = countedSignatures.values().next().value;
        countedSignatures.delete(oldest);
      }
      countedSignatures.add(signature);
      enqueueBlockedIncrement();
    }
  }

  function applyOfficialBadge(card) {
    removeBlockOverlay(card);
    ensureCardPositioned(card);

    const mountRoot = getOverlayMountRoot(card);
    let badge = mountRoot.querySelector(":scope > .doomshield-official-badge");
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "doomshield-official-badge";
      badge.textContent = "✓ Official Update";
      mountRoot.appendChild(badge);
    }
  }

  async function runBackgroundAiCheck(card, text, decision, signature) {
    if (typeof LanguageModel === "undefined") return;
    const pack = getPackMetadata(decision.packId);
    const aiDecision = await classifier.evaluateBorderlineWithAI({
      text,
      packId: pack.id,
      packTitle: pack.title
    });

    if (!aiDecision || aiDecision.action !== "BLOCK") return;
    if (!card.isConnected || !currentSettings.enabled) return;
    if (cardSignatures.get(card) !== signature) return;
    if (card.dataset.doomshieldRevealed === signature) return;

    applyBlockOverlay(card, aiDecision, signature, true);
  }

  function evaluateDecisionForCard(card, data, forceReeval = false) {
    if (!currentSettings.enabled) {
      removeBlockOverlay(card);
      removeOfficialBadge(card);
      cardSignatures.delete(card);
      return;
    }

    const { text, authorHandle, isVerified, hasMedia } = data;
    if (!text) return;

    const signature = `${authorHandle.toLowerCase()}::${hasMedia ? "M" : "T"}::${text.slice(0, 500)}`;
    if (!forceReeval && cardSignatures.get(card) === signature) {
      return;
    }
    cardSignatures.set(card, signature);

    if (card.dataset.doomshieldRevealed === signature) {
      removeBlockOverlay(card);
      return;
    }

    const decision = classifier.classifyPost({
      text,
      authorHandle,
      isVerified,
      hasMedia,
      settings: currentSettings
    });

    if (decision.action === "BLOCK") {
      applyBlockOverlay(card, decision, signature, true);
    } else if (decision.action === "ALLOW_OFFICIAL") {
      applyOfficialBadge(card);
    } else {
      removeBlockOverlay(card);
      removeOfficialBadge(card);

      if (decision.needsAiCheck && typeof LanguageModel !== "undefined") {
        void runBackgroundAiCheck(card, text, decision, signature);
      }
    }
  }

  function evaluateCard(card, forceReeval = false) {
    if (!isValidCard(card)) return;
    const data = extractPostData(card);
    evaluateDecisionForCard(card, data, forceReeval);
  }

  function evaluateYouTubeWatchPlayer(forceReeval = false) {
    if (PLATFORM !== "youtube") return;
    const watchRoot = document.querySelector("ytd-watch-flexy");
    if (!watchRoot) return;

    const playerCard =
      watchRoot.querySelector("#player-container-inner") ||
      watchRoot.querySelector("#movie_player") ||
      watchRoot.querySelector("ytd-player");
    if (!playerCard) return;

    if (!currentSettings.enabled) {
      removeBlockOverlay(playerCard);
      removeOfficialBadge(playerCard);
      cardSignatures.delete(playerCard);
      return;
    }

    const titleText =
      watchRoot.querySelector("ytd-watch-metadata h1, #title h1, h1.ytd-watch-metadata")?.textContent || "";
    if (!titleText.trim()) return;

    const descText =
      watchRoot.querySelector("ytd-watch-metadata #description-inline-expander, ytd-watch-metadata #description")
        ?.textContent || "";

    let authorHandle = "";
    const ownerLink = watchRoot.querySelector('ytd-watch-metadata a[href^="/@"], #owner a[href^="/@"]');
    if (ownerLink) {
      const match = (ownerLink.getAttribute("href") || "").match(/\/(@[A-Za-z0-9._-]+)/);
      if (match) authorHandle = match[1];
    }
    if (!authorHandle) {
      authorHandle = (watchRoot.querySelector("ytd-watch-metadata ytd-channel-name a")?.textContent || "").trim();
    }

    const isVerified = Boolean(
      watchRoot.querySelector('ytd-watch-metadata [aria-label*="Verified"]')
    );

    evaluateDecisionForCard(
      playerCard,
      {
        text: `${titleText} ${descText.slice(0, 600)}`,
        authorHandle,
        isVerified,
        hasMedia: true
      },
      forceReeval
    );
  }

  function discoverInstagramReelContainers(root = document) {
    if (PLATFORM !== "instagram" || !(root instanceof Element || root instanceof Document)) {
      return [];
    }

    const discovered = [];
    const videos = root.querySelectorAll("video");
    for (const video of videos) {
      if (video.closest('article, [role="dialog"] div[role="presentation"], a[href*="/reel/"], a[href*="/reels/"], a[href*="/p/"]')) {
        continue;
      }

      let current = video.parentElement;
      let best = null;
      for (let depth = 0; depth < 7 && current; depth += 1) {
        const tag = current.tagName;
        if (tag === "BODY" || tag === "MAIN" || tag === "SECTION" || current.getAttribute("role") === "main") {
          break;
        }
        if (current.querySelector('nav, [role="navigation"]')) {
          break;
        }
        if (current.querySelectorAll("video").length > 1) {
          break;
        }
        const hasOverlayMeta = Boolean(current.querySelector('a[href^="/"], span, h1'));
        if (hasOverlayMeta) {
          best = current;
        }
        current = current.parentElement;
      }

      if (best) {
        best.setAttribute("data-doomshield-ig-reel", "1");
        discovered.push(best);
      }
    }

    return discovered;
  }

  async function drainPendingCards() {
    if (drainInProgress) return;
    drainInProgress = true;

    try {
      let ranWatchCheck = false;
      const BATCH_SIZE = 15;
      while (pendingCards.size > 0) {
        const batch = [];
        for (const card of pendingCards) {
          pendingCards.delete(card);
          batch.push(card);
          if (batch.length >= BATCH_SIZE) break;
        }

        await new Promise((resolve) => {
          requestAnimationFrame(() => {
            for (const card of batch) {
              evaluateCard(card, false);
            }
            if (!ranWatchCheck) {
              ranWatchCheck = true;
              evaluateYouTubeWatchPlayer(false);
            }
            resolve();
          });
        });

        if (pendingCards.size > 0 && globalThis.scheduler && typeof globalThis.scheduler.yield === "function") {
          await globalThis.scheduler.yield();
        }
      }

      if (!ranWatchCheck && PLATFORM === "youtube") {
        await new Promise((resolve) => {
          requestAnimationFrame(() => {
            evaluateYouTubeWatchPlayer(false);
            resolve();
          });
        });
      }
    } finally {
      drainInProgress = false;
      if (pendingCards.size > 0) {
        scheduleScan();
      }
    }
  }

  function scheduleScan() {
    if (scanScheduled) return;
    scanScheduled = true;
    requestAnimationFrame(() => {
      scanScheduled = false;
      void drainPendingCards();
    });
  }

  function queueCardsInNode(root) {
    const selector = SELECTORS[PLATFORM];
    if (!selector || !(root instanceof Element)) return;

    if (root.matches(selector)) {
      pendingCards.add(root);
    } else {
      const ancestorCard = root.closest(selector);
      if (ancestorCard) {
        pendingCards.add(ancestorCard);
      }
    }

    for (const node of root.querySelectorAll(selector)) {
      pendingCards.add(node);
    }

    if (PLATFORM === "instagram") {
      for (const reelCard of discoverInstagramReelContainers(root)) {
        pendingCards.add(reelCard);
      }
      const existingReelParent = root.closest('[data-doomshield-ig-reel="1"]');
      if (existingReelParent) {
        pendingCards.add(existingReelParent);
      }
    }
  }

  async function rescanAll(forceReeval = true) {
    const selector = SELECTORS[PLATFORM];
    if (!selector) return;

    const cards = Array.from(document.querySelectorAll(selector));
    if (PLATFORM === "instagram") {
      cards.push(...discoverInstagramReelContainers(document));
    }

    const uniqueCards = Array.from(new Set(cards));
    const BATCH_SIZE = 15;

    for (let i = 0; i < uniqueCards.length; i += BATCH_SIZE) {
      const batch = uniqueCards.slice(i, i + BATCH_SIZE);
      await new Promise((resolve) => {
        requestAnimationFrame(() => {
          for (const card of batch) {
            evaluateCard(card, forceReeval);
          }
          if (i === 0) {
            evaluateYouTubeWatchPlayer(forceReeval);
          }
          resolve();
        });
      });

      if (i + BATCH_SIZE < uniqueCards.length && globalThis.scheduler && typeof globalThis.scheduler.yield === "function") {
        await globalThis.scheduler.yield();
      }
    }

    if (uniqueCards.length === 0 && PLATFORM === "youtube") {
      requestAnimationFrame(() => evaluateYouTubeWatchPlayer(forceReeval));
    }
  }

  function startObserver() {
    const target = document.body || document.documentElement;
    if (!target) return;

    const observer = new MutationObserver((mutations) => {
      let hasUpdates = false;
      for (const mutation of mutations) {
        if (mutation.type === "childList") {
          if (mutation.target instanceof Element) {
            const parentCard = mutation.target.closest(SELECTORS[PLATFORM]);
            if (parentCard) {
              pendingCards.add(parentCard);
              hasUpdates = true;
            } else if (PLATFORM === "instagram") {
              const reelCard = mutation.target.closest('[data-doomshield-ig-reel="1"]');
              if (reelCard) {
                pendingCards.add(reelCard);
                hasUpdates = true;
              }
            } else if (PLATFORM === "youtube" && mutation.target.closest("ytd-watch-metadata, ytd-watch-flexy")) {
              hasUpdates = true;
            }
          }
          for (const added of mutation.addedNodes) {
            if (
              added instanceof Element &&
              !added.classList.contains("doomshield-overlay") &&
              !added.classList.contains("doomshield-official-badge")
            ) {
              queueCardsInNode(added);
              hasUpdates = true;
            }
          }
        } else if (mutation.type === "attributes" && mutation.target instanceof Element) {
          const card =
            mutation.target.closest(SELECTORS[PLATFORM]) ||
            (PLATFORM === "instagram" ? mutation.target.closest('[data-doomshield-ig-reel="1"]') : null);
          if (card) {
            pendingCards.add(card);
            hasUpdates = true;
          }
        }
      }

      if (hasUpdates && (pendingCards.size > 0 || PLATFORM === "youtube")) {
        scheduleScan();
      }
    });

    observer.observe(target, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["post-title", "author", "alt", "aria-label", "src"]
    });

    window.addEventListener("yt-navigate-finish", () => {
      void rescanAll(true);
    });
    window.addEventListener("popstate", () => {
      void rescanAll(true);
    });
  }

  function listenForSettingsChanges() {
    if (!isExtensionContextValid() || !EXT_API.storage.onChanged) return;
    EXT_API.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") return;

      const changedKeys = Object.keys(changes);
      const onlyCountChanged = changedKeys.length === 1 && changedKeys[0] === "blockedCount";
      if (onlyCountChanged) {
        currentSettings.blockedCount = changes.blockedCount.newValue ?? currentSettings.blockedCount;
        return;
      }

      for (const key of changedKeys) {
        currentSettings[key] = changes[key].newValue;
      }
      void rescanAll(true);
    });
  }

  async function init() {
    currentSettings = await loadSettings();
    listenForSettingsChanges();
    startObserver();
    await rescanAll(true);
  }

  void init();
})();
