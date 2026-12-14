// ==UserScript==
// @name         DoomShield — AI Spoiler & Leak Blocker
// @namespace    https://github.com/FrodoCompacto/doomshield
// @version      1.1.0
// @description  Blocks Avengers: Doomsday & movie/series spoilers across X, Reddit, YouTube, and Instagram while letting official news through.
// @author       hemant-rgb (original extension), FrodoCompacto (Violentmonkey port)
// @license      MIT
// @homepageURL  https://github.com/FrodoCompacto/doomshield
// @supportURL   https://github.com/FrodoCompacto/doomshield/issues
// @downloadURL  https://raw.githubusercontent.com/FrodoCompacto/doomshield/main/doomshield.user.js
// @updateURL    https://raw.githubusercontent.com/FrodoCompacto/doomshield/main/doomshield.user.js
// @match        https://x.com/*
// @match        https://twitter.com/*
// @match        https://www.reddit.com/*
// @match        https://old.reddit.com/*
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @match        https://www.instagram.com/*
// @run-at       document-idle
// @inject-into  content
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// ==/UserScript==

(() => {
  "use strict";

  if (globalThis.__DOOMSHIELD_USERSCRIPT_LOADED__) return;
  globalThis.__DOOMSHIELD_USERSCRIPT_LOADED__ = true;

  const SETTINGS_HOST_ID = "doomshield-settings-host";

  // =========================================================================
  // 1. Spoiler Packs & Default Configuration (from packs.js)
  // =========================================================================

  const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    allowOfficialUpdates: true,
    strictMode: true,
    activePacks: ["doomsday"],
    customKeywords: [],
    blockedCount: 0
  });

  const REACTION_SPOILER_WORDS = Object.freeze([
    "crying",
    "shocked",
    "no way",
    "theater",
    "cinema",
    "audience",
    "cheering",
    "jaw dropped",
    "insane",
    "screaming",
    "sobbing",
    "speechless",
    "can't believe",
    "cant believe",
    "mind blown",
    "omg",
    "wtf",
    "holy",
    "crazy",
    "wild",
    "tears",
    "goosebumps",
    "lost my mind",
    "went crazy",
    "clapping",
    "applause",
    "not ready",
    "wrecked me",
    "broke me"
  ]);

  const OFFICIAL_EXCLUSION_TAGS = Object.freeze([
    "breakdown",
    "reaction",
    "reactions",
    "explained",
    "easter egg",
    "easter eggs",
    "things you missed",
    "hidden detail",
    "hidden details",
    "theory",
    "theories",
    "rumor",
    "rumour",
    "rumors",
    "rumours",
    "scoop",
    "review",
    "leaked",
    "leak",
    "leaks",
    "spoiler",
    "spoilers",
    "deleted scene",
    "set photo",
    "set video",
    "camrip",
    "cam rip",
    "cam-rip"
  ]);

  const DEFAULT_PACKS = Object.freeze({
    doomsday: {
      id: "doomsday",
      title: "Avengers: Doomsday",
      subtitle: "Plot leaks, incursions, cameos & post-credit scenes",
      badge: "LATVERIAN PROTOCOL // SPOILER SHIELDED",
      quote: "Doom cares not for your timeline. Spoiler neutralized.",
      defaultEnabled: true,
      requireSubjectForPlotPairs: false,
      hardSpoilerTags: [
        "leaked",
        "leak",
        "leaks",
        "plot leak",
        "full plot",
        "plot summary",
        "plot synopsis",
        "camrip",
        "cam rip",
        "cam-rip",
        "bootleg",
        "hdrip",
        "hd rip",
        "full movie",
        "theater leak",
        "leaked clip",
        "leaked scene",
        "leaked footage",
        "leaked video",
        "leaked photo",
        "leaked image",
        "set leak",
        "set photo",
        "set photos",
        "set video",
        "trailer leak",
        "teaser leak",
        "script leak",
        "post credit",
        "post-credit",
        "post credits",
        "post-credits",
        "end credit",
        "end-credit",
        "end credits",
        "end-credits",
        "mid credit",
        "mid-credit",
        "mid credits",
        "mid-credits",
        "credit scene",
        "credits scene",
        "dies in",
        "death of",
        "death scene",
        "gets killed",
        "killed by",
        "sacrifices himself",
        "sacrifices herself",
        "ripped out",
        "ending explained",
        "ending leak",
        "secret ending",
        "final scene",
        "opening scene",
        "first 10 minutes",
        "spoiler warning",
        "spoiler alert",
        "spoilers ahead",
        "spoiler review",
        "spoiler discussion",
        "doomsday spoilers",
        "secret wars setup",
        "battleworld",
        "stolen lives"
      ],
      plotAndIncursionTags: [
        "incursion",
        "incursions",
        "earth-828",
        "earth 828",
        "earth-616",
        "earth 616",
        "earth-10005",
        "earth 10005",
        "multiverse",
        "multiverse collapse",
        "timeline",
        "timelines",
        "pruned",
        "tva",
        "time variance authority",
        "lokis throne",
        "loki's throne",
        "world tree",
        "ygdrasil",
        "yggdrasil",
        "latveria",
        "god emperor doom",
        "mask off",
        "unmasked",
        "face reveal",
        "disfigured",
        "not a tony variant",
        "tony stark variant",
        "variant",
        "variants",
        "anchor being",
        "avengers vs x-men",
        "avx",
        "cannons",
        "steve's son",
        "peggy and steve",
        "nomad",
        "disguised as",
        "betrays",
        "cameo",
        "cameos",
        "surprise appearance",
        "resurrect",
        "secret wars",
        "dies",
        "died",
        "death",
        "dead",
        "killed",
        "kills",
        "sacrifices",
        "sacrifice",
        "survives",
        "defeats",
        "destroys",
        "destroyed",
        "fights",
        "battle",
        "climax",
        "ending",
        "finale",
        "twist",
        "reveal",
        "revealed",
        "reveals",
        "returns",
        "returning",
        "return",
        "reunited",
        "first look",
        "scene",
        "clip",
        "footage",
        "deleted scene",
        "breakdown",
        "explained",
        "easter egg",
        "easter eggs",
        "hidden detail",
        "hidden details",
        "things you missed",
        "rumor",
        "rumour",
        "rumors",
        "rumours",
        "scoop"
      ],
      characterAndFactionTags: [
        "doctor doom",
        "dr doom",
        "dr. doom",
        "victor von doom",
        "rdj doom",
        "doom",
        "avengers doomsday",
        "avengers: doomsday",
        "avengers 5",
        "doomsday",
        "avengers",
        "mcu",
        "marvel",
        "rdj",
        "robert downey",
        "robert downey jr",
        "chris evans",
        "ryan reynolds",
        "hugh jackman",
        "andrew garfield",
        "russo brothers",
        "steve rogers",
        "captain america",
        "sam wilson",
        "peggy carter",
        "thor",
        "loki",
        "mobius",
        "bucky barnes",
        "winter soldier",
        "yelena belova",
        "sentry",
        "bob reynolds",
        "us agent",
        "u.s. agent",
        "red guardian",
        "ghost",
        "taskmaster",
        "reed richards",
        "mister fantastic",
        "mr fantastic",
        "mr. fantastic",
        "sue storm",
        "invisible woman",
        "johnny storm",
        "human torch",
        "ben grimm",
        "the thing",
        "fantastic four",
        "fantastic 4",
        "herbie",
        "professor x",
        "charles xavier",
        "magneto",
        "cyclops",
        "beast",
        "hank mccoy",
        "nightcrawler",
        "mystique",
        "gambit",
        "wolverine",
        "deadpool",
        "tobey maguire",
        "spider-man",
        "spiderman",
        "iron man",
        "ironman",
        "tony stark",
        "x-men",
        "xmen",
        "thunderbolts",
        "new avengers",
        "young avengers",
        "wakanda",
        "shang-chi",
        "ant-man",
        "scott lang",
        "cassie lang",
        "kate bishop",
        "namor",
        "namora",
        "attuma",
        "shuri",
        "black panther",
        "mbaku",
        "m'baku",
        "doctor strange",
        "clea",
        "wanda",
        "scarlet witch",
        "franklin richards",
        "galactus",
        "silver surfer",
        "kang"
      ],
      strictSoloTags: [
        "avengers doomsday",
        "avengers: doomsday",
        "avengers 5",
        "doomsday",
        "avengers",
        "mcu",
        "doctor doom",
        "dr doom",
        "dr. doom",
        "victor von doom",
        "rdj doom",
        "robert downey jr",
        "steve rogers",
        "captain america",
        "peggy carter",
        "thor",
        "loki",
        "mobius",
        "bucky barnes",
        "winter soldier",
        "yelena belova",
        "bob reynolds",
        "us agent",
        "u.s. agent",
        "red guardian",
        "taskmaster",
        "reed richards",
        "mister fantastic",
        "mr fantastic",
        "mr. fantastic",
        "sue storm",
        "invisible woman",
        "johnny storm",
        "human torch",
        "ben grimm",
        "fantastic four",
        "fantastic 4",
        "professor x",
        "charles xavier",
        "magneto",
        "cyclops",
        "hank mccoy",
        "nightcrawler",
        "mystique",
        "wolverine",
        "deadpool",
        "tobey maguire",
        "andrew garfield",
        "spider-man",
        "spiderman",
        "iron man",
        "tony stark",
        "x-men",
        "xmen",
        "thunderbolts",
        "shang-chi",
        "ant-man",
        "scott lang",
        "cassie lang",
        "kate bishop",
        "black panther",
        "m'baku",
        "mbaku",
        "doctor strange",
        "scarlet witch",
        "franklin richards",
        "russo brothers"
      ],
      officialPromoTags: [
        "official trailer",
        "final trailer",
        "new teaser",
        "tv spot",
        "imax poster",
        "character poster",
        "tickets on sale",
        "book your tickets",
        "in theaters",
        "in cinemas",
        "december 17",
        "december 18",
        "world premiere",
        "red carpet",
        "countdown to doomsday",
        "soundtrack",
        "tickets available"
      ],
      officialAccounts: [
        "marvel",
        "marvelstudios",
        "marvelindia",
        "avengers",
        "russo_brothers",
        "robertdowneyjr",
        "disneyplus",
        "imax"
      ]
    },

    stranger_things: {
      id: "stranger_things",
      title: "Stranger Things (Finale)",
      subtitle: "Hawkins, Upside Down twists & episode leaks",
      badge: "HAWKINS PROTOCOL // SPOILER SHIELDED",
      quote: "Friends don't lie — and they don't spoil the Upside Down.",
      defaultEnabled: false,
      requireSubjectForPlotPairs: false,
      hardSpoilerTags: [
        "stranger things leak",
        "stranger things spoilers",
        "season 5 leak",
        "finale leak",
        "final episode leak",
        "dies in stranger things",
        "ending explained",
        "spoiler warning",
        "spoiler alert",
        "spoilers ahead",
        "post credit",
        "post-credit",
        "post-credits"
      ],
      plotAndIncursionTags: [
        "upside down",
        "vecna",
        "mind flayer",
        "hawkins lab",
        "dimension x",
        "final battle",
        "time jump",
        "epilogue",
        "killed off",
        "sacrifices",
        "opens the gate",
        "henry creel",
        "dies",
        "died",
        "death",
        "dead",
        "ending",
        "finale",
        "twist",
        "leak",
        "leaked",
        "clip",
        "scene",
        "breakdown"
      ],
      characterAndFactionTags: [
        "stranger things",
        "eleven",
        "jane hopper",
        "mike wheeler",
        "will byers",
        "dustin henderson",
        "lucas sinclair",
        "max mayfield",
        "jim hopper",
        "joyce byers",
        "steve harrington",
        "nancy wheeler",
        "jonathan byers",
        "robin buckley",
        "eddie munson",
        "demogorgon",
        "hawkins"
      ],
      strictSoloTags: [
        "stranger things",
        "mike wheeler",
        "will byers",
        "dustin henderson",
        "lucas sinclair",
        "max mayfield",
        "jim hopper",
        "joyce byers",
        "steve harrington",
        "nancy wheeler",
        "jonathan byers",
        "robin buckley",
        "eddie munson",
        "demogorgon",
        "vecna",
        "mind flayer",
        "upside down",
        "hawkins"
      ],
      officialPromoTags: [
        "official trailer",
        "final trailer",
        "teaser trailer",
        "netflix tudum",
        "now streaming",
        "premiere date",
        "character poster",
        "official clip"
      ],
      officialAccounts: [
        "stranger_things",
        "strangerthings",
        "netflix",
        "netflixindia",
        "netflixuk",
        "netflixgeeked"
      ]
    },

    live_cricket: {
      id: "live_cricket",
      title: "Live Cricket & Match Scores",
      subtitle: "Final scores, wickets, chases & player of the match",
      badge: "MATCH SHIELD // SCORE SPOILER HIDDEN",
      quote: "Scoreboard shielded. Watch the replay in peace.",
      defaultEnabled: false,
      requireSubjectForPlotPairs: true,
      hardSpoilerTags: [
        "match result",
        "final score",
        "won by",
        "wins by",
        "chased down",
        "all out for",
        "last ball thriller",
        "super over",
        "player of the match",
        "man of the match",
        "hat-trick",
        "hat trick",
        "series win",
        "knocked out",
        "scorecard"
      ],
      plotAndIncursionTags: [
        "wickets",
        "wicket",
        "century",
        "hundred",
        "fifty",
        "out for",
        "bowled",
        "lbw",
        "caught behind",
        "stumped",
        "innings",
        "target",
        "defeated",
        "highlights",
        "beat",
        "lost to",
        "won"
      ],
      characterAndFactionTags: [
        "cricket",
        "ipl",
        "t20",
        "odi",
        "test match",
        "world cup",
        "champions trophy",
        "csk",
        "rcb",
        "kkr",
        "mi",
        "bcci",
        "icc",
        "india",
        "australia",
        "england",
        "pakistan",
        "south africa",
        "new zealand",
        "kohli",
        "virat",
        "rohit",
        "bumrah",
        "gill",
        "pant",
        "dhoni",
        "cummins",
        "babar"
      ],
      strictSoloTags: [
        "cricket",
        "ipl",
        "t20",
        "odi",
        "test match",
        "csk",
        "rcb",
        "kkr",
        "bcci",
        "icc",
        "virat kohli",
        "rohit sharma",
        "jasprit bumrah",
        "ms dhoni"
      ],
      officialPromoTags: [
        "match preview",
        "playing xi",
        "toss update",
        "pitch report",
        "schedule",
        "tickets on sale",
        "squad announced",
        "official promo"
      ],
      officialAccounts: [
        "icc",
        "bcci",
        "indiancricketteam",
        "iplt20",
        "espncricinfo",
        "starsportsindia"
      ]
    }
  });

  function buildCustomPack(customKeywords) {
    if (!Array.isArray(customKeywords)) return null;

    const cleaned = [];
    const seen = new Set();
    for (const raw of customKeywords) {
      const keyword = String(raw || "").trim();
      if (!keyword) continue;
      const lower = keyword.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      cleaned.push(lower);
    }

    if (cleaned.length === 0) return null;

    const compoundHardTags = [];
    for (const kw of cleaned) {
      compoundHardTags.push(
        `${kw} leak`,
        `${kw} leaks`,
        `${kw} leaked`,
        `${kw} spoiler`,
        `${kw} spoilers`,
        `${kw} ending`,
        `${kw} plot`
      );
    }

    return {
      id: "custom",
      isCustom: true,
      title: "Your Custom Watchlist",
      subtitle: "User-added movies, series & keywords",
      badge: "CUSTOM SHIELD // SPOILER PROTECTED",
      quote: "Shielded by your custom spoiler watchlist.",
      requireSubjectForPlotPairs: true,
      hardSpoilerTags: compoundHardTags,
      plotAndIncursionTags: [
        "leaked",
        "leak",
        "leaks",
        "plot leak",
        "full plot",
        "camrip",
        "cam rip",
        "post credit",
        "post-credit",
        "post-credits",
        "end credit",
        "end credits",
        "mid credit",
        "mid credits",
        "dies",
        "died",
        "dies in",
        "death of",
        "death",
        "dead",
        "killed",
        "gets killed",
        "killed by",
        "sacrifices",
        "ending explained",
        "final scene",
        "ending",
        "spoiler",
        "spoilers",
        "twist",
        "reveal",
        "revealed",
        "cameo",
        "betrays",
        "finale",
        "resurrect",
        "clip",
        "scene",
        "footage",
        "breakdown",
        "explained"
      ],
      characterAndFactionTags: cleaned,
      strictSoloTags: cleaned,
      officialPromoTags: [
        "official trailer",
        "final trailer",
        "new teaser",
        "tv spot",
        "official poster",
        "character poster",
        "tickets on sale",
        "book your tickets",
        "in theaters",
        "in cinemas",
        "world premiere",
        "now streaming",
        "soundtrack"
      ],
      officialAccounts: []
    };
  }

  // =========================================================================
  // 2. Smart 3-Way Spoiler Classifier Engine (from classifier.js)
  // =========================================================================

  const classifier = (() => {
    const REGEX_CACHE = new Map();
    const AI_CACHE = new Map();
    const MAX_AI_CACHE = 250;

    const SPOILER_FREE_RE = /\b(?:no\s+spoilers?|spoiler[-\s]?free|without\s+spoilers?)\b/i;
    const GENERIC_SPOILER_WORD_RE = /\bspoilers?\b/i;

    const ACRONYMS = new Map([
      ["tva", "TVA"],
      ["avx", "AvX"],
      ["rdj", "RDJ"],
      ["us", "US"],
      ["u.s.", "U.S."],
      ["mcu", "MCU"],
      ["imax", "IMAX"],
      ["ipl", "IPL"],
      ["t20", "T20"],
      ["odi", "ODI"],
      ["icc", "ICC"],
      ["bcci", "BCCI"],
      ["csk", "CSK"],
      ["rcb", "RCB"],
      ["kkr", "KKR"],
      ["mi", "MI"]
    ]);

    let sharedAiSessionPromise = null;
    let aiQueueActive = false;
    const aiPendingQueue = [];

    async function drainAiQueue() {
      if (aiQueueActive) return;
      aiQueueActive = true;

      try {
        while (aiPendingQueue.length > 0) {
          const { cacheKey, snippet, packId, packTitle, resolve } = aiPendingQueue.shift();

          if (AI_CACHE.has(cacheKey)) {
            resolve(AI_CACHE.get(cacheKey));
            continue;
          }

          const session = await getAiSession();
          if (!session) {
            resolve(null);
            continue;
          }

          try {
            const prompt = `Topic: ${packTitle}\nPost: "${snippet}"\nReply ONLY with SPOILER or SAFE:`;
            const rawReply = await Promise.race([
              session.prompt(prompt),
              new Promise((_, reject) => setTimeout(() => reject(new Error("AI timeout")), 4500))
            ]);

            const token = String(rawReply || "").trim().toUpperCase();
            const isSpoiler =
              token.startsWith("SPOILER") && !token.includes("SAFE") && !token.includes("OFFICIAL");
            const result = isSpoiler
              ? { action: "BLOCK", reason: "AI Spoiler Check", packId }
              : { action: "SAFE", reason: "", packId };

            if (AI_CACHE.size >= MAX_AI_CACHE) {
              const oldestKey = AI_CACHE.keys().next().value;
              AI_CACHE.delete(oldestKey);
            }
            AI_CACHE.set(cacheKey, result);
            resolve(result);
          } catch {
            sharedAiSessionPromise = null;
            resolve(null);
          }
        }
      } finally {
        aiQueueActive = false;
      }
    }

    function escapeRegex(str) {
      return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    function compileTagPattern(tag) {
      const lower = String(tag || "").trim().toLowerCase();
      if (!lower) return null;

      if (REGEX_CACHE.has(lower)) {
        return REGEX_CACHE.get(lower);
      }

      const patternBody = escapeRegex(lower)
        .replace(/['’]/g, "['’]")
        .replace(/(?:\\-| )+/g, "[-\\s]+");

      const startsWord = /^[a-z0-9_]/i.test(lower);
      const endsWord = /[a-z0-9_]$/i.test(lower);
      const prefix = startsWord ? "\\b" : "";
      const suffix = endsWord ? "\\b" : "(?=$|[^a-z0-9_])";

      let fullPattern = `${prefix}${patternBody}${suffix}`;

      if (/[\s-]/.test(lower)) {
        const squashed = lower.replace(/[^a-z0-9]/g, "");
        if (squashed.length >= 5) {
          fullPattern = `(?:${fullPattern}|#${escapeRegex(squashed)}\\b)`;
        }
      }

      const regex = new RegExp(fullPattern, "i");
      REGEX_CACHE.set(lower, regex);
      return regex;
    }

    function normalizeText(text) {
      return String(text || "")
        .replace(/[’‘]/g, "'")
        .replace(/[“”]/g, '"')
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
    }

    function normalizeHandle(authorHandle) {
      let raw = String(authorHandle || "").trim().toLowerCase();
      if (!raw) return "";

      raw = raw.replace(
        /^https?:\/\/(?:www\.|old\.|m\.)?(?:x\.com|twitter\.com|reddit\.com|youtube\.com|instagram\.com)\//i,
        ""
      );
      raw = raw.replace(/^\/?(?:u|user)\//i, "");
      raw = raw.replace(/^[@/]+/, "");
      raw = raw.split(/[/?#\s]/)[0] || "";
      return raw;
    }

    function findMatches(normalizedText, tagList) {
      if (!normalizedText || !Array.isArray(tagList) || tagList.length === 0) {
        return [];
      }

      const matches = [];
      const seen = new Set();
      for (const tag of tagList) {
        const regex = compileTagPattern(tag);
        if (!regex) continue;
        if (regex.test(normalizedText)) {
          const key = tag.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            matches.push(tag);
          }
        }
      }
      return matches;
    }

    function formatTagLabel(tag) {
      const words = String(tag || "").trim().split(/\s+/);
      return words
        .map((word) => {
          const lower = word.toLowerCase();
          if (ACRONYMS.has(lower)) return ACRONYMS.get(lower);
          if (word.includes("-")) {
            return word
              .split("-")
              .map((part) =>
                ACRONYMS.has(part.toLowerCase())
                  ? ACRONYMS.get(part.toLowerCase())
                  : part.charAt(0).toUpperCase() + part.slice(1)
              )
              .join("-");
          }
          return word.charAt(0).toUpperCase() + word.slice(1);
        })
        .join(" ");
    }

    function formatMatchedReason(tags) {
      if (!Array.isArray(tags) || tags.length === 0) return "Spoiler detected";
      return tags.slice(0, 2).map(formatTagLabel).join(" • ");
    }

    function resolveActivePacks(settings) {
      const activeIds = Array.isArray(settings.activePacks) ? settings.activePacks : DEFAULT_SETTINGS.activePacks;
      const packs = [];

      for (const id of activeIds) {
        if (DEFAULT_PACKS[id]) {
          packs.push(DEFAULT_PACKS[id]);
        }
      }

      const customPack = buildCustomPack(settings.customKeywords);
      if (customPack) {
        packs.push(customPack);
      }

      return packs;
    }

    function classifyPost({
      text,
      authorHandle = "",
      isVerified = false,
      hasMedia = false,
      settings = DEFAULT_SETTINGS
    } = {}) {
      const mergedSettings = {
        ...DEFAULT_SETTINGS,
        ...(settings || {})
      };

      if (!mergedSettings.enabled) {
        return { action: "SAFE", reason: "", packId: "", needsAiCheck: false };
      }

      const normalizedText = normalizeText(text);
      if (!normalizedText) {
        return { action: "SAFE", reason: "", packId: "", needsAiCheck: false };
      }

      const cleanHandle = normalizeHandle(authorHandle);
      const activePacks = resolveActivePacks(mergedSettings);
      if (activePacks.length === 0) {
        return { action: "SAFE", reason: "", packId: "", needsAiCheck: false };
      }

      const hasSpoilerFreeDisclaimer = SPOILER_FREE_RE.test(normalizedText);
      const hasGenericSpoilerWord = !hasSpoilerFreeDisclaimer && GENERIC_SPOILER_WORD_RE.test(normalizedText);

      const packEvaluations = activePacks.map((pack) => {
        const charMatches = findMatches(normalizedText, pack.characterAndFactionTags);
        const strictSoloMatches = findMatches(normalizedText, pack.strictSoloTags || []);
        return {
          pack,
          hardMatches: findMatches(normalizedText, pack.hardSpoilerTags),
          plotMatches: findMatches(normalizedText, pack.plotAndIncursionTags),
          charMatches,
          strictSoloMatches,
          promoMatches: findMatches(normalizedText, pack.officialPromoTags),
          isOfficialAccount: Boolean(cleanHandle && pack.officialAccounts.includes(cleanHandle))
        };
      });

      // Step A: Hard Spoiler Override
      for (const evalItem of packEvaluations) {
        if (evalItem.hardMatches.length > 0) {
          return {
            action: "BLOCK",
            reason: "Spoiler / Leak detected",
            packId: evalItem.pack.id,
            matchedTags: evalItem.hardMatches,
            needsAiCheck: false
          };
        }

        if (hasGenericSpoilerWord && evalItem.charMatches.length > 0) {
          return {
            action: "BLOCK",
            reason: "Spoiler / Leak detected",
            packId: evalItem.pack.id,
            matchedTags: ["spoiler", ...evalItem.charMatches],
            needsAiCheck: false
          };
        }
      }

      const anyPlotMatchesAcrossPacks = packEvaluations.some((item) => item.plotMatches.length > 0);
      const officialExclusions = findMatches(normalizedText, OFFICIAL_EXCLUSION_TAGS);

      // Step B: Official Update Check
      if (mergedSettings.allowOfficialUpdates) {
        for (const evalItem of packEvaluations) {
          if (evalItem.isOfficialAccount) {
            return {
              action: "ALLOW_OFFICIAL",
              reason: isVerified ? "Verified Official Update" : "Official Update",
              packId: evalItem.pack.id,
              matchedTags: [cleanHandle],
              needsAiCheck: false
            };
          }

          if (
            evalItem.promoMatches.length >= 2 &&
            !anyPlotMatchesAcrossPacks &&
            officialExclusions.length === 0
          ) {
            return {
              action: "ALLOW_OFFICIAL",
              reason: "Official Update",
              packId: evalItem.pack.id,
              matchedTags: evalItem.promoMatches,
              needsAiCheck: false
            };
          }
        }
      }

      const reactionMatches = findMatches(normalizedText, REACTION_SPOILER_WORDS);

      // Step C: Spoiler, Media & Strict Detection
      for (const evalItem of packEvaluations) {
        const { pack, plotMatches, charMatches, strictSoloMatches } = evalItem;

        if (plotMatches.length >= 1 && charMatches.length >= 1) {
          const displayTags = plotMatches.length >= 2 ? plotMatches.slice(0, 2) : [plotMatches[0], charMatches[0]];
          return {
            action: "BLOCK",
            reason: formatMatchedReason(displayTags),
            packId: pack.id,
            matchedTags: [...plotMatches, ...charMatches],
            needsAiCheck: false
          };
        }

        if (!pack.requireSubjectForPlotPairs && plotMatches.length >= 2) {
          return {
            action: "BLOCK",
            reason: formatMatchedReason(plotMatches),
            packId: pack.id,
            matchedTags: plotMatches,
            needsAiCheck: false
          };
        }

        if (hasMedia && (strictSoloMatches.length >= 1 || charMatches.length >= 2)) {
          const anchor = strictSoloMatches[0] || charMatches[0];
          return {
            action: "BLOCK",
            reason: `${formatTagLabel(anchor)} • Media Shield`,
            packId: pack.id,
            matchedTags: strictSoloMatches.length >= 1 ? strictSoloMatches : charMatches,
            needsAiCheck: false
          };
        }

        if (mergedSettings.strictMode) {
          if (strictSoloMatches.length >= 1) {
            return {
              action: "BLOCK",
              reason: formatMatchedReason(strictSoloMatches),
              packId: pack.id,
              matchedTags: strictSoloMatches,
              needsAiCheck: false
            };
          }

          if (charMatches.length >= 2) {
            return {
              action: "BLOCK",
              reason: formatMatchedReason(charMatches),
              packId: pack.id,
              matchedTags: charMatches,
              needsAiCheck: false
            };
          }

          if (charMatches.length >= 1 && reactionMatches.length >= 1) {
            return {
              action: "BLOCK",
              reason: formatMatchedReason([charMatches[0], reactionMatches[0]]),
              packId: pack.id,
              matchedTags: [...charMatches, ...reactionMatches],
              needsAiCheck: false
            };
          }
        } else if (charMatches.length >= 2 && reactionMatches.length >= 1) {
          return {
            action: "BLOCK",
            reason: formatMatchedReason([charMatches[0], reactionMatches[0]]),
            packId: pack.id,
            matchedTags: [...charMatches, ...reactionMatches],
            needsAiCheck: false
          };
        }
      }

      // Step D: Borderline AI Check (optional on-device LanguageModel API if available)
      if (reactionMatches.length >= 1) {
        for (const evalItem of packEvaluations) {
          if (evalItem.charMatches.length >= 1) {
            return {
              action: "SAFE",
              reason: "",
              packId: evalItem.pack.id,
              matchedTags: [...evalItem.charMatches, ...reactionMatches],
              needsAiCheck: true
            };
          }
        }
      }

      return {
        action: "SAFE",
        reason: "",
        packId: "",
        matchedTags: [],
        needsAiCheck: false
      };
    }

    async function getAiSession() {
      if (typeof LanguageModel === "undefined") return null;

      if (!sharedAiSessionPromise) {
        sharedAiSessionPromise = (async () => {
          try {
            let availability = "unavailable";
            try {
              availability = await LanguageModel.availability({
                expectedInputs: [{ type: "text", languages: ["en"] }],
                expectedOutputs: [{ type: "text", languages: ["en"] }]
              });
            } catch {
              availability = await LanguageModel.availability();
            }

            if (availability !== "available" && availability !== "readily") {
              sharedAiSessionPromise = null;
              return null;
            }

            return await LanguageModel.create({
              expectedInputs: [{ type: "text", languages: ["en"] }],
              expectedOutputs: [{ type: "text", languages: ["en"] }],
              initialPrompts: [
                {
                  role: "system",
                  content:
                    'You are a strict spoiler detector for movies, TV shows, and live sports. Reply ONLY with "SPOILER" if the post reveals or strongly implies plot twists, deaths, cameos, post-credit scenes, or match outcomes. Reply ONLY with "SAFE" for trailers, official hype, release dates, or vague non-spoiler excitement.'
                }
              ]
            });
          } catch {
            sharedAiSessionPromise = null;
            return null;
          }
        })();
      }

      return sharedAiSessionPromise;
    }

    async function evaluateBorderlineWithAI({ text, packId = "doomsday", packTitle = "Avengers: Doomsday" } = {}) {
      if (typeof LanguageModel === "undefined") {
        return null;
      }

      const snippet = normalizeText(text).slice(0, 420);
      if (!snippet) {
        return null;
      }

      const cacheKey = `${packId}::${snippet}`;
      if (AI_CACHE.has(cacheKey)) {
        return AI_CACHE.get(cacheKey);
      }

      return new Promise((resolve) => {
        aiPendingQueue.push({ cacheKey, snippet, packId, packTitle, resolve });
        void drainAiQueue();
      });
    }

    return {
      classifyPost,
      evaluateBorderlineWithAI,
      normalizeHandle,
      normalizeText,
      formatTagLabel
    };
  })();

  // =========================================================================
  // 3. Embedded Stylesheets (overlay.css + Shadow DOM + popup.css modal)
  // =========================================================================

  const OVERLAY_CSS = `
.doomshield-positioned {
  position: relative !important;
}

.doomshield-blocked {
  min-height: 140px !important;
  overflow: hidden !important;
}

[data-doomshield-platform="youtube"].doomshield-blocked,
[data-doomshield-platform="instagram"].doomshield-blocked {
  min-height: 180px !important;
}

.doomshield-blocked > :not(.doomshield-overlay):not(.doomshield-official-badge) {
  filter: blur(26px) saturate(0.15) brightness(0.4) !important;
  opacity: 0.1 !important;
  pointer-events: none !important;
  user-select: none !important;
}

.doomshield-overlay {
  position: absolute !important;
  inset: 0 !important;
  z-index: 2147483640 !important;
  box-sizing: border-box !important;
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 8px !important;
  padding: 14px 16px !important;
  margin: 0 !important;
  border-radius: 12px !important;
  border: 1px solid rgba(52, 211, 153, 0.36) !important;
  background: rgba(10, 14, 20, 0.88) !important;
  backdrop-filter: blur(18px) saturate(0.65) !important;
  -webkit-backdrop-filter: blur(18px) saturate(0.65) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
  color: #f1f5f9 !important;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  font-size: 13px !important;
  line-height: 1.4 !important;
  text-align: center !important;
  container-type: inline-size;
  pointer-events: auto !important;
}

.doomshield-overlay * {
  box-sizing: border-box !important;
  font-family: inherit !important;
}

.doomshield-overlay-header {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 6px !important;
  max-width: 100% !important;
}

.doomshield-shield-icon {
  width: 15px !important;
  height: 15px !important;
  flex-shrink: 0 !important;
  color: #34d399 !important;
}

.doomshield-badge {
  display: inline-block !important;
  font-size: 10px !important;
  font-weight: 700 !important;
  letter-spacing: 0.08em !important;
  text-transform: uppercase !important;
  color: #6ee7b7 !important;
  background: rgba(16, 185, 129, 0.14) !important;
  border: 1px solid rgba(52, 211, 153, 0.35) !important;
  border-radius: 999px !important;
  padding: 2px 9px !important;
  max-width: 100% !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}

.doomshield-quote {
  margin: 0 !important;
  padding: 0 !important;
  max-width: 340px !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  color: #e2e8f0 !important;
  line-height: 1.38 !important;
}

.doomshield-actions {
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 8px !important;
  margin-top: 2px !important;
}

.doomshield-reason {
  display: inline-flex !important;
  align-items: center !important;
  padding: 4px 10px !important;
  border-radius: 999px !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  color: #fde68a !important;
  background: rgba(245, 158, 11, 0.15) !important;
  border: 1px solid rgba(251, 191, 36, 0.36) !important;
  max-width: 260px !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}

.doomshield-reveal-btn,
.doomshield-settings-btn {
  appearance: none !important;
  -webkit-appearance: none !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  min-height: 28px !important;
  padding: 5px 12px !important;
  margin: 0 !important;
  border-radius: 8px !important;
  border: 1px solid rgba(148, 163, 184, 0.42) !important;
  background: rgba(30, 41, 59, 0.92) !important;
  color: #f8fafc !important;
  font-size: 12px !important;
  font-weight: 600 !important;
  line-height: 1.2 !important;
  cursor: pointer !important;
  transition: background-color 0.15s ease, border-color 0.15s ease !important;
}

.doomshield-settings-btn {
  padding: 5px 8px !important;
  color: #cbd5e1 !important;
}

.doomshield-reveal-btn:hover,
.doomshield-settings-btn:hover {
  background: rgba(51, 65, 85, 0.98) !important;
  border-color: rgba(203, 213, 225, 0.72) !important;
  color: #ffffff !important;
}

.doomshield-reveal-btn:focus-visible,
.doomshield-settings-btn:focus-visible {
  outline: 2px solid #34d399 !important;
  outline-offset: 2px !important;
}

.doomshield-official-badge {
  position: absolute !important;
  top: 8px !important;
  right: 44px !important;
  z-index: 2147483635 !important;
  box-sizing: border-box !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
  padding: 3px 9px !important;
  border-radius: 999px !important;
  border: 1px solid rgba(52, 211, 153, 0.48) !important;
  background: rgba(6, 78, 59, 0.9) !important;
  backdrop-filter: blur(8px) !important;
  -webkit-backdrop-filter: blur(8px) !important;
  color: #ecfdf5 !important;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  line-height: 1.2 !important;
  letter-spacing: 0.01em !important;
  pointer-events: none !important;
  user-select: none !important;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25) !important;
}

[data-doomshield-platform="youtube"] > .doomshield-official-badge {
  top: 8px !important;
  left: 8px !important;
  right: auto !important;
}

@container (max-width: 260px) {
  .doomshield-overlay {
    padding: 10px 10px !important;
    gap: 5px !important;
  }

  .doomshield-quote {
    display: none !important;
  }

  .doomshield-badge {
    font-size: 9px !important;
    padding: 2px 7px !important;
  }

  .doomshield-reason {
    font-size: 10px !important;
    max-width: 180px !important;
  }

  .doomshield-reveal-btn,
  .doomshield-settings-btn {
    font-size: 11px !important;
    padding: 4px 10px !important;
  }

  .doomshield-settings-btn {
    padding: 4px 7px !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .doomshield-reveal-btn,
  .doomshield-settings-btn {
    transition: none !important;
  }
}

@media (forced-colors: active) {
  .doomshield-overlay {
    background: Canvas !important;
    color: CanvasText !important;
    border: 2px solid CanvasText !important;
  }

  .doomshield-badge,
  .doomshield-reason,
  .doomshield-official-badge {
    background: Canvas !important;
    color: CanvasText !important;
    border: 1px solid CanvasText !important;
  }

  .doomshield-reveal-btn,
  .doomshield-settings-btn {
    background: ButtonFace !important;
    color: ButtonText !important;
    border: 1px solid ButtonText !important;
  }
}
`;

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
    .doomshield-reveal-btn,
    .doomshield-settings-btn {
      appearance: none !important; min-height: 28px !important; padding: 5px 12px !important;
      border-radius: 8px !important; border: 1px solid rgba(148, 163, 184, 0.42) !important;
      background: rgba(30, 41, 59, 0.92) !important; color: #f8fafc !important;
      font-size: 12px !important; font-weight: 600 !important; cursor: pointer !important;
    }
    .doomshield-settings-btn { padding: 5px 8px !important; color: #cbd5e1 !important; }
    .doomshield-official-badge {
      position: absolute !important; top: 8px !important; right: 44px !important; z-index: 2147483635 !important;
      display: inline-flex !important; align-items: center !important; padding: 3px 9px !important;
      border-radius: 999px !important; border: 1px solid rgba(52, 211, 153, 0.48) !important;
      background: rgba(6, 78, 59, 0.9) !important; color: #ecfdf5 !important;
      font-family: system-ui, -apple-system, sans-serif !important; font-size: 11px !important; font-weight: 600 !important;
      pointer-events: none !important; user-select: none !important;
    }
  `;

  const SETTINGS_MODAL_CSS = `
:host {
  all: initial;
  color-scheme: dark;
  --bg-canvas: #0b0f14;
  --bg-surface: #121821;
  --bg-elevated: #18212d;
  --border-subtle: rgba(148, 163, 184, 0.2);
  --border-strong: rgba(148, 163, 184, 0.38);
  --text-primary: #f1f5f9;
  --text-secondary: #a2b1c6;
  --accent: #059669;
  --accent-bright: #34d399;
  --accent-bg: rgba(16, 185, 129, 0.14);
  --accent-border: rgba(52, 211, 153, 0.4);
  --warning-text: #fde68a;
  --warning-bg: rgba(245, 158, 11, 0.14);
  --warning-border: rgba(251, 191, 36, 0.35);
  --focus-ring: #34d399;
}

.ds-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  padding: 16px;
  background: rgba(2, 6, 23, 0.62);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 13px;
  line-height: 1.32;
  color: var(--text-primary);
  box-sizing: border-box;
}

.ds-backdrop *,
.ds-backdrop *::before,
.ds-backdrop *::after {
  box-sizing: border-box;
  font-family: inherit;
}

.ds-dialog {
  width: min(372px, calc(100vw - 32px));
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  padding: 12px 13px;
  border-radius: 14px;
  background-color: var(--bg-canvas);
  border: 1px solid var(--border-strong);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(52, 211, 153, 0.12);
  color: var(--text-primary);
  scrollbar-color: #334155 #0b0f14;
}

.visually-hidden:where(:not(:focus-within, :active)) {
  position: absolute !important;
  clip-path: inset(50%) !important;
  overflow: hidden !important;
  width: 1px !important;
  height: 1px !important;
  margin: -1px !important;
  padding: 0 !important;
  border: 0 !important;
  white-space: nowrap !important;
}

.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-subtle);
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.brand-mark {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: var(--accent-bg);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
  flex-shrink: 0;
}

.brand-mark svg {
  width: 20px;
  height: 20px;
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.brand-text h1 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.15;
  color: var(--text-primary);
}

.status-pill {
  margin: 0;
  display: inline-flex;
  align-items: center;
  width: fit-content;
  font-size: 11px;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 999px;
}

.status-active {
  color: #6ee7b7;
  background: var(--accent-bg);
  border: 1px solid var(--accent-border);
}

.status-paused {
  color: var(--warning-text);
  background: var(--warning-bg);
  border: 1px solid var(--warning-border);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-elevated);
  color: var(--text-secondary);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.close-btn:hover {
  background: #233042;
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.close-btn:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.app-main {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
  transition: opacity 0.15s ease;
}

.app-main.is-paused {
  opacity: 0.62;
}

.stats-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--bg-surface);
  border: 1px solid var(--accent-border);
}

.stats-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stats-label {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
}

.stats-value-wrap {
  margin: 0;
  line-height: 1.1;
}

.stats-value {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--accent-bright);
}

.share-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 34px;
  padding: 6px 12px;
  border-radius: 8px;
  background: var(--bg-elevated);
  border: 1px solid var(--border-strong);
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.share-btn:hover {
  background: #233042;
  border-color: rgba(203, 213, 225, 0.6);
}

.share-btn:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.x-icon {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
}

.panel-title {
  margin: 0;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--text-secondary);
}

.packs-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.setting-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.setting-row:not(:last-child) {
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
}

.setting-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.setting-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  cursor: pointer;
}

.setting-desc {
  margin: 0;
  font-size: 11px;
  line-height: 1.32;
  color: var(--text-secondary);
}

.toggle-input {
  appearance: none;
  -webkit-appearance: none;
  position: relative;
  width: 40px;
  height: 24px;
  margin: 1px 0 0;
  flex-shrink: 0;
  border-radius: 999px;
  border: 1.5px solid #64748b;
  background-color: #1e293b;
  cursor: pointer;
  transition: background-color 0.16s ease, border-color 0.16s ease;
}

.toggle-input::before {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 17px;
  height: 17px;
  border-radius: 50%;
  background-color: #e2e8f0;
  transition: transform 0.16s ease, background-color 0.16s ease;
}

.toggle-input:checked {
  background-color: var(--accent);
  border-color: var(--accent-bright);
}

.toggle-input:checked::before {
  transform: translateX(16px);
  background-color: #ffffff;
}

.toggle-master {
  width: 46px;
  height: 26px;
}

.toggle-master::before {
  width: 19px;
  height: 19px;
}

.toggle-master:checked::before {
  transform: translateX(20px);
}

.toggle-input:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.custom-form {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.custom-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.custom-input-row {
  display: flex;
  gap: 8px;
  margin-top: 2px;
}

.custom-input {
  flex: 1;
  min-width: 0;
  min-height: 36px;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--bg-elevated);
  color: var(--text-primary);
  font: inherit;
  font-size: 13px;
}

.custom-input::placeholder {
  color: #7b8da3;
}

.custom-input:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 1px;
  border-color: var(--accent-bright);
}

.add-btn {
  min-height: 36px;
  min-width: 58px;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--accent-border);
  background: var(--accent-bg);
  color: #6ee7b7;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.add-btn:hover {
  background: rgba(16, 185, 129, 0.25);
}

.add-btn:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.tag-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag-list:empty {
  display: none;
}

.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 6px 3px 10px;
  border-radius: 999px;
  background: var(--bg-elevated);
  border: 1px solid var(--border-strong);
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 500;
}

.tag-remove-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text-secondary);
  font-size: 15px;
  line-height: 1;
  cursor: pointer;
}

.tag-remove-btn:hover {
  background: rgba(248, 113, 113, 0.18);
  color: #fca5a5;
}

.tag-remove-btn:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 1px;
}

.app-footer {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--border-subtle);
}

.app-footer p {
  margin: 0;
  font-size: 11px;
  line-height: 1.4;
  color: var(--text-secondary);
  text-align: center;
}

.app-footer strong {
  color: var(--text-primary);
  font-weight: 600;
}

@media (prefers-reduced-motion: reduce) {
  .app-main,
  .share-btn,
  .toggle-input,
  .toggle-input::before,
  .add-btn,
  .close-btn {
    transition: none;
  }
}

@media (forced-colors: active) {
  .ds-dialog,
  .stats-card,
  .panel,
  .tag-chip {
    border: 1px solid CanvasText;
  }

  .toggle-input {
    border: 2px solid ButtonText;
    background: Canvas;
  }

  .toggle-input::before {
    background: ButtonText;
  }

  .toggle-input:checked {
    background: Highlight;
  }
}
`;

  // =========================================================================
  // 4. Violentmonkey Storage, Menu & Style Helpers
  // =========================================================================

  function isElement(node) {
    return Boolean(node && node.nodeType === 1);
  }

  function isElementOrDocument(node) {
    return Boolean(node && (node.nodeType === 1 || node.nodeType === 9));
  }

  function injectGlobalStyle(css) {
    if (typeof GM_addStyle === "function") {
      GM_addStyle(css);
      return;
    }
    const style = document.createElement("style");
    style.setAttribute("data-doomshield-style", "1");
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  function readStoredValue(key, fallback) {
    try {
      if (typeof GM_getValue === "function") {
        const value = GM_getValue(key, fallback);
        return value === undefined ? fallback : value;
      }
    } catch {
      // Fallback to default below.
    }
    return fallback;
  }

  function writeStoredValue(key, value) {
    try {
      if (typeof GM_setValue === "function") {
        GM_setValue(key, value);
      }
    } catch {
      // Ignore storage write failures.
    }
  }

  function loadSettings() {
    const enabled = Boolean(readStoredValue("enabled", DEFAULT_SETTINGS.enabled));
    const allowOfficialUpdates = Boolean(
      readStoredValue("allowOfficialUpdates", DEFAULT_SETTINGS.allowOfficialUpdates)
    );
    const strictMode = Boolean(readStoredValue("strictMode", DEFAULT_SETTINGS.strictMode));
    const rawPacks = readStoredValue("activePacks", DEFAULT_SETTINGS.activePacks);
    const rawKeywords = readStoredValue("customKeywords", DEFAULT_SETTINGS.customKeywords);
    const rawCount = readStoredValue("blockedCount", DEFAULT_SETTINGS.blockedCount);

    return {
      enabled,
      allowOfficialUpdates,
      strictMode,
      activePacks: Array.isArray(rawPacks) ? [...rawPacks] : [...DEFAULT_SETTINGS.activePacks],
      customKeywords: Array.isArray(rawKeywords) ? [...rawKeywords] : [],
      blockedCount: Math.max(0, Number(rawCount) || 0)
    };
  }

  let currentSettings = loadSettings();
  const settingsListeners = new Set();

  function notifySettingsListeners(changedKeys) {
    for (const listener of settingsListeners) {
      try {
        listener(changedKeys);
      } catch {
        // Isolate listener errors.
      }
    }
  }

  function saveSettings(partial) {
    const changedKeys = Object.keys(partial || {});
    if (changedKeys.length === 0) return;

    currentSettings = {
      ...currentSettings,
      ...partial
    };

    for (const key of changedKeys) {
      writeStoredValue(key, currentSettings[key]);
    }

    refreshMenuCommands();
    notifySettingsListeners(changedKeys);
  }

  function setupCrossTabStorageSync() {
    if (typeof GM_addValueChangeListener !== "function") return;

    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      GM_addValueChangeListener(key, (name, _oldValue, newValue, remote) => {
        if (!remote) return;

        if (name === "activePacks") {
          currentSettings.activePacks = Array.isArray(newValue)
            ? [...newValue]
            : [...DEFAULT_SETTINGS.activePacks];
        } else if (name === "customKeywords") {
          currentSettings.customKeywords = Array.isArray(newValue) ? [...newValue] : [];
        } else if (name === "blockedCount") {
          currentSettings.blockedCount = Math.max(0, Number(newValue) || 0);
        } else {
          currentSettings[name] = newValue === undefined ? DEFAULT_SETTINGS[name] : newValue;
        }

        if (name === "enabled") {
          refreshMenuCommands();
        }
        notifySettingsListeners([name]);
      });
    }
  }

  let settingsMenuId = null;
  let toggleMenuId = null;

  function refreshMenuCommands() {
    if (typeof GM_registerMenuCommand !== "function") return;

    if (typeof GM_unregisterMenuCommand === "function") {
      if (settingsMenuId !== null) {
        try {
          GM_unregisterMenuCommand(settingsMenuId);
        } catch {
          // Ignore if already unregistered.
        }
      }
      if (toggleMenuId !== null) {
        try {
          GM_unregisterMenuCommand(toggleMenuId);
        } catch {
          // Ignore if already unregistered.
        }
      }
      settingsMenuId = GM_registerMenuCommand("⚙️ Open DoomShield Settings", () => {
        openSettingsModal();
      });
      toggleMenuId = GM_registerMenuCommand(
        currentSettings.enabled ? "🛡️ Shield: ON (Click to Pause)" : "⏸️ Shield: OFF (Click to Resume)",
        () => {
          saveSettings({ enabled: !currentSettings.enabled });
        }
      );
    } else if (settingsMenuId === null) {
      settingsMenuId = GM_registerMenuCommand("⚙️ Open DoomShield Settings", () => {
        openSettingsModal();
      });
      toggleMenuId = GM_registerMenuCommand("🛡️ Toggle DoomShield Protection", () => {
        saveSettings({ enabled: !currentSettings.enabled });
      });
    }
  }

  // =========================================================================
  // 5. In-Page Settings Modal (Shadow DOM port of popup.html / popup.js)
  // =========================================================================

  let modalHost = null;
  let modalRefs = null;
  let previouslyFocusedEl = null;

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) {
      el.setAttribute(key, value);
    }
    return el;
  }

  function updateShareLink(anchorEl, count) {
    const safeCount = Math.max(0, Number(count) || 0);
    const shareText =
      safeCount > 0
        ? `I've blocked ${safeCount} spoilers with DoomShield while still seeing official Avengers: Doomsday trailers & news!`
        : "Staying safe from Avengers: Doomsday leaks while still getting official trailers with DoomShield!";
    anchorEl.href = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
  }

  function closeSettingsModal() {
    if (!modalHost) return;
    modalHost.remove();
    modalHost = null;
    modalRefs = null;
    window.removeEventListener("keydown", onModalEscapeKey, true);
    if (previouslyFocusedEl && typeof previouslyFocusedEl.focus === "function") {
      try {
        previouslyFocusedEl.focus();
      } catch {
        // Ignore focus restoration errors.
      }
    }
    previouslyFocusedEl = null;
  }

  function onModalEscapeKey(event) {
    if (event.key === "Escape" && modalHost) {
      event.preventDefault();
      event.stopPropagation();
      closeSettingsModal();
    }
  }

  function renderModalState(changedKeys = null) {
    if (!modalRefs) return;

    if (changedKeys && changedKeys.length === 1 && changedKeys[0] === "blockedCount") {
      const count = Math.max(0, Number(currentSettings.blockedCount) || 0);
      modalRefs.blockedCountEl.textContent = String(count);
      updateShareLink(modalRefs.shareXLink, count);
      return;
    }

    const isEnabled = Boolean(currentSettings.enabled);
    modalRefs.masterToggle.checked = isEnabled;
    modalRefs.statusPill.textContent = isEnabled ? "Protection Active" : "Shield Paused";
    modalRefs.statusPill.classList.toggle("status-active", isEnabled);
    modalRefs.statusPill.classList.toggle("status-paused", !isEnabled);
    modalRefs.mainControls.classList.toggle("is-paused", !isEnabled);

    const count = Math.max(0, Number(currentSettings.blockedCount) || 0);
    modalRefs.blockedCountEl.textContent = String(count);
    updateShareLink(modalRefs.shareXLink, count);

    modalRefs.allowOfficialToggle.checked = Boolean(currentSettings.allowOfficialUpdates);
    modalRefs.strictModeToggle.checked = Boolean(currentSettings.strictMode);

    // Preset Packs
    modalRefs.presetPacksList.textContent = "";
    const activeSet = new Set(
      Array.isArray(currentSettings.activePacks) ? currentSettings.activePacks : DEFAULT_SETTINGS.activePacks
    );

    for (const pack of Object.values(DEFAULT_PACKS)) {
      const row = document.createElement("div");
      row.className = "setting-row";

      const copy = document.createElement("div");
      copy.className = "setting-copy";

      const inputId = `ds-pack-${pack.id}`;
      const descId = `ds-pack-${pack.id}-desc`;

      const label = document.createElement("label");
      label.className = "setting-label";
      label.setAttribute("for", inputId);
      label.textContent = pack.title;

      const desc = document.createElement("p");
      desc.className = "setting-desc";
      desc.id = descId;
      desc.textContent = pack.subtitle;

      copy.appendChild(label);
      copy.appendChild(desc);

      const toggle = document.createElement("input");
      toggle.type = "checkbox";
      toggle.setAttribute("role", "switch");
      toggle.id = inputId;
      toggle.className = "toggle-input";
      toggle.setAttribute("aria-describedby", descId);
      toggle.checked = activeSet.has(pack.id);

      toggle.addEventListener("change", () => {
        const nextSet = new Set(Array.isArray(currentSettings.activePacks) ? currentSettings.activePacks : []);
        if (toggle.checked) {
          nextSet.add(pack.id);
          modalRefs.announce(`${pack.title} shield enabled.`);
        } else {
          nextSet.delete(pack.id);
          modalRefs.announce(`${pack.title} shield paused.`);
        }
        saveSettings({ activePacks: Array.from(nextSet) });
      });

      row.appendChild(copy);
      row.appendChild(toggle);
      modalRefs.presetPacksList.appendChild(row);
    }

    // Custom Tags
    modalRefs.customTagList.textContent = "";
    const tags = Array.isArray(currentSettings.customKeywords) ? currentSettings.customKeywords : [];

    for (const tag of tags) {
      const item = document.createElement("li");
      item.className = "tag-chip";

      const label = document.createElement("span");
      label.textContent = tag;

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "tag-remove-btn";
      removeBtn.setAttribute("aria-label", `Remove ${tag}`);
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", () => {
        const nextTags = currentSettings.customKeywords.filter((existing) => existing !== tag);
        saveSettings({ customKeywords: nextTags });
        modalRefs.announce(`Removed ${tag} from custom watchlist.`);
      });

      item.appendChild(label);
      item.appendChild(removeBtn);
      modalRefs.customTagList.appendChild(item);
    }
  }

  function openSettingsModal() {
    if (modalHost) {
      closeSettingsModal();
      return;
    }

    previouslyFocusedEl = document.activeElement;

    const host = document.createElement("div");
    host.id = SETTINGS_HOST_ID;
    const shadow = host.attachShadow({ mode: "open" });

    const styleEl = document.createElement("style");
    styleEl.textContent = SETTINGS_MODAL_CSS;
    shadow.appendChild(styleEl);

    const backdrop = document.createElement("div");
    backdrop.className = "ds-backdrop";

    const dialog = document.createElement("div");
    dialog.className = "ds-dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", "DoomShield Settings");

    // Prevent host SPA global shortcuts (YouTube, X, Reddit) from firing while typing/interacting inside modal.
    const stopHostKeyLeak = (event) => {
      if (event.key === "Escape") return;
      event.stopPropagation();
    };
    dialog.addEventListener("keydown", stopHostKeyLeak);
    dialog.addEventListener("keyup", stopHostKeyLeak);
    dialog.addEventListener("keypress", stopHostKeyLeak);

    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) {
        closeSettingsModal();
      }
    });

    // Header
    const header = document.createElement("header");
    header.className = "app-header";

    const brand = document.createElement("div");
    brand.className = "brand";

    const brandMark = document.createElement("div");
    brandMark.className = "brand-mark";
    brandMark.setAttribute("aria-hidden", "true");
    const brandSvg = createSvgEl("svg", {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    });
    brandSvg.appendChild(createSvgEl("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" }));
    brandSvg.appendChild(createSvgEl("path", { d: "m9 12 2 2 4-4" }));
    brandMark.appendChild(brandSvg);

    const brandText = document.createElement("div");
    brandText.className = "brand-text";
    const h1 = document.createElement("h1");
    h1.textContent = "DoomShield";
    const statusPill = document.createElement("p");
    statusPill.className = "status-pill status-active";
    brandText.appendChild(h1);
    brandText.appendChild(statusPill);

    brand.appendChild(brandMark);
    brand.appendChild(brandText);

    const headerActions = document.createElement("div");
    headerActions.className = "header-actions";

    const masterLabel = document.createElement("label");
    masterLabel.className = "visually-hidden";
    masterLabel.setAttribute("for", "ds-master-toggle");
    masterLabel.textContent = "Master Spoiler Shield";

    const masterToggle = document.createElement("input");
    masterToggle.type = "checkbox";
    masterToggle.setAttribute("role", "switch");
    masterToggle.id = "ds-master-toggle";
    masterToggle.className = "toggle-input toggle-master";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "close-btn";
    closeBtn.setAttribute("aria-label", "Close DoomShield Settings");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", closeSettingsModal);

    headerActions.appendChild(masterLabel);
    headerActions.appendChild(masterToggle);
    headerActions.appendChild(closeBtn);

    header.appendChild(brand);
    header.appendChild(headerActions);

    // Main controls
    const mainControls = document.createElement("main");
    mainControls.className = "app-main";

    // Stats card
    const statsCard = document.createElement("section");
    statsCard.className = "stats-card";
    statsCard.setAttribute("aria-labelledby", "ds-stats-heading");

    const statsCopy = document.createElement("div");
    statsCopy.className = "stats-copy";
    const statsHeading = document.createElement("h2");
    statsHeading.id = "ds-stats-heading";
    statsHeading.className = "stats-label";
    statsHeading.textContent = "Spoilers Blocked";
    const statsValueWrap = document.createElement("p");
    statsValueWrap.className = "stats-value-wrap";
    const blockedCountEl = document.createElement("span");
    blockedCountEl.className = "stats-value";
    blockedCountEl.textContent = "0";
    statsValueWrap.appendChild(blockedCountEl);
    statsCopy.appendChild(statsHeading);
    statsCopy.appendChild(statsValueWrap);

    const shareXLink = document.createElement("a");
    shareXLink.className = "share-btn";
    shareXLink.target = "_blank";
    shareXLink.rel = "noopener noreferrer";
    const xSvg = createSvgEl("svg", {
      viewBox: "0 0 24 24",
      fill: "currentColor",
      "aria-hidden": "true",
      class: "x-icon"
    });
    xSvg.appendChild(
      createSvgEl("path", {
        d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
      })
    );
    const shareSpan = document.createElement("span");
    shareSpan.textContent = "Share on X";
    shareXLink.appendChild(xSvg);
    shareXLink.appendChild(shareSpan);

    statsCard.appendChild(statsCopy);
    statsCard.appendChild(shareXLink);

    // Smart Protection panel
    const smartPanel = document.createElement("section");
    smartPanel.className = "panel";
    smartPanel.setAttribute("aria-labelledby", "ds-smart-heading");
    const smartHeading = document.createElement("h2");
    smartHeading.id = "ds-smart-heading";
    smartHeading.className = "panel-title";
    smartHeading.textContent = "Smart Protection";
    smartPanel.appendChild(smartHeading);

    const buildSwitchRow = (id, labelText, descText) => {
      const row = document.createElement("div");
      row.className = "setting-row";
      const copy = document.createElement("div");
      copy.className = "setting-copy";
      const label = document.createElement("label");
      label.className = "setting-label";
      label.setAttribute("for", id);
      label.textContent = labelText;
      const desc = document.createElement("p");
      desc.className = "setting-desc";
      desc.id = `${id}-desc`;
      desc.textContent = descText;
      copy.appendChild(label);
      copy.appendChild(desc);

      const input = document.createElement("input");
      input.type = "checkbox";
      input.setAttribute("role", "switch");
      input.id = id;
      input.className = "toggle-input";
      input.setAttribute("aria-describedby", desc.id);

      row.appendChild(copy);
      row.appendChild(input);
      return { row, input };
    };

    const officialRow = buildSwitchRow(
      "ds-allow-official-toggle",
      "Allow Official Trailers & News",
      "Shows official Marvel trailers & ticket drops while blocking leaks & plot spoilers"
    );
    const strictRow = buildSwitchRow(
      "ds-strict-mode-toggle",
      "Strict Mode (Hide Reaction Posts)",
      "Blocks reaction posts & all non-official character/show mentions across text, photos & videos"
    );
    smartPanel.appendChild(officialRow.row);
    smartPanel.appendChild(strictRow.row);

    // Movie & Series Shields panel
    const packsPanel = document.createElement("section");
    packsPanel.className = "panel";
    packsPanel.setAttribute("aria-labelledby", "ds-packs-heading");
    const packsHeading = document.createElement("h2");
    packsHeading.id = "ds-packs-heading";
    packsHeading.className = "panel-title";
    packsHeading.textContent = "Movie & Series Shields";
    const presetPacksList = document.createElement("div");
    presetPacksList.className = "packs-list";
    packsPanel.appendChild(packsHeading);
    packsPanel.appendChild(presetPacksList);

    // Custom Watchlist panel
    const customPanel = document.createElement("section");
    customPanel.className = "panel";
    customPanel.setAttribute("aria-labelledby", "ds-custom-heading");
    const customHeading = document.createElement("h2");
    customHeading.id = "ds-custom-heading";
    customHeading.className = "panel-title";
    customHeading.textContent = "Custom Watchlist";

    const customForm = document.createElement("form");
    customForm.className = "custom-form";
    const customLabel = document.createElement("label");
    customLabel.className = "custom-label";
    customLabel.setAttribute("for", "ds-custom-tag-input");
    customLabel.textContent = "Add Any Show / Movie";
    const customHint = document.createElement("p");
    customHint.id = "ds-custom-tag-hint";
    customHint.className = "setting-desc";
    customHint.textContent = "Block leaks & endings for upcoming releases (press Enter or Add).";

    const customInputRow = document.createElement("div");
    customInputRow.className = "custom-input-row";
    const customTagInput = document.createElement("input");
    customTagInput.type = "text";
    customTagInput.id = "ds-custom-tag-input";
    customTagInput.name = "customTag";
    customTagInput.className = "custom-input";
    customTagInput.placeholder = "e.g. Dune Messiah, GTA 6";
    customTagInput.autocomplete = "off";
    customTagInput.spellcheck = false;
    customTagInput.setAttribute("enterkeyhint", "done");
    customTagInput.maxLength = 60;
    customTagInput.setAttribute("aria-describedby", "ds-custom-tag-hint");

    const addBtn = document.createElement("button");
    addBtn.type = "submit";
    addBtn.className = "add-btn";
    addBtn.textContent = "Add";

    customInputRow.appendChild(customTagInput);
    customInputRow.appendChild(addBtn);
    customForm.appendChild(customLabel);
    customForm.appendChild(customHint);
    customForm.appendChild(customInputRow);

    const customTagList = document.createElement("ul");
    customTagList.className = "tag-list";
    customTagList.setAttribute("aria-label", "Custom protected titles");

    customPanel.appendChild(customHeading);
    customPanel.appendChild(customForm);
    customPanel.appendChild(customTagList);

    mainControls.appendChild(statsCard);
    mainControls.appendChild(smartPanel);
    mainControls.appendChild(packsPanel);
    mainControls.appendChild(customPanel);

    // Footer
    const footer = document.createElement("footer");
    footer.className = "app-footer";
    const footerP = document.createElement("p");
    footerP.appendChild(document.createTextNode("Running as a "));
    const strongVm = document.createElement("strong");
    strongVm.textContent = "Violentmonkey";
    footerP.appendChild(strongVm);
    footerP.appendChild(document.createTextNode(" userscript. Open anytime from the Violentmonkey menu."));
    footer.appendChild(footerP);

    const statusRegion = document.createElement("p");
    statusRegion.className = "visually-hidden";
    statusRegion.setAttribute("role", "status");
    statusRegion.setAttribute("aria-live", "polite");

    dialog.appendChild(header);
    dialog.appendChild(mainControls);
    dialog.appendChild(footer);
    dialog.appendChild(statusRegion);
    backdrop.appendChild(dialog);
    shadow.appendChild(backdrop);

    const announce = (msg) => {
      statusRegion.textContent = msg;
    };

    masterToggle.addEventListener("change", () => {
      const enabled = masterToggle.checked;
      saveSettings({ enabled });
      announce(enabled ? "DoomShield protection active." : "DoomShield protection paused.");
    });

    officialRow.input.addEventListener("change", () => {
      const allowOfficialUpdates = officialRow.input.checked;
      saveSettings({ allowOfficialUpdates });
      announce(
        allowOfficialUpdates
          ? "Official trailers and news allowed."
          : "Official trailers and news filter disabled."
      );
    });

    strictRow.input.addEventListener("change", () => {
      const strictMode = strictRow.input.checked;
      saveSettings({ strictMode });
      announce(strictMode ? "Strict Mode enabled." : "Strict Mode disabled.");
    });

    customForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const rawValue = customTagInput.value.trim();
      if (!rawValue) return;

      const candidates = rawValue
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean);
      if (candidates.length === 0) return;

      const current = Array.isArray(currentSettings.customKeywords) ? [...currentSettings.customKeywords] : [];
      const seenLower = new Set(current.map((item) => item.toLowerCase()));
      const added = [];

      for (const candidate of candidates) {
        const lower = candidate.toLowerCase();
        if (seenLower.has(lower)) continue;
        seenLower.add(lower);
        current.push(candidate);
        added.push(candidate);
      }

      customTagInput.value = "";
      if (added.length > 0) {
        saveSettings({ customKeywords: current });
        announce(`Added ${added.join(", ")} to custom watchlist.`);
      }
    });

    customTagInput.addEventListener("keydown", (event) => {
      if (event.isComposing && event.key === "Enter") {
        event.preventDefault();
      }
    });

    modalHost = host;
    modalRefs = {
      masterToggle,
      statusPill,
      mainControls,
      blockedCountEl,
      shareXLink,
      allowOfficialToggle: officialRow.input,
      strictModeToggle: strictRow.input,
      presetPacksList,
      customTagList,
      announce
    };

    renderModalState();
    (document.documentElement || document.body).appendChild(host);
    window.addEventListener("keydown", onModalEscapeKey, true);
    closeBtn.focus();
  }

  // =========================================================================
  // 6. Cross-Platform DOM Scanner & Frosted Overlay (from content.js)
  // =========================================================================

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

  const cardSignatures = new WeakMap();
  const guardedVideos = new WeakMap();
  const countedSignatures = new Set();
  const MAX_COUNTED_SIGNATURES = 1200;

  let pendingCards = new Set();
  let scanScheduled = false;
  let drainInProgress = false;
  let pendingBlockIncrements = 0;
  let counterFlushScheduled = false;

  function enqueueBlockedIncrement() {
    pendingBlockIncrements += 1;
    if (counterFlushScheduled) return;
    counterFlushScheduled = true;
    queueMicrotask(() => {
      counterFlushScheduled = false;
      if (pendingBlockIncrements <= 0) return;
      const delta = pendingBlockIncrements;
      pendingBlockIncrements = 0;
      const latestStored = Math.max(0, Number(readStoredValue("blockedCount", 0)) || 0);
      const nextCount = latestStored + delta;
      currentSettings.blockedCount = nextCount;
      writeStoredValue("blockedCount", nextCount);
      notifySettingsListeners(["blockedCount"]);
    });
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
    return isElement(el) && el.getAttribute("data-doomshield-ig-reel") === "1";
  }

  function isValidCard(el) {
    if (!isElement(el) || !el.isConnected) return false;
    if (el.id === SETTINGS_HOST_ID || el.closest(`#${SETTINGS_HOST_ID}`)) return false;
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

    const mediaLabels = card.querySelectorAll(
      'div[data-testid="videoComponent"] [aria-label], div[data-testid="videoPlayer"] [aria-label]'
    );
    for (const node of mediaLabels) {
      const label = node.getAttribute("aria-label");
      if (isMeaningfulAlt(label)) textParts.push(label);
    }

    if (
      card.matches('div[data-testid="trend"], div[data-testid="notification"], li[role="listitem"]') ||
      textParts.length === 0
    ) {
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
      return buildCustomPack(currentSettings.customKeywords) || DEFAULT_PACKS.doomsday;
    }
    return DEFAULT_PACKS[packId] || DEFAULT_PACKS.doomsday;
  }

  function createShieldIconSvg() {
    const svg = createSvgEl("svg", {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true"
    });
    svg.classList.add("doomshield-shield-icon");
    svg.appendChild(createSvgEl("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" }));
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
    if (
      isElement(event.target) &&
      (event.target.closest(".doomshield-reveal-btn") || event.target.closest(".doomshield-settings-btn"))
    ) {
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
      if (card.classList.contains("doomshield-blocked") && existingReasonEl?.textContent === nextReasonText) {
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

    const settingsBtn = document.createElement("button");
    settingsBtn.type = "button";
    settingsBtn.className = "doomshield-settings-btn";
    settingsBtn.title = "Open DoomShield Settings";
    settingsBtn.setAttribute("aria-label", "Open DoomShield Settings");
    settingsBtn.textContent = "⚙";
    settingsBtn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      openSettingsModal();
    });

    actions.appendChild(reasonPill);
    actions.appendChild(revealBtn);
    actions.appendChild(settingsBtn);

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

    const isVerified = Boolean(watchRoot.querySelector('ytd-watch-metadata [aria-label*="Verified"]'));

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
    if (PLATFORM !== "instagram" || !isElementOrDocument(root)) {
      return [];
    }

    const discovered = [];
    const videos = root.querySelectorAll("video");
    for (const video of videos) {
      if (
        video.closest(
          'article, [role="dialog"] div[role="presentation"], a[href*="/reel/"], a[href*="/reels/"], a[href*="/p/"]'
        )
      ) {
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
    if (!selector || !isElement(root)) return;
    if (root.id === SETTINGS_HOST_ID || root.closest(`#${SETTINGS_HOST_ID}`)) return;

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

      if (
        i + BATCH_SIZE < uniqueCards.length &&
        globalThis.scheduler &&
        typeof globalThis.scheduler.yield === "function"
      ) {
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
          if (isElement(mutation.target)) {
            if (mutation.target.id === SETTINGS_HOST_ID || mutation.target.closest(`#${SETTINGS_HOST_ID}`)) {
              continue;
            }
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
              isElement(added) &&
              added.id !== SETTINGS_HOST_ID &&
              !added.classList.contains("doomshield-overlay") &&
              !added.classList.contains("doomshield-official-badge")
            ) {
              queueCardsInNode(added);
              hasUpdates = true;
            }
          }
        } else if (mutation.type === "attributes" && isElement(mutation.target)) {
          if (mutation.target.id === SETTINGS_HOST_ID || mutation.target.closest(`#${SETTINGS_HOST_ID}`)) {
            continue;
          }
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

  // =========================================================================
  // 7. Bootstrap
  // =========================================================================

  settingsListeners.add((changedKeys) => {
    renderModalState(changedKeys);
    const onlyCountChanged = changedKeys.length === 1 && changedKeys[0] === "blockedCount";
    if (!onlyCountChanged) {
      void rescanAll(true);
    }
  });

  function init() {
    injectGlobalStyle(OVERLAY_CSS);
    setupCrossTabStorageSync();
    refreshMenuCommands();
    startObserver();
    void rescanAll(true);
  }

  init();
})();
