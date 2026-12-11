# DoomShield — Smart Spoiler & Leak Blocker

Zero-setup, cross-browser **Manifest V3** extension built with plain Vanilla JavaScript, HTML, and CSS (no bundlers, no build steps, no API keys, and zero remote servers).

DoomShield protects your feeds across **X (Twitter)**, **Reddit**, **YouTube (including Shorts)**, and **Instagram (including Reels & Explore)** across text posts, images, carousels, and long or short videos — while letting safe official updates (official trailers, ticket drops, and studio accounts) pass through.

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
  - **Custom Watchlist**: Add any upcoming movie, show, or keyword directly from the popup.
- **100% Private & Local**: Runs completely on-device using `storage.local` (`browser.*` / `chrome.*`). No telemetry, no external API calls.

---

## How It Works

Every post card is evaluated synchronously by `classifyPost()` in [`classifier.js`](classifier.js) using rules and keyword packs defined in [`packs.js`](packs.js):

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
   - When Chrome's local `LanguageModel` Prompt API is available and ready, borderline posts (a single character + reaction words when Strict Mode is off) are evaluated asynchronously in the background without stalling scrolling.

### DOM Scanning & Frosted Shield

[`content.js`](content.js) uses a `MutationObserver` and `requestAnimationFrame`-batched queue (`15` cards per frame) to scan dynamically loaded SPA feeds without jank:
- Applies `.doomshield-blocked` and a `backdrop-filter: blur(18px)` frosted overlay ([`overlay.css`](overlay.css)) without altering scroll height or breaking virtualized feeds.
- Marks obscured underlying elements `inert` for keyboard/screen-reader safety while keeping the **Reveal Anyway** button accessible.
- Increments the live `blockedCount` counter once per unique post signature.

---

## Setup & Installation

### Chrome, Edge, Brave, Arc, Opera, or Vivaldi
1. Clone or download this repository and unzip it to a folder (for example, `Downloads/doomshield`).
   ```bash
   git clone https://github.com/hemant-rgb/doomshield.git
   ```
2. Open your browser's extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the `doomshield` folder.
5. Refresh any already-open tabs of X, Reddit, YouTube, or Instagram.

### Mozilla Firefox (Desktop & Android)
[`manifest.json`](manifest.json) includes `browser_specific_settings.gecko` (Firefox 140+) and `gecko_android` (Firefox for Android 142+) with `data_collection_permissions.required: ["none"]`.
- **Temporary local load (Desktop)**: Open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on...** → choose `manifest.json`.
- **Permanent / Mobile**: Package and sign via Mozilla Add-ons (AMO) for Firefox Desktop and Firefox for Android.

### Apple Safari (macOS & iOS)
Use Xcode's Web Extension converter to wrap the extension for Safari:
```bash
xcrun safari-web-extension-converter /path/to/doomshield
```
Then build and enable the extension in Safari Preferences (macOS) or Settings → Safari → Extensions (iOS).

---

## Project Structure

```text
doomshield/
├── manifest.json   # MV3 config, host matches, & cross-browser Gecko settings
├── packs.js        # Default settings, spoiler packs, & custom watchlist builder
├── classifier.js   # Synchronous 3-way classifier + optional LanguageModel check
├── content.js      # Cross-platform DOM scanner, video guard, & frosted overlay
├── overlay.css     # Frosted-glass blur overlay & Official Update badge styles
├── popup.html      # Dark-mode extension popup markup
├── popup.css       # Popup theme, accessible switches, & layout styles
├── popup.js        # Popup state sync via storage.local & X share intent
├── .gitignore
└── README.md
```

---

## License

MIT
