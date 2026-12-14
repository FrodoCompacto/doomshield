# DoomShield — Violentmonkey Userscript (Firefox) & Extension Fork

> **Fork of [hemant-rgb/doomshield](https://github.com/hemant-rgb/doomshield)** — all original spoiler classification logic, keyword packs, DOM scanners, and UI design were created by [**hemant-rgb**](https://github.com/hemant-rgb).
>
> This fork packages DoomShield as a **self-contained Violentmonkey userscript** ([`doomshield.user.js`](doomshield.user.js)) so Firefox Desktop & Android users can install it permanently in one click without needing AMO signing or temporary add-on reloads.

DoomShield protects your feeds across **X (Twitter)**, **Reddit**, **YouTube (including Shorts)**, and **Instagram (including Reels & Explore)** across text posts, images, carousels, and long or short videos — while letting safe official updates (official trailers, ticket drops, and studio accounts) pass through.

---

## Quick Install — Violentmonkey (Firefox Desktop & Android)

1. Install [**Violentmonkey**](https://addons.mozilla.org/firefox/addon/violentmonkey/) in Firefox.
2. Click the direct install link below — Violentmonkey will detect the `.user.js` file and prompt you to install:

   👉 **[Install DoomShield Userscript (`doomshield.user.js`)](https://raw.githubusercontent.com/FrodoCompacto/doomshield/main/doomshield.user.js)**

3. Confirm installation in Violentmonkey and refresh any open tabs of **X**, **Reddit**, **YouTube**, or **Instagram**.

> Updates are checked automatically via `@updateURL` / `@downloadURL` pointing to this repository.

### Opening Settings in Violentmonkey
- Click the **Violentmonkey** icon in the Firefox toolbar → **⚙️ Open DoomShield Settings** (or **🛡️ Shield: ON / OFF** to pause/resume quickly).
- You can also click the **⚙** button next to **Reveal Anyway** on any blocked post overlay.

---

## What Changed in the Violentmonkey Port

[`doomshield.user.js`](doomshield.user.js) bundles all original files (`packs.js`, `classifier.js`, `content.js`, `overlay.css`, and the popup UI) into a single zero-dependency userscript:

- **Persistent Storage & Cross-Tab Sync**: Replaces `chrome.storage.local` / `browser.storage.local` with `GM_getValue`, `GM_setValue`, and `GM_addValueChangeListener`.
- **In-Page Settings Modal (Shadow DOM)**: Ports `popup.html` / `popup.css` / `popup.js` into an isolated Shadow DOM modal accessible from the Violentmonkey toolbar menu or blocked card overlays, preventing host-site CSS leaks and keyboard shortcut conflicts.
- **Firefox CSP & Trusted Types Safe**: Uses `@inject-into content`, `GM_addStyle`, and pure DOM APIs (zero `innerHTML` or `eval`).

---

## Features

- **Smart 3-Way Classification**: Distinguishes **Actual Spoilers / Leaks** (`BLOCK`), **Official Updates** (`✓ Official Update`), and **Unrelated / Safe Posts** (`SAFE`).
- **Text, Image & Video Protection**:
  - Covers tweets, quote tweets, media tiles, trends, Reddit posts/comments/search cards (including `<shreddit-post>` Shadow DOM), YouTube Home/Search/Sidebar/Comments/Shorts (`ytd-reel-video-renderer` & Shorts lockups) + `/watch` video player, and Instagram Feed, Modals, Explore grids, and vertical `/reels/` slides.
  - Inspects visible captions, titles, URL slugs, `img[alt]`, and `video[aria-label]` attributes.
  - Automatically pauses and mutes auto-playing `<video>` elements behind blocked cards (and restores mute state if you click **Reveal Anyway**).
- **Strict Mode & Media Shield**:
  - **Strict Mode** (enabled by default) blocks reaction spoiler posts and non-official mentions of protected shows/characters across text, photos, and videos.
  - Even with Strict Mode off, **Media Shield** blocks non-official photo/video/Short/Reel cards mentioning protected characters or franchises.
- **Preset & Custom Shields**:
  - **Avengers: Doomsday** (enabled by default)
  - **Stranger Things (Finale)** (toggleable)
  - **Live Cricket & Match Scores** (toggleable)
  - **Custom Watchlist**: Add any upcoming movie, show, or keyword directly from the settings panel.
- **100% Private & Local**: Runs completely on-device using local Violentmonkey / browser storage. No telemetry, no external API calls.

---

## How It Works

Every post card is evaluated synchronously by `classifyPost()` using the rules and keyword packs originally defined in [`packs.js`](packs.js) and [`classifier.js`](classifier.js):

1. **Step A — Hard Spoiler Override**:
   - Phrases such as `plot leak`, `camrip`, `theater leak`, `post-credit`, `ending explained`, `dies in`, `battleworld`, `set photo`, or `spoiler` paired with a franchise/character entity (while ignoring `"no spoilers"` / `"spoiler-free"`) are **always blocked**, even if official promo phrases appear.
2. **Step B — Official Update Allowance**:
   - When **Allow Official Trailers & News** is ON, verified/official handles (`@MarvelStudios`, `@Marvel`, `u/marvel`, `@Netflix`, `@ICC`, etc.) or posts with 2+ official promo tags (`official trailer`, `tickets on sale`, `imax poster`, `in theaters`, etc.) and zero plot/breakdown exclusions stay visible with a small **`✓ Official Update`** badge.
   - Third-party `"Official Trailer Breakdown"`, `"Easter Eggs"`, or `"Reaction"` videos are excluded from official whitelisting.
3. **Step C — Plot, Media & Strict Detection**:
   - **Plot + Character Co-occurrence**: Blocks posts combining a plot/incursion tag (`incursion`, `earth-828`, `tva`, `latveria`, `mask off`, `cameo`, `dies`, etc.) with a character/franchise tag (`Magneto`, `Steve Rogers`, `Doctor Doom`, etc.), or 2+ plot tags together.
   - **Media Shield**: Blocks non-official image/video cards mentioning primary franchise/character anchors (`strictSoloTags` or 2+ character tags).
   - **Strict Mode**: Blocks non-official primary anchor mentions, 2+ character combinations, or character + reaction spoiler phrases (`crying`, `shocked`, `no way`, `theater`, `jaw dropped`, etc.).
4. **Step D — Optional On-Device Chrome AI Fallback**:
   - On browsers exposing Chrome's local `LanguageModel` Prompt API, borderline posts (a single character + reaction words when Strict Mode is off) are evaluated asynchronously in the background without stalling scrolling.

### DOM Scanning & Frosted Shield

The scanner uses a `MutationObserver` and `requestAnimationFrame`-batched queue (`15` cards per frame) to scan dynamically loaded SPA feeds without jank:
- Applies `.doomshield-blocked` and a `backdrop-filter: blur(18px)` frosted overlay without altering scroll height or breaking virtualized feeds.
- Marks obscured underlying elements `inert` for keyboard/screen-reader safety while keeping the **Reveal Anyway** button accessible.
- Increments the live `blockedCount` counter once per unique post signature.

---

## Original MV3 Browser Extension (Also Included)

All original extension files remain intact in this repository if you prefer loading DoomShield as a browser extension instead of a userscript (for upstream updates to the extension, check [hemant-rgb/doomshield](https://github.com/hemant-rgb/doomshield)):

- **Chrome, Edge, Brave, Arc, Opera, or Vivaldi**: Open `chrome://extensions` (or equivalent) → enable **Developer mode** → **Load unpacked** → select the repository folder.
- **Firefox (Temporary Add-on)**: Open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on...** → choose [`manifest.json`](manifest.json).
- **Safari (macOS & iOS)**: Run `xcrun safari-web-extension-converter /path/to/doomshield`.

---

## Project Structure

```text
doomshield/
├── doomshield.user.js  # Standalone Violentmonkey userscript (all-in-one + Shadow DOM settings modal)
├── manifest.json       # Original MV3 extension config & host matches
├── packs.js            # Default settings, spoiler packs, & custom watchlist builder
├── classifier.js       # Synchronous 3-way classifier + optional LanguageModel check
├── content.js          # Cross-platform DOM scanner, video guard, & frosted overlay
├── overlay.css         # Frosted-glass blur overlay & Official Update badge styles
├── popup.html          # Dark-mode extension popup markup
├── popup.css           # Popup theme, accessible switches, & layout styles
├── popup.js            # Popup state sync via storage.local & X share intent
├── .gitignore
└── README.md
```

---

## Credits & License

- **Original project & author**: [DoomShield by hemant-rgb](https://github.com/hemant-rgb/doomshield)
- **Violentmonkey Firefox port**: [FrodoCompacto/doomshield](https://github.com/FrodoCompacto/doomshield)
- **License**: MIT
