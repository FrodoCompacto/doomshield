/**
 * DoomShield — Popup Settings Controller
 *
 * Syncs settings & live blocked count via chrome.storage.local using async/await.
 */

(() => {
  const EXT_API =
    typeof globalThis.browser !== "undefined" && globalThis.browser?.storage
      ? globalThis.browser
      : typeof globalThis.chrome !== "undefined"
        ? globalThis.chrome
        : null;

  const PACKS = globalThis.DEFAULT_PACKS || {};
  const DEFAULTS = globalThis.DEFAULT_SETTINGS || {
    enabled: true,
    allowOfficialUpdates: true,
    strictMode: false,
    activePacks: ["doomsday"],
    customKeywords: [],
    blockedCount: 0
  };

  let state = { ...DEFAULTS };

  const masterToggle = document.getElementById("master-toggle");
  const statusPill = document.getElementById("shield-status-text");
  const mainControls = document.getElementById("main-controls");
  const blockedCountEl = document.getElementById("blocked-count");
  const shareXLink = document.getElementById("share-x-link");
  const allowOfficialToggle = document.getElementById("allow-official-toggle");
  const strictModeToggle = document.getElementById("strict-mode-toggle");
  const presetPacksList = document.getElementById("preset-packs-list");
  const customTagForm = document.getElementById("custom-tag-form");
  const customTagInput = document.getElementById("custom-tag-input");
  const customTagList = document.getElementById("custom-tag-list");
  const statusRegion = document.getElementById("popup-status");

  function announce(message) {
    if (!statusRegion) return;
    statusRegion.textContent = message;
  }

  async function saveSettings(partial) {
    state = { ...state, ...partial };
    if (!EXT_API?.storage?.local) return;
    try {
      await EXT_API.storage.local.set(partial);
    } catch {
      // Storage unavailable in standalone preview mode; keep local state updated.
    }
  }

  function updateShareLink(count) {
    const safeCount = Math.max(0, Number(count) || 0);
    const shareText =
      safeCount > 0
        ? `I've blocked ${safeCount} spoilers with DoomShield while still seeing official Avengers: Doomsday trailers & news!`
        : "Staying safe from Avengers: Doomsday leaks while still getting official trailers with DoomShield!";
    shareXLink.href = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
  }

  function renderHeaderState() {
    const isEnabled = Boolean(state.enabled);
    masterToggle.checked = isEnabled;
    statusPill.textContent = isEnabled ? "Protection Active" : "Shield Paused";
    statusPill.classList.toggle("status-active", isEnabled);
    statusPill.classList.toggle("status-paused", !isEnabled);
    mainControls.classList.toggle("is-paused", !isEnabled);
  }

  function renderPresetPacks() {
    presetPacksList.textContent = "";
    const activeSet = new Set(Array.isArray(state.activePacks) ? state.activePacks : DEFAULTS.activePacks);

    for (const pack of Object.values(PACKS)) {
      const row = document.createElement("div");
      row.className = "setting-row";

      const copy = document.createElement("div");
      copy.className = "setting-copy";

      const inputId = `pack-${pack.id}`;
      const descId = `pack-${pack.id}-desc`;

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

      toggle.addEventListener("change", async () => {
        const nextSet = new Set(Array.isArray(state.activePacks) ? state.activePacks : []);
        if (toggle.checked) {
          nextSet.add(pack.id);
          announce(`${pack.title} shield enabled.`);
        } else {
          nextSet.delete(pack.id);
          announce(`${pack.title} shield paused.`);
        }
        await saveSettings({ activePacks: Array.from(nextSet) });
      });

      row.appendChild(copy);
      row.appendChild(toggle);
      presetPacksList.appendChild(row);
    }
  }

  function renderCustomTags() {
    customTagList.textContent = "";
    const tags = Array.isArray(state.customKeywords) ? state.customKeywords : [];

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
      removeBtn.addEventListener("click", async () => {
        const nextTags = state.customKeywords.filter((existing) => existing !== tag);
        await saveSettings({ customKeywords: nextTags });
        renderCustomTags();
        announce(`Removed ${tag} from custom watchlist.`);
      });

      item.appendChild(label);
      item.appendChild(removeBtn);
      customTagList.appendChild(item);
    }
  }

  function renderAll() {
    renderHeaderState();
    blockedCountEl.textContent = String(Math.max(0, Number(state.blockedCount) || 0));
    updateShareLink(state.blockedCount);
    allowOfficialToggle.checked = Boolean(state.allowOfficialUpdates);
    strictModeToggle.checked = Boolean(state.strictMode);
    renderPresetPacks();
    renderCustomTags();
  }

  async function addCustomTagsFromInput() {
    const rawValue = customTagInput.value.trim();
    if (!rawValue) return;

    const candidates = rawValue
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);

    if (candidates.length === 0) return;

    const current = Array.isArray(state.customKeywords) ? [...state.customKeywords] : [];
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
      await saveSettings({ customKeywords: current });
      renderCustomTags();
      announce(`Added ${added.join(", ")} to custom watchlist.`);
    }
  }

  function bindEvents() {
    masterToggle.addEventListener("change", async () => {
      const enabled = masterToggle.checked;
      await saveSettings({ enabled });
      renderHeaderState();
      announce(enabled ? "DoomShield protection active." : "DoomShield protection paused.");
    });

    allowOfficialToggle.addEventListener("change", async () => {
      const allowOfficialUpdates = allowOfficialToggle.checked;
      await saveSettings({ allowOfficialUpdates });
      announce(
        allowOfficialUpdates
          ? "Official trailers and news allowed."
          : "Official trailers and news filter disabled."
      );
    });

    strictModeToggle.addEventListener("change", async () => {
      const strictMode = strictModeToggle.checked;
      await saveSettings({ strictMode });
      announce(strictMode ? "Strict Mode enabled." : "Strict Mode disabled.");
    });

    customTagForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      await addCustomTagsFromInput();
    });

    customTagInput.addEventListener("keydown", (event) => {
      if (event.isComposing && event.key === "Enter") {
        event.preventDefault();
      }
    });

    if (EXT_API?.storage?.onChanged) {
      EXT_API.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== "local") return;

        const changedKeys = Object.keys(changes);
        for (const key of changedKeys) {
          state[key] = changes[key].newValue;
        }

        if (changedKeys.length === 1 && changedKeys[0] === "blockedCount") {
          blockedCountEl.textContent = String(Math.max(0, Number(state.blockedCount) || 0));
          updateShareLink(state.blockedCount);
        } else {
          renderAll();
        }
      });
    }
  }

  async function init() {
    if (EXT_API?.storage?.local) {
      try {
        const stored = await EXT_API.storage.local.get(Object.keys(DEFAULTS));
        state = {
          ...DEFAULTS,
          ...stored,
          activePacks: Array.isArray(stored.activePacks) ? stored.activePacks : [...DEFAULTS.activePacks],
          customKeywords: Array.isArray(stored.customKeywords) ? stored.customKeywords : []
        };
      } catch {
        state = { ...DEFAULTS };
      }
    }

    renderAll();
    bindEvents();
  }

  document.addEventListener("DOMContentLoaded", () => {
    void init();
  });
})();
