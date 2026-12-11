/**
 * DoomShield — Smart 3-Way Spoiler Classifier Engine
 *
 * Distinguishes:
 *   1. "BLOCK"          — Hard spoiler/leak overrides, plot+character co-occurrences,
 *                         multi-plot signals, non-official media posts, or strict spoilers.
 *   2. "ALLOW_OFFICIAL" — Verified official accounts or promo announcements without leaks.
 *   3. "SAFE"           — Unrelated posts or safe chatter (plus optional on-device AI check).
 */

(() => {
  const packsScope =
    typeof DEFAULT_PACKS !== "undefined"
      ? {
          DEFAULT_PACKS,
          DEFAULT_SETTINGS,
          REACTION_SPOILER_WORDS,
          OFFICIAL_EXCLUSION_TAGS,
          buildCustomPack
        }
      : typeof require === "function"
        ? require("./packs.js")
        : null;

  if (!packsScope) {
    throw new Error("DoomShield: packs.js must be loaded before classifier.js");
  }

  const {
    DEFAULT_PACKS: PACKS,
    DEFAULT_SETTINGS: DEFAULTS,
    REACTION_SPOILER_WORDS: REACTIONS,
    OFFICIAL_EXCLUSION_TAGS: OFFICIAL_EXCLUSIONS,
    buildCustomPack: makeCustomPack
  } = packsScope;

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

    let patternBody = escapeRegex(lower)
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
    return tags
      .slice(0, 2)
      .map(formatTagLabel)
      .join(" • ");
  }

  function resolveActivePacks(settings) {
    const activeIds = Array.isArray(settings.activePacks) ? settings.activePacks : DEFAULTS.activePacks;
    const packs = [];

    for (const id of activeIds) {
      if (PACKS[id]) {
        packs.push(PACKS[id]);
      }
    }

    const customPack = makeCustomPack(settings.customKeywords);
    if (customPack) {
      packs.push(customPack);
    }

    return packs;
  }

  /**
   * Synchronously classifies a post into BLOCK, ALLOW_OFFICIAL, or SAFE.
   *
   * @param {object} input
   * @param {string} input.text
   * @param {string} [input.authorHandle]
   * @param {boolean} [input.isVerified]
   * @param {boolean} [input.hasMedia]
   * @param {object} [input.settings]
   * @returns {{ action: "BLOCK" | "ALLOW_OFFICIAL" | "SAFE", reason: string, packId: string, matchedTags?: string[], needsAiCheck?: boolean }}
   */
  function classifyPost({
    text,
    authorHandle = "",
    isVerified = false,
    hasMedia = false,
    settings = DEFAULTS
  } = {}) {
    const mergedSettings = {
      ...DEFAULTS,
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

    // Step A: Hard Spoiler Override (ALWAYS block immediately, even if official words appear).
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
    const officialExclusions = findMatches(normalizedText, OFFICIAL_EXCLUSIONS);

    // Step B: Official Update Check (trailers, ticket drops, official posters stay visible).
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

    const reactionMatches = findMatches(normalizedText, REACTIONS);

    // Step C: Spoiler, Media & Strict Detection.
    for (const evalItem of packEvaluations) {
      const { pack, plotMatches, charMatches, strictSoloMatches } = evalItem;

      // 1. >= 1 plot/incursion tag AND >= 1 character/faction tag.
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

      // 2. >= 2 plot/incursion tags together.
      if (!pack.requireSubjectForPlotPairs && plotMatches.length >= 2) {
        return {
          action: "BLOCK",
          reason: formatMatchedReason(plotMatches),
          packId: pack.id,
          matchedTags: plotMatches,
          needsAiCheck: false
        };
      }

      // 3. Media posts (images, videos, Reels, Shorts) mentioning active franchise/characters.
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

      // 4. Strict Mode: block any non-official mention of primary show/character anchors,
      //    any 2 character tags, or any character + reaction word.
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

    // Step D: Flag borderline posts (character + reaction words) for optional on-device AI check.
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

  /**
   * Optional background check using Chrome's built-in LanguageModel API.
   * Never blocks initial DOM rendering.
   *
   * @param {{ text: string, packId?: string, packTitle?: string }} params
   * @returns {Promise<{ action: "BLOCK" | "SAFE", reason: string, packId: string } | null>}
   */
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

  globalThis.DoomShieldClassifier = {
    classifyPost,
    evaluateBorderlineWithAI,
    normalizeHandle,
    normalizeText,
    formatTagLabel
  };
  globalThis.classifyPost = classifyPost;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      classifyPost,
      evaluateBorderlineWithAI,
      normalizeHandle,
      normalizeText,
      formatTagLabel
    };
  }
})();
