/*
 * PulseFX — renderer application logic.
 */
(function () {
  'use strict';

  const {
    EQ_FREQUENCIES,
    EQ_LABELS,
    EFFECT_KEYS,
    EFFECT_META,
    DEFAULT_EFFECTS,
    THEMES,
    BUILT_IN_PRESETS,
  } = window.PulsePresets;
  const { PulseEngine } = window;

  const api = window.pulse;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  const EQ_MIN = -12;
  const EQ_MAX = 12;

  // ------------------------------------------------------------------------
  // Small helpers
  // ------------------------------------------------------------------------
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function clampNumber(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const total = Math.floor(seconds);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function formatDb(value) {
    if (Math.abs(value) < 0.01) return '0';
    const rounded = Math.round(value * 10) / 10;
    const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
    return `${rounded > 0 ? '+' : ''}${text}`;
  }

  function setRangeFill(input, value, min, max) {
    const ratio = clamp((value - min) / (max - min), 0, 1);
    input.style.setProperty('--p', `${(ratio * 100).toFixed(2)}%`);
  }

  function hexToRgb(hex) {
    let h = String(hex).replace('#', '');
    if (h.length === 3) {
      h = h
        .split('')
        .map((c) => c + c)
        .join('');
    }
    const n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgba(hex, alpha) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  // ------------------------------------------------------------------------
  // Icons for dynamic content
  // ------------------------------------------------------------------------
  const GLYPHS = {
    music:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    movies:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M7 4.5v15M17 4.5v15M2.5 9.5h4.5M2.5 14.5h4.5M17 9.5h4.5M17 14.5h4.5"/></svg>',
    gaming:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 8h11a4 4 0 0 1 4 4.6l-.6 4a2.6 2.6 0 0 1-4.6 1.2L15 16H9l-1.3 1.8a2.6 2.6 0 0 1-4.6-1.2l-.6-4A4 4 0 0 1 6.5 8Z"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="15.5" cy="11.5" r=".9" fill="currentColor" stroke="none"/><circle cx="17.5" cy="13.5" r=".9" fill="currentColor" stroke="none"/></svg>',
    vocals:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"/></svg>',
    rock:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 2.5 5 13.5h5.5L9.5 21.5 19 10.5h-6l.5-8Z"/></svg>',
    electronic:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 12h2.5M8 8v8M12 4.5v15M16 8.5v7M20.5 10.5v3"/></svg>',
    bass:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4M8 6.5v11M12 3.5v17M16 7.5v9M20 10v4"/></svg>',
    night:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5Z"/></svg>',
    flat:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/></svg>',
    custom:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.7 6.7 19.6l1.1-6L3.4 9.4l6-.8L12 3Z"/></svg>',
  };

  const ICON_PLAY =
    '<svg viewBox="0 0 24 24" fill="currentColor" id="play-icon"><path d="M8 5.2a1 1 0 0 1 1.5-.9l10 6.8a1 1 0 0 1 0 1.8l-10 6.8a1 1 0 0 1-1.5-.9V5.2Z"/></svg>';
  const ICON_PAUSE =
    '<svg viewBox="0 0 24 24" fill="currentColor" id="play-icon"><rect x="6.2" y="4.8" width="4.2" height="14.4" rx="1.4"/><rect x="13.6" y="4.8" width="4.2" height="14.4" rx="1.4"/></svg>';
  const ICON_VOLUME =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" id="vol-icon"><path d="M11 5 6.5 8.5H3.5v7h3L11 19V5Z"/><path d="M15 9a4.2 4.2 0 0 1 0 6"/><path d="M17.8 6.5a8 8 0 0 1 0 11"/></svg>';
  const ICON_VOLUME_MUTED =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" id="vol-icon"><path d="M11 5 6.5 8.5H3.5v7h3L11 19V5Z"/><path d="m15.5 9.5 5 5M20.5 9.5l-5 5"/></svg>';
  const ICON_TRASH =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const ICON_WIN_MAX =
    '<svg viewBox="0 0 12 12" id="win-max-icon"><rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>';
  const ICON_WIN_RESTORE =
    '<svg viewBox="0 0 12 12" id="win-max-icon"><rect x="2" y="3.4" width="6.6" height="6.6" rx="1" fill="none" stroke="currentColor" stroke-width="1.1"/><path d="M4.2 3.4V2.6a1 1 0 0 1 1-1H10a1 1 0 0 1 1 1v4.8a1 1 0 0 1-1 1h-.6" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>';
  const ICON_POWER_ON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v9"/><path d="M6.6 6.8a8 8 0 1 0 10.8 0"/></svg>';
  const ICON_POWER_STOP =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';

  // ------------------------------------------------------------------------
  // Defaults & state
  // ------------------------------------------------------------------------
  function defaultSettings() {
    return {
      eq: EQ_FREQUENCIES.map(() => 0),
      effects: Object.assign({}, DEFAULT_EFFECTS),
      enabled: true,
      volume: 0.85,
      themeId: 'pink',
      customPresets: [],
      shuffle: false,
      repeat: 'off',
      mode: 'player',
    };
  }

  const state = {
    boot: null,
    settings: defaultSettings(),
    activePresetId: null,
    tracks: [],
    nextTrackId: 1,
    currentIndex: -1,
    playing: false,
    muted: false,
    mode: 'player',
    seekDragging: false,
    captureActive: false,
    captureBusy: false,
    captureStopping: false,
    captureStream: null,
    captureAttempt: 0,
    systemInfo: null,
    systemError: null,
    systemRoute: null,
    systemDetecting: false,
    vbInstall: { status: 'idle', stage: '', percent: 0, message: '' },
  };

  const engine = new PulseEngine();
  let audio = null;
  let mediaConnected = false;
  let saveTimer = null;
  let systemPollTimer = null;
  let theme = THEMES[0];

  // ------------------------------------------------------------------------
  // Settings persistence
  // ------------------------------------------------------------------------
  function sanitizeCustomPresets(raw) {
    if (!Array.isArray(raw)) return [];
    const result = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const name = String(item.name || '').trim().slice(0, 28);
      if (!name) continue;
      const eq = EQ_FREQUENCIES.map((_, i) => {
        const value = Array.isArray(item.eq) ? item.eq[i] : 0;
        return Math.round(clampNumber(value, EQ_MIN, EQ_MAX, 0) * 2) / 2;
      });
      const effects = {};
      for (const key of EFFECT_KEYS) {
        effects[key] = Math.round(clampNumber(item.effects && item.effects[key], 0, 100, 0));
      }
      result.push({
        id: typeof item.id === 'string' && item.id.startsWith('custom-') ? item.id : `custom-${Date.now()}-${result.length}`,
        name,
        description: 'Custom preset',
        eq,
        effects,
        builtin: false,
      });
    }
    return result;
  }

  function sanitizeSettings(raw) {
    const s = defaultSettings();
    if (!raw || typeof raw !== 'object') return s;

    s.customPresets = sanitizeCustomPresets(raw.customPresets);

    if (Array.isArray(raw.eq)) {
      s.eq = EQ_FREQUENCIES.map((_, i) => {
        return Math.round(clampNumber(raw.eq[i], EQ_MIN, EQ_MAX, 0) * 2) / 2;
      });
    }
    if (raw.effects && typeof raw.effects === 'object') {
      for (const key of EFFECT_KEYS) {
        s.effects[key] = Math.round(clampNumber(raw.effects[key], 0, 100, 0));
      }
    }
    if (typeof raw.enabled === 'boolean') s.enabled = raw.enabled;
    s.volume = clampNumber(raw.volume, 0, 1, 0.85);
    if (THEMES.some((t) => t.id === raw.themeId)) s.themeId = raw.themeId;
    if (typeof raw.shuffle === 'boolean') s.shuffle = raw.shuffle;
    if (['off', 'all', 'one'].includes(raw.repeat)) s.repeat = raw.repeat;
    if (['player', 'system'].includes(raw.mode)) s.mode = raw.mode;
    return s;
  }

  function serializeSettings() {
    return {
      eq: state.settings.eq.slice(),
      effects: Object.assign({}, state.settings.effects),
      enabled: state.settings.enabled,
      volume: state.settings.volume,
      themeId: state.settings.themeId,
      customPresets: state.settings.customPresets,
      shuffle: state.settings.shuffle,
      repeat: state.settings.repeat,
      mode: state.mode,
    };
  }

  function saveSettingsNow() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    api.app.saveSettings(serializeSettings()).catch(() => {});
  }

  function saveSettingsDebounced() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      api.app.saveSettings(serializeSettings()).catch(() => {});
    }, 140);
  }

  // ------------------------------------------------------------------------
  // Toasts & modal
  // ------------------------------------------------------------------------
  function toast(message, type = 'info', duration = 2600) {
    const wrap = $('#toast-wrap');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = `toast${type && type !== 'info' ? ` ${type}` : ''}`;
    el.textContent = message;
    wrap.appendChild(el);
    while (wrap.children.length > 3) wrap.firstElementChild.remove();
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 280);
    }, duration);
  }

  function openSavePresetModal() {
    const backdrop = $('#modal-backdrop');
    const input = $('#preset-name-input');
    input.value = '';
    backdrop.hidden = false;
    setTimeout(() => input.focus(), 30);
  }

  function closeSavePresetModal() {
    $('#modal-backdrop').hidden = true;
  }

  function confirmSavePreset() {
    const input = $('#preset-name-input');
    const name = input.value.trim().slice(0, 28);
    if (!name) {
      toast('Give your preset a name first', 'error');
      input.focus();
      return;
    }
    const all = allPresets();
    if (all.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      toast(`A preset named "${name}" already exists`, 'error');
      input.focus();
      input.select();
      return;
    }
    const preset = {
      id: `custom-${Date.now()}`,
      name,
      description: 'Custom preset',
      eq: state.settings.eq.slice(),
      effects: Object.assign({}, state.settings.effects),
      builtin: false,
    };
    state.settings.customPresets.push(preset);
    state.activePresetId = preset.id;
    closeSavePresetModal();
    renderPresets();
    updatePresetUI();
    const activeEl = $('#preset-list .preset-item.active');
    if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
    saveSettingsNow();
    toast(`Saved preset "${name}"`, 'success');
  }

  // ------------------------------------------------------------------------
  // Presets
  // ------------------------------------------------------------------------
  function allPresets() {
    return [...BUILT_IN_PRESETS, ...state.settings.customPresets];
  }

  function getPreset(id) {
    return allPresets().find((p) => p.id === id) || null;
  }

  function presetsMatch(a, b) {
    if (!a || !b) return false;
    for (let i = 0; i < EQ_FREQUENCIES.length; i++) {
      if (Math.abs((a.eq[i] || 0) - (b.eq[i] || 0)) > 0.01) return false;
    }
    for (const key of EFFECT_KEYS) {
      if (Math.abs((a.effects[key] || 0) - (b.effects[key] || 0)) > 0.01) return false;
    }
    return true;
  }

  function findMatchingPreset() {
    const snapshot = { eq: state.settings.eq, effects: state.settings.effects };
    return allPresets().find((p) => presetsMatch(p, snapshot)) || null;
  }

  function selectPreset(id, options = {}) {
    const preset = getPreset(id);
    if (!preset) return;
    state.settings.eq = preset.eq.map((v) => clamp(v, EQ_MIN, EQ_MAX));
    for (const key of EFFECT_KEYS) {
      state.settings.effects[key] = clamp(Number(preset.effects[key]) || 0, 0, 100);
    }
    state.activePresetId = preset.id;
    engine.applySnapshot(state.settings, Boolean(options.immediate));
    syncEqUI();
    syncEffectUI();
    updatePresetUI();
    saveSettingsDebounced();
  }

  function onUserTweak() {
    const match = findMatchingPreset();
    state.activePresetId = match ? match.id : null;
    updatePresetUI();
    saveSettingsDebounced();
  }

  function renderPresets() {
    const list = $('#preset-list');
    const scrollTop = list.scrollTop;
    const builtIn = BUILT_IN_PRESETS;
    const custom = state.settings.customPresets;
    let html = '';
    for (const p of builtIn) {
      html += presetItemHtml(p);
    }
    if (custom.length) {
      html += '<div class="preset-separator">My presets</div>';
      for (const p of custom) {
        html += presetItemHtml(p);
      }
    }
    list.innerHTML = html;
    list.scrollTop = scrollTop;
    updatePresetUI();
  }

  function presetItemHtml(preset) {
    const glyph = GLYPHS[preset.id] || (preset.builtin ? GLYPHS.flat : GLYPHS.custom);
    const isCustom = !preset.builtin;
    return `
      <div class="preset-item${isCustom ? ' custom' : ''}" role="option" tabindex="0"
           data-preset-id="${escapeHtml(preset.id)}" aria-selected="false">
        <span class="preset-glyph">${glyph}</span>
        <span class="preset-text">
          <span class="preset-name">${escapeHtml(preset.name)}</span>
          <span class="preset-desc">${escapeHtml(preset.description || '')}</span>
        </span>
        ${isCustom ? `<button class="preset-del" type="button" title="Delete preset" aria-label="Delete preset ${escapeHtml(preset.name)}">${ICON_TRASH}</button>` : ''}
      </div>`;
  }

  function updatePresetUI() {
    for (const item of $$('#preset-list .preset-item')) {
      const active = item.dataset.presetId === state.activePresetId;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    const active = getPreset(state.activePresetId);
    $('#viz-preset').textContent = active ? active.name : 'Custom';
  }

  function bindPresets() {
    const list = $('#preset-list');
    list.addEventListener('click', (event) => {
      const del = event.target.closest('.preset-del');
      if (del) {
        event.stopPropagation();
        const item = del.closest('.preset-item');
        deleteCustomPreset(item.dataset.presetId);
        return;
      }
      const item = event.target.closest('.preset-item');
      if (item) selectPreset(item.dataset.presetId);
    });
    list.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const item = event.target.closest('.preset-item');
      if (!item || event.target.closest('.preset-del')) return;
      event.preventDefault();
      selectPreset(item.dataset.presetId);
    });
    $('#save-preset-btn').addEventListener('click', openSavePresetModal);
  }

  function deleteCustomPreset(id) {
    const index = state.settings.customPresets.findIndex((p) => p.id === id);
    if (index === -1) return;
    const [removed] = state.settings.customPresets.splice(index, 1);
    if (state.activePresetId === id) {
      const match = findMatchingPreset();
      state.activePresetId = match ? match.id : null;
    }
    renderPresets();
    saveSettingsNow();
    toast(`Deleted preset "${removed.name}"`);
  }

  // ------------------------------------------------------------------------
  // Equalizer UI
  // ------------------------------------------------------------------------
  function buildEqUI() {
    const wrap = $('#eq-bands');
    wrap.innerHTML = '';
    EQ_FREQUENCIES.forEach((freq, index) => {
      const band = document.createElement('div');
      band.className = 'eq-band';
      band.dataset.band = String(index);

      const value = document.createElement('div');
      value.className = 'eq-value';
      value.dataset.eqValue = String(index);
      value.textContent = '0';

      const slot = document.createElement('div');
      slot.className = 'eq-slot';

      const grip = document.createElement('span');
      grip.className = 'eq-grip';
      slot.appendChild(grip);

      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(EQ_MIN);
      input.max = String(EQ_MAX);
      input.step = '0.5';
      input.value = '0';
      input.dataset.eq = String(index);
      input.setAttribute('aria-label', `${EQ_LABELS[index]} hertz`);
      input.title = `${freq >= 1000 ? `${freq / 1000} kHz` : `${freq} Hz`} — double-click to reset, scroll to adjust`;
      slot.appendChild(input);

      const label = document.createElement('div');
      label.className = 'eq-label';
      label.textContent = EQ_LABELS[index];

      band.appendChild(value);
      band.appendChild(slot);
      band.appendChild(label);
      wrap.appendChild(band);

      input.addEventListener('input', () => {
        const db = Number(input.value);
        state.settings.eq[index] = db;
        engine.setEqBand(index, db);
        updateEqBandUI(index);
        onUserTweak();
      });
      input.addEventListener('dblclick', () => {
        setEqFromUser(index, 0);
      });
      input.addEventListener(
        'wheel',
        (event) => {
          event.preventDefault();
          const direction = event.deltaY < 0 ? 1 : -1;
          const current = Number(input.value);
          setEqFromUser(index, clamp(current + direction, EQ_MIN, EQ_MAX));
        },
        { passive: false }
      );
    });
  }

  function setEqFromUser(index, db) {
    const snapped = Math.round(clamp(db, EQ_MIN, EQ_MAX) * 2) / 2;
    state.settings.eq[index] = snapped;
    engine.setEqBand(index, snapped);
    updateEqBandUI(index);
    onUserTweak();
  }

  function updateEqBandUI(index) {
    const wrap = $('#eq-bands');
    const band = wrap.querySelector(`.eq-band[data-band="${index}"]`);
    if (!band) return;
    const input = band.querySelector('input[type="range"]');
    const valueEl = band.querySelector('.eq-value');
    const db = state.settings.eq[index];
    if (document.activeElement !== input || Number(input.value) !== db) {
      input.value = String(db);
    }
    input.style.setProperty('--p', `${(((db - EQ_MIN) / (EQ_MAX - EQ_MIN)) * 100).toFixed(2)}%`);
    valueEl.textContent = formatDb(db);
    band.classList.toggle('adjusted', Math.abs(db) > 0.01);
    const freq = EQ_FREQUENCIES[index];
    input.setAttribute('aria-valuetext', `${formatDb(db)} decibels`);
    if (freq) input.setAttribute('aria-label', `${EQ_LABELS[index]} hertz, ${formatDb(db)} decibels`);
  }

  function syncEqUI() {
    for (let i = 0; i < EQ_FREQUENCIES.length; i++) updateEqBandUI(i);
  }

  function bindEqActions() {
    $('#eq-reset-btn').addEventListener('click', () => {
      state.settings.eq = EQ_FREQUENCIES.map(() => 0);
      engine.setEq(state.settings.eq);
      syncEqUI();
      onUserTweak();
    });
  }

  // ------------------------------------------------------------------------
  // Effects UI
  // ------------------------------------------------------------------------
  function buildEffectsUI() {
    const wrap = $('#effect-list');
    wrap.innerHTML = '';
    for (const key of EFFECT_KEYS) {
      const meta = EFFECT_META[key];
      const row = document.createElement('div');
      row.className = 'effect-row';
      row.dataset.effect = key;
      row.title = meta.hint;
      row.innerHTML = `
        <div class="effect-head">
          <span class="effect-name"><span class="effect-dot"></span>${escapeHtml(meta.label)}</span>
          <span class="effect-val" data-effect-val="${key}">0</span>
        </div>
        <input type="range" min="0" max="100" step="1" value="0" data-effect-range="${key}"
               aria-label="${escapeHtml(meta.label)}" />`;
      wrap.appendChild(row);

      const input = row.querySelector('input[type="range"]');
      input.addEventListener('input', () => {
        const value = clamp(Math.round(Number(input.value)), 0, 100);
        state.settings.effects[key] = value;
        engine.setEffect(key, value);
        updateEffectUI(key);
        onUserTweak();
      });
      input.addEventListener('dblclick', () => {
        setEffectFromUser(key, 0);
      });
    }
  }

  function setEffectFromUser(key, value) {
    const v = clamp(Math.round(value), 0, 100);
    state.settings.effects[key] = v;
    engine.setEffect(key, v);
    updateEffectUI(key);
    onUserTweak();
  }

  function updateEffectUI(key) {
    const row = $(`.effect-row[data-effect="${key}"]`);
    if (!row) return;
    const value = state.settings.effects[key] || 0;
    const input = row.querySelector('input[type="range"]');
    if (Number(input.value) !== value) input.value = String(value);
    setRangeFill(input, value, 0, 100);
    row.querySelector(`[data-effect-val="${key}"]`).textContent = String(value);
    row.classList.toggle('engaged', value > 0);
  }

  function syncEffectUI() {
    for (const key of EFFECT_KEYS) updateEffectUI(key);
  }

  function bindEffectActions() {
    $('#reset-effects-btn').addEventListener('click', () => {
      for (const key of EFFECT_KEYS) state.settings.effects[key] = 0;
      engine.setEffects(state.settings.effects);
      syncEffectUI();
      onUserTweak();
    });
  }

  // ------------------------------------------------------------------------
  // Enhancement on/off (bypass)
  // ------------------------------------------------------------------------
  function updateEffectToggleUI() {
    const btn = $('#effect-toggle');
    const enabled = state.settings.enabled;
    btn.classList.toggle('on', enabled);
    btn.classList.toggle('off', !enabled);
    btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    $('#effect-toggle-label').textContent = enabled ? 'Effects On' : 'Effects Off';
  }

  function setEnabled(enabled, options = {}) {
    state.settings.enabled = Boolean(enabled);
    engine.setEnabled(state.settings.enabled);
    updateEffectToggleUI();
    if (!options.silent) {
      toast(state.settings.enabled ? 'Enhancement on' : 'Enhancement bypassed');
    }
    saveSettingsDebounced();
  }

  function bindEffectToggle() {
    $('#effect-toggle').addEventListener('click', () => {
      engine.resume();
      setEnabled(!state.settings.enabled);
    });
  }

  // ------------------------------------------------------------------------
  // Theme
  // ------------------------------------------------------------------------
  function applyTheme(id, persist = true) {
    const found = THEMES.find((t) => t.id === id) || THEMES[0];
    theme = found;
    state.settings.themeId = found.id;
    const root = document.documentElement;
    root.style.setProperty('--accent', found.accent);
    root.style.setProperty('--accent-2', found.accent2);
    for (const swatch of $$('.theme-swatch')) {
      swatch.classList.toggle('active', swatch.dataset.theme === found.id);
    }
    if (persist) saveSettingsDebounced();
  }

  function buildThemeUI() {
    const grid = $('#theme-grid');
    grid.innerHTML = '';
    for (const t of THEMES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-swatch';
      btn.dataset.theme = t.id;
      btn.title = t.name;
      btn.setAttribute('aria-label', `${t.name} accent color`);
      btn.style.background = `linear-gradient(135deg, ${t.accent}, ${t.accent2})`;
      btn.addEventListener('click', () => {
        applyTheme(t.id);
        toast(`Accent: ${t.name}`);
      });
      grid.appendChild(btn);
    }
  }

  function bindPopover() {
    const btn = $('#theme-btn');
    const popover = $('#theme-popover');
    const setOpen = (open) => {
      popover.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      setOpen(popover.hidden);
    });
    document.addEventListener('pointerdown', (event) => {
      if (popover.hidden) return;
      if (popover.contains(event.target) || btn.contains(event.target)) return;
      setOpen(false);
    });

    $('#reset-all-btn').addEventListener('click', () => {
      const customPresets = state.settings.customPresets;
      const defaults = defaultSettings();
      state.settings = Object.assign({}, defaults, { customPresets });
      state.activePresetId = findMatchingPreset()?.id || null;
      applyTheme(state.settings.themeId, false);
      engine.applySnapshot(state.settings);
      engine.setVolume(state.settings.volume);
      engine.setEnabled(state.settings.enabled);
      state.muted = false;
      syncAllControls();
      if (state.currentIndex >= 0) renderPlaylist();
      updateTransportButtons();
      updateSystemUI();
      saveSettingsNow();
      setOpen(false);
      toast('All settings reset');
    });
  }

  // ------------------------------------------------------------------------
  // Mode tabs
  // ------------------------------------------------------------------------
  function setMode(mode) {
    if (mode !== 'player' && mode !== 'system') return;
    if (state.mode === mode) return;
    state.mode = mode;
    for (const tab of $$('.mode-tab')) {
      tab.classList.toggle('active', tab.dataset.mode === mode);
    }
    $('#view-player').classList.toggle('active', mode === 'player');
    $('#view-system').classList.toggle('active', mode === 'system');

    if (mode === 'system') {
      if (state.playing) audio.pause();
      refreshSystemInfo({ force: true });
    } else if (state.captureActive || state.captureBusy) {
      stopSystemCapture();
    }
    saveSettingsDebounced();
  }

  function bindTabs() {
    for (const tab of $$('.mode-tab')) {
      tab.addEventListener('click', () => setMode(tab.dataset.mode));
    }
  }

  // ------------------------------------------------------------------------
  // Player
  // ------------------------------------------------------------------------
  function parseTrack(info) {
    const name = info.name || 'Unknown';
    const dot = name.lastIndexOf('.');
    const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
    const base = dot > 0 ? name.slice(0, dot) : name;
    let artist = '';
    let title = base;
    const dash = base.indexOf(' - ');
    if (dash > 0) {
      artist = base.slice(0, dash).trim();
      title = base.slice(dash + 3).trim();
    }
    return {
      id: state.nextTrackId++,
      path: info.path,
      url: info.url,
      name,
      ext,
      title: title || base || name,
      artist: artist || 'Unknown artist',
    };
  }

  function ensureMediaConnected() {
    if (mediaConnected) return;
    engine.connectMediaElement(audio);
    mediaConnected = true;
  }

  function addRawTracks(rawTracks, options = {}) {
    if (!Array.isArray(rawTracks) || !rawTracks.length) return 0;
    const existing = new Set(state.tracks.map((t) => t.path));
    const added = [];
    for (const raw of rawTracks) {
      if (!raw || !raw.path || existing.has(raw.path)) continue;
      existing.add(raw.path);
      added.push(parseTrack(raw));
    }
    if (!added.length) {
      if (!options.silent) toast('Those files are already in your queue');
      return 0;
    }
    const wasEmpty = state.tracks.length === 0;
    state.tracks.push(...added);
    renderPlaylist();
    if (wasEmpty && state.mode === 'player') {
      loadTrack(0, { autoplay: options.autoplay !== false });
    }
    if (!options.silent) {
      toast(`${added.length} track${added.length === 1 ? '' : 's'} added`, 'success');
    }
    return added.length;
  }

  async function openFiles() {
    try {
      const tracks = await api.files.open();
      if (tracks && tracks.length) addRawTracks(tracks);
    } catch (err) {
      toast('Could not open files', 'error');
    }
  }

  function updateNowPlaying(track) {
    if (track) {
      $('#track-title').textContent = track.title;
      $('#track-artist').textContent = track.artist;
      $('#track-title').title = track.title;
      $('#track-artist').title = track.artist;
    } else {
      $('#track-title').textContent = 'Nothing playing';
      $('#track-artist').textContent = 'Add music from your computer to begin';
      $('#track-title').removeAttribute('title');
      $('#track-artist').removeAttribute('title');
    }
  }

  function loadTrack(index, options = {}) {
    if (index < 0 || index >= state.tracks.length) return;
    state.currentIndex = index;
    const track = state.tracks[index];
    audio.src = track.url;
    audio.load();
    updateNowPlaying(track);
    updateSeekUI(0, 0);
    $('#seek').value = '0';
    setRangeFill($('#seek'), 0, 0, 1000);
    syncPlaybackUI();
    renderPlaylist();
    if (options.autoplay) playCurrent();
  }

  async function playCurrent() {
    if (state.currentIndex < 0) {
      if (state.tracks.length) {
        loadTrack(0, { autoplay: true });
      } else {
        openFiles();
      }
      return;
    }
    ensureMediaConnected();
    try {
      await engine.resume();
      await audio.play();
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      const name = state.tracks[state.currentIndex]?.title || 'track';
      toast(`Could not play "${name}": ${err.message || 'unsupported format'}`, 'error', 3600);
    }
  }

  function togglePlay() {
    if (state.currentIndex < 0) {
      if (state.tracks.length) loadTrack(0, { autoplay: true });
      else openFiles();
      return;
    }
    if (audio.paused) playCurrent();
    else audio.pause();
  }

  function stopPlayback() {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    state.currentIndex = -1;
    state.playing = false;
    updateNowPlaying(null);
  }

  function nextTrack(auto = false) {
    const count = state.tracks.length;
    if (!count) return;
    if (auto && state.settings.repeat === 'one') {
      audio.currentTime = 0;
      playCurrent();
      return;
    }
    let next;
    if (state.settings.shuffle && count > 1) {
      do {
        next = Math.floor(Math.random() * count);
      } while (next === state.currentIndex);
    } else {
      next = state.currentIndex + 1;
    }
    if (next >= count) {
      if (auto && state.settings.repeat !== 'all') {
        audio.pause();
        audio.currentTime = 0;
        return;
      }
      next = 0;
    }
    if (next === state.currentIndex) {
      audio.currentTime = 0;
      playCurrent();
      return;
    }
    loadTrack(next, { autoplay: true });
  }

  function prevTrack() {
    const count = state.tracks.length;
    if (!count) return;
    if (audio.currentTime > 3 && state.currentIndex >= 0) {
      audio.currentTime = 0;
      return;
    }
    let prev;
    if (state.settings.shuffle && count > 1) {
      do {
        prev = Math.floor(Math.random() * count);
      } while (prev === state.currentIndex);
    } else {
      prev = state.currentIndex - 1;
      if (prev < 0) prev = count - 1;
    }
    loadTrack(prev, { autoplay: true });
  }

  function formatTimeUI() {
    const duration = audio.duration;
    const current = audio.currentTime || 0;
    $('#time-current').textContent = formatTime(current);
    $('#time-total').textContent = formatTime(duration);
    if (!state.seekDragging) {
      const value = Number.isFinite(duration) && duration > 0 ? Math.round((current / duration) * 1000) : 0;
      $('#seek').value = String(value);
      setRangeFill($('#seek'), value, 0, 1000);
    }
  }

  function updateSeekUI(current, duration) {
    $('#time-current').textContent = formatTime(current);
    $('#time-total').textContent = formatTime(duration);
  }

  function updateTransportButtons() {
    const shuffleBtn = $('#btn-shuffle');
    shuffleBtn.classList.toggle('active', state.settings.shuffle);
    shuffleBtn.setAttribute('aria-pressed', state.settings.shuffle ? 'true' : 'false');

    const repeatBtn = $('#btn-repeat');
    const repeatMode = state.settings.repeat;
    repeatBtn.classList.toggle('active', repeatMode !== 'off');
    repeatBtn.setAttribute('aria-pressed', repeatMode !== 'off' ? 'true' : 'false');
    $('#repeat-badge').hidden = repeatMode !== 'one';
    repeatBtn.title =
      repeatMode === 'one' ? 'Repeat: this track (R)' : repeatMode === 'all' ? 'Repeat: all tracks (R)' : 'Repeat: off (R)';
  }

  function syncPlaybackUI() {
    const hasTrack = state.currentIndex >= 0 && state.currentIndex < state.tracks.length;
    const playing = hasTrack && state.playing;
    $('#btn-play').innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
    $('#btn-play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    $('#track-art').classList.toggle('playing', playing);

    const badge = $('#viz-status');
    badge.classList.toggle('live', playing);
    badge.textContent = playing ? 'PLAYING' : hasTrack ? 'PAUSED' : 'READY';

    $('#viz-empty').classList.toggle('hidden', hasTrack);
  }

  function updateVolumeUI() {
    const input = $('#volume');
    const percent = Math.round(state.settings.volume * 100);
    if (Number(input.value) !== percent) input.value = String(percent);
    const effective = state.muted ? 0 : percent;
    setRangeFill(input, effective, 0, 100);
    $('#volume-val').textContent = String(effective);
    $('#btn-mute').innerHTML = state.muted || percent === 0 ? ICON_VOLUME_MUTED : ICON_VOLUME;
    $('#btn-mute').title = state.muted ? 'Unmute (M)' : 'Mute (M)';
  }

  function setVolumeFromUser(percent) {
    const value = clamp(Number(percent), 0, 100);
    state.settings.volume = value / 100;
    if (state.muted && value > 0) state.muted = false;
    engine.setVolume(state.settings.volume);
    updateVolumeUI();
    saveSettingsDebounced();
  }

  function toggleMute() {
    if (state.settings.volume <= 0) return;
    state.muted = !state.muted;
    engine.setVolume(state.muted ? 0 : state.settings.volume);
    updateVolumeUI();
  }

  function toggleShuffle() {
    state.settings.shuffle = !state.settings.shuffle;
    updateTransportButtons();
    saveSettingsDebounced();
    toast(state.settings.shuffle ? 'Shuffle on' : 'Shuffle off');
  }

  function cycleRepeat() {
    const order = ['off', 'all', 'one'];
    const next = order[(order.indexOf(state.settings.repeat) + 1) % order.length];
    state.settings.repeat = next;
    updateTransportButtons();
    saveSettingsDebounced();
    toast(next === 'one' ? 'Repeat this track' : next === 'all' ? 'Repeat all tracks' : 'Repeat off');
  }

  function bindPlayer() {
    $('#btn-play').addEventListener('click', togglePlay);
    $('#btn-prev').addEventListener('click', prevTrack);
    $('#btn-next').addEventListener('click', () => nextTrack(false));
    $('#btn-shuffle').addEventListener('click', toggleShuffle);
    $('#btn-repeat').addEventListener('click', cycleRepeat);

    const seek = $('#seek');
    const seekTo = () => {
      const duration = audio.duration;
      const value = Number(seek.value);
      setRangeFill(seek, value, 0, 1000);
      if (Number.isFinite(duration) && duration > 0) {
        const time = (value / 1000) * duration;
        audio.currentTime = time;
        $('#time-current').textContent = formatTime(time);
      }
    };
    seek.addEventListener('pointerdown', () => {
      state.seekDragging = true;
    });
    window.addEventListener('pointerup', () => {
      if (state.seekDragging) {
        state.seekDragging = false;
        formatTimeUI();
      }
    });
    seek.addEventListener('input', seekTo);
    seek.addEventListener('change', () => {
      state.seekDragging = false;
    });

    const volume = $('#volume');
    volume.addEventListener('input', () => setVolumeFromUser(volume.value));
    volume.addEventListener('wheel', (event) => {
      event.preventDefault();
      setVolumeFromUser(Number(volume.value) + (event.deltaY < 0 ? 5 : -5));
    }, { passive: false });
    $('#btn-mute').addEventListener('click', toggleMute);

    $('#add-files-btn').addEventListener('click', openFiles);
    $('#clear-playlist-btn').addEventListener('click', () => {
      if (!state.tracks.length) return;
      stopPlayback();
      state.tracks = [];
      renderPlaylist();
      syncPlaybackUI();
      toast('Queue cleared');
    });

    audio.addEventListener('play', () => {
      state.playing = true;
      syncPlaybackUI();
      renderPlaylist();
    });
    audio.addEventListener('pause', () => {
      state.playing = false;
      syncPlaybackUI();
      renderPlaylist();
    });
    audio.addEventListener('timeupdate', formatTimeUI);
    audio.addEventListener('durationchange', formatTimeUI);
    audio.addEventListener('loadedmetadata', formatTimeUI);
    audio.addEventListener('ended', () => nextTrack(true));
    audio.addEventListener('error', () => {
      if (state.currentIndex < 0 || !audio.getAttribute('src')) return;
      const track = state.tracks[state.currentIndex];
      state.playing = false;
      syncPlaybackUI();
      renderPlaylist();
      if (track) toast(`Couldn't play "${track.title}" — unsupported or missing file`, 'error', 3600);
    });
  }

  function renderPlaylist() {
    const list = $('#track-list');
    const body = $('#playlist-body');
    const scrollTop = body.scrollTop;
    const count = state.tracks.length;

    $('#playlist-count').textContent = `${count} track${count === 1 ? '' : 's'}`;
    $('#playlist-empty').hidden = count > 0;
    $('#clear-playlist-btn').style.visibility = count ? 'visible' : 'hidden';

    if (!count) {
      list.innerHTML = '';
      return;
    }

    let html = '';
    state.tracks.forEach((track, index) => {
      const isCurrent = index === state.currentIndex;
      const cls = ['track-item'];
      if (isCurrent) {
        cls.push('active');
        if (!state.playing) cls.push('paused');
      }
      const num = isCurrent
        ? '<span class="eq-bars"><i></i><i></i><i></i></span>'
        : String(index + 1).padStart(2, '0');
      html += `
        <li class="${cls.join(' ')}" data-index="${index}" title="${escapeHtml(track.title)}">
          <span class="track-num">${num}</span>
          <span class="track-info">
            <span class="track-name">${escapeHtml(track.title)}</span>
            <span class="track-sub">${escapeHtml(track.artist)}</span>
          </span>
          ${track.ext ? `<span class="track-ext">${escapeHtml(track.ext)}</span>` : '<span></span>'}
          <button class="track-remove" type="button" title="Remove from queue" aria-label="Remove ${escapeHtml(track.title)}">${ICON_TRASH}</button>
        </li>`;
    });
    list.innerHTML = html;
    body.scrollTop = scrollTop;

    const activeEl = list.querySelector('.track-item.active');
    if (activeEl && !state.seekDragging) {
      const elTop = activeEl.offsetTop;
      const elBottom = elTop + activeEl.offsetHeight;
      if (elTop < body.scrollTop + 4 || elBottom > body.scrollTop + body.clientHeight - 4) {
        body.scrollTop = Math.max(0, elTop - body.clientHeight / 2 + activeEl.offsetHeight / 2);
      }
    }
  }

  function removeTrack(index) {
    if (index < 0 || index >= state.tracks.length) return;
    const wasCurrent = index === state.currentIndex;
    const wasPlaying = state.playing;

    state.tracks.splice(index, 1);

    if (wasCurrent) {
      state.playing = false;
      if (!state.tracks.length) {
        stopPlayback();
        renderPlaylist();
        syncPlaybackUI();
        return;
      }
      const nextIndex = Math.min(index, state.tracks.length - 1);
      loadTrack(nextIndex, { autoplay: wasPlaying });
      return;
    }
    if (index < state.currentIndex) state.currentIndex -= 1;
    renderPlaylist();
  }

  function bindPlaylist() {
    $('#track-list').addEventListener('click', (event) => {
      const item = event.target.closest('.track-item');
      if (!item) return;
      const index = Number(item.dataset.index);
      if (event.target.closest('.track-remove')) {
        event.stopPropagation();
        removeTrack(index);
        return;
      }
      if (index === state.currentIndex) {
        togglePlay();
      } else {
        loadTrack(index, { autoplay: true });
      }
    });
  }

  // ------------------------------------------------------------------------
  // Drag & drop
  // ------------------------------------------------------------------------
  function bindDragAndDrop() {
    let depth = 0;
    const overlay = $('#drop-overlay');
    const hasFiles = (event) =>
      event.dataTransfer && Array.from(event.dataTransfer.types || []).includes('Files');

    window.addEventListener('dragenter', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth += 1;
      overlay.hidden = false;
    });
    window.addEventListener('dragover', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    });
    window.addEventListener('dragleave', (event) => {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) overlay.hidden = true;
    });
    window.addEventListener('drop', async (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      overlay.hidden = true;
      const files = Array.from(event.dataTransfer.files || []);
      if (!files.length) return;
      const paths = [];
      for (const file of files) {
        const p = api.files.getPathForFile(file);
        if (p) paths.push(p);
      }
      if (!paths.length) {
        toast('Could not read the dropped files', 'error');
        return;
      }
      try {
        const tracks = await api.files.tracksFromPaths(paths);
        if (tracks && tracks.length) addRawTracks(tracks);
        else toast('No supported audio files found', 'error');
      } catch (err) {
        toast('Could not add the dropped files', 'error');
      }
    });
  }

  // ------------------------------------------------------------------------
  // System audio (routed through the VB-CABLE virtual audio device)
  // ------------------------------------------------------------------------
  const VB_CABLE_URL = 'https://vb-audio.com/Cable/';

  class CaptureCancelled extends Error {
    constructor() {
      super('Capture start cancelled');
      this.name = 'CaptureCancelled';
    }
  }

  function normalizeDeviceLabel(label) {
    return String(label || '').replace(/^(Default|Communications)\s*-\s*/i, '').trim();
  }

  function expectedCableOutputName(cableName) {
    return String(cableName || '').replace(/\bInput\b/i, 'Output');
  }

  function pickCaptureDevice(devices, cableName) {
    // Ignore Chromium's "default"/"communications" aliases: they depend on the
    // Windows default capture device, so capture the physical cable endpoint.
    const inputs = devices.filter(
      (d) =>
        d.kind === 'audioinput' &&
        d.deviceId &&
        d.deviceId !== 'default' &&
        d.deviceId !== 'communications'
    );
    const expected = expectedCableOutputName(cableName).toLowerCase();
    const exact = inputs.find((d) => normalizeDeviceLabel(d.label).toLowerCase() === expected);
    if (exact) return exact;
    return (
      inputs.find((d) => {
        const label = normalizeDeviceLabel(d.label);
        return (
          /(?:CABLE(?:-[A-D])?|VoiceMeeter(?: Aux)?|Hi-Fi Cable)\s+Output\b/i.test(label) &&
          !/16ch/i.test(label)
        );
      }) || null
    );
  }

  function pickOutputDevice(devices, restore, cableName) {
    const outputs = devices.filter((d) => d.kind === 'audiooutput');
    const cableLabel = normalizeDeviceLabel(cableName).toLowerCase();
    const isCable = (label) => {
      const norm = normalizeDeviceLabel(label);
      return (
        /(?:CABLE(?:-[A-D])?|VoiceMeeter(?: Aux)?|Hi-Fi Cable)\s+(?:Input|Output|In)\b/i.test(norm) ||
        /16ch/i.test(norm) ||
        norm.toLowerCase() === cableLabel
      );
    };
    const physical = outputs.filter(
      (d) =>
        d.deviceId &&
        d.deviceId !== 'default' &&
        d.deviceId !== 'communications' &&
        !isCable(d.label)
    );
    if (restore && restore.name) {
      const byName = physical.find((d) => normalizeDeviceLabel(d.label) === restore.name);
      if (byName) return byName;
    }
    return (
      physical.find((d) => /Realtek|Speakers|Headphones|Earphones/i.test(d.label)) ||
      physical[0] ||
      null
    );
  }

  async function refreshSystemInfo(options = {}) {
    if (state.captureActive || state.captureBusy || state.captureStopping) return state.systemInfo;
    if (state.systemDetecting && !options.force) return state.systemInfo;
    state.systemDetecting = true;
    updateSystemUI();
    try {
      const info = await api.system.detect();
      if (!state.captureActive && !state.captureBusy && !state.captureStopping) {
        state.systemInfo = info;
        state.systemError =
          info && info.ok === false ? info.error || 'Could not query Windows audio devices.' : null;
      }
    } catch (err) {
      if (!state.captureActive && !state.captureBusy && !state.captureStopping) {
        state.systemInfo = null;
        state.systemError = (err && err.message) || 'Could not query Windows audio devices.';
      }
    } finally {
      state.systemDetecting = false;
      updateSystemUI();
    }
    return state.systemInfo;
  }

  function updateSystemPolling(shouldPoll) {
    if (shouldPoll) {
      if (systemPollTimer) return;
      systemPollTimer = setInterval(() => {
        if (state.mode !== 'system' || state.systemDetecting) return;
        if (state.captureActive || state.captureBusy || state.captureStopping) return;
        refreshSystemInfo({ force: true });
      }, 2500);
    } else if (systemPollTimer) {
      clearInterval(systemPollTimer);
      systemPollTimer = null;
    }
  }

  function updateSystemUI() {
    const orb = $('#system-orb');
    const status = $('#system-status');
    const statusText = $('#system-status-text');
    const toggle = $('#system-toggle-btn');
    const title = $('#system-title');
    const note = $('#system-note');
    const setup = $('#system-setup');
    const systemCard = document.querySelector('.system-card');
    const installBtn = $('#system-install-btn');
    const installStatus = $('#system-install-status');

    const info = state.systemInfo;
    const hasCable = Boolean(info && info.ok && info.cable);
    const active = state.captureActive;
    const busy = state.captureBusy;
    const stopping = state.captureStopping;
    const checking = state.systemDetecting && !info && !active && !busy && !stopping;
    const setupNeeded =
      !active && !busy && !stopping && !checking && Boolean(info && info.ok && !info.cable);
    updateSystemPolling(
      setupNeeded && state.mode === 'system' && !active && !busy && !stopping
    );

    if (hasCable && state.vbInstall && state.vbInstall.status !== 'idle') {
      state.vbInstall = { status: 'idle', stage: '', percent: 0, message: '' };
    }
    const vb = state.vbInstall || { status: 'idle', stage: '', percent: 0, message: '' };
    const vbWorking = vb.status === 'working';

    if (installBtn) {
      installBtn.disabled = vbWorking;
      if (vbWorking) {
        if (vb.stage === 'downloading') {
          installBtn.textContent = vb.percent ? `Downloading… ${vb.percent}%` : 'Downloading…';
        } else if (vb.stage === 'extracting') installBtn.textContent = 'Unpacking…';
        else if (vb.stage === 'verifying') installBtn.textContent = 'Verifying signature…';
        else installBtn.textContent = 'Opening installer…';
      } else if (vb.status === 'error') installBtn.textContent = 'Try again';
      else if (vb.status === 'launched') installBtn.textContent = 'Open installer again';
      else installBtn.textContent = 'Set up VB-CABLE';
    }
    if (installStatus) {
      let statusMessage = '';
      let tone = '';
      if (vbWorking) {
        if (vb.stage === 'downloading') {
          statusMessage = vb.percent
            ? `Downloading the official VB-CABLE package from vb-audio.com… ${vb.percent}%`
            : 'Downloading the official VB-CABLE package from vb-audio.com…';
        } else if (vb.stage === 'extracting') {
          statusMessage = 'Unpacking the VB-CABLE package…';
        } else if (vb.stage === 'verifying') {
          statusMessage = "Verifying VB-Audio's digital signature…";
        } else {
          statusMessage = 'Opening the VB-CABLE installer…';
        }
      } else if (vb.status === 'launched') {
        statusMessage =
          'The VB-CABLE installer is open. Click Install Driver there, then come back — PulseFX detects the cable automatically. Reboot only if Windows asks.';
        tone = 'ok';
      } else if (vb.status === 'error') {
        statusMessage = vb.message || 'Could not start the VB-CABLE setup.';
        tone = 'warn';
      }
      installStatus.hidden = !statusMessage;
      installStatus.textContent = statusMessage;
      installStatus.classList.toggle('warn', tone === 'warn');
      installStatus.classList.toggle('ok', tone === 'ok');
    }

    orb.classList.toggle('live', active);
    status.classList.toggle('live', active);
    status.classList.toggle('busy', (busy && !active) || stopping);
    status.classList.toggle(
      'warn',
      !active && !busy && !stopping && (Boolean(state.systemError) || setupNeeded)
    );

    if (stopping) statusText.textContent = 'Stopping…';
    else if (busy) statusText.textContent = 'Connecting…';
    else if (active) statusText.textContent = 'Live — enhancing system audio';
    else if (checking) statusText.textContent = 'Checking audio devices…';
    else if (state.systemError) {
      statusText.textContent = hasCable ? 'Could not start — see details below' : 'Audio device check failed';
    } else if (setupNeeded) statusText.textContent = 'Setup needed — VB-CABLE not found';
    else if (hasCable) statusText.textContent = 'Ready — not capturing';
    else statusText.textContent = 'Not capturing';

    toggle.classList.toggle('stop', active || stopping);
    toggle.hidden = setupNeeded;
    toggle.disabled = busy || checking || stopping || !hasCable;
    toggle.innerHTML = active
      ? `${ICON_POWER_STOP}<span id="system-toggle-label">Stop capturing</span>`
      : `${ICON_POWER_ON}<span id="system-toggle-label">Start system audio</span>`;

    if (setup) setup.hidden = !setupNeeded;
    if (systemCard) systemCard.classList.toggle('setup-mode', setupNeeded);
    title.textContent = 'Enhance everything on your PC';

    note.classList.remove('warn');
    if (stopping) {
      note.textContent = 'Disconnecting and restoring your Windows playback device…';
    } else if (active && state.systemRoute) {
      note.textContent = `Windows playback is routed through ${state.systemRoute.cableName}. Enhanced sound is going to ${state.systemRoute.outputLabel}. Stopping or closing PulseFX restores your default device.`;
    } else if (busy) {
      note.textContent = 'Switching Windows playback to the virtual cable and opening the enhanced output…';
    } else if (checking) {
      note.textContent = 'Looking for the VB-CABLE virtual audio device…';
    } else if (state.systemError) {
      note.textContent = state.systemError;
      note.classList.add('warn');
    } else if (hasCable) {
      let outName = 'your speakers';
      if (info.default && info.default.id !== info.cable.id) outName = info.default.name;
      else if (info.lastOutput && info.lastOutput.name) outName = info.lastOutput.name;
      else {
        const physical = (info.render || []).find(
          (d) => d.id !== info.cable.id && !/CABLE|VoiceMeeter|Hi-Fi Cable|16ch/i.test(d.name)
        );
        if (physical) outName = physical.name;
      }
      note.textContent = `Uses ${info.cable.name}. Starting switches Windows playback to the cable and plays enhanced audio on ${outName}; your default device is restored when you stop.`;
    } else if (setupNeeded) {
      // The setup card already explains the one-time VB-CABLE installation.
      note.textContent = '';
    } else {
      note.textContent = '';
    }
  }

  async function startSystemCapture() {
    if (state.captureBusy || state.captureActive || state.captureStopping) return;
    const attempt = ++state.captureAttempt;
    const cancelled = () => attempt !== state.captureAttempt;
    state.captureBusy = true;
    state.systemError = null;
    updateSystemUI();
    let stream = null;
    let activated = false;
    try {
      if (state.playing) audio.pause();
      await engine.resume();
      if (cancelled()) throw new CaptureCancelled();

      const activation = await api.system.activate();
      if (activation && activation.ok) activated = true;
      if (cancelled()) throw new CaptureCancelled();

      if (!activation || !activation.ok) {
        if (activation && activation.reason === 'no-cable') {
          state.captureBusy = false;
          state.systemInfo = null;
          state.systemError = null;
          updateSystemUI();
          refreshSystemInfo({ force: true });
          toast('Install VB-CABLE to enhance system audio', 'error', 3600);
          return;
        }
        throw new Error(
          (activation && (activation.error || activation.reason)) ||
            'Could not switch Windows playback to the virtual cable.'
        );
      }

      state.systemInfo = {
        ok: true,
        cable: activation.cable,
        default: activation.default,
        render: activation.render || (state.systemInfo && state.systemInfo.render) || [],
        lastOutput: activation.lastOutput || null,
      };

      const devices = await enumerateAudioDevices();
      if (cancelled()) throw new CaptureCancelled();

      const cableOut = pickCaptureDevice(devices, activation.cable.name);
      if (!cableOut) {
        throw new Error(
          'CABLE Output was not found. Make sure VB-CABLE is installed, then click Re-check (reboot if needed).'
        );
      }
      const speaker = pickOutputDevice(devices, activation.restore, activation.cable.name);
      if (!speaker) {
        throw new Error('No speakers or headphones were found to play the enhanced sound.');
      }

      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: { exact: cableOut.deviceId },
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: { ideal: 2 },
        },
      });
      if (cancelled()) throw new CaptureCancelled();

      for (const track of stream.getVideoTracks()) {
        track.stop();
        stream.removeTrack(track);
      }
      const audioTracks = stream.getAudioTracks();
      if (!audioTracks.length) throw new Error('Windows did not provide the CABLE Output audio stream.');

      const sink = await engine.setOutputDevice(speaker.deviceId);
      if (cancelled()) throw new CaptureCancelled();
      if (!sink) throw new Error('Could not route audio to your speakers or headphones.');

      state.captureStream = stream;
      state.captureActive = true;
      state.captureBusy = false;
      state.systemRoute = {
        cableName: activation.cable.name,
        captureLabel: audioTracks[0].label || cableOut.label || 'CABLE Output',
        outputLabel:
          normalizeDeviceLabel(speaker.label) ||
          (activation.restore && activation.restore.name) ||
          'your speakers',
        outputDeviceId: speaker.deviceId,
        sinkId: sink,
      };
      engine.connectStream(stream);

      audioTracks[0].addEventListener('ended', () => {
        if (state.captureStream === stream) stopSystemCapture(true);
      });

      updateSystemUI();
      toast(`System audio enhanced → ${state.systemRoute.outputLabel}`, 'success', 3200);
    } catch (err) {
      const wasCancelled = err instanceof CaptureCancelled || cancelled();
      if (state.captureStream === stream || state.captureActive) {
        engine.disconnectStream();
        state.captureStream = null;
        state.captureActive = false;
      }
      if (stream) {
        for (const track of stream.getTracks()) {
          try {
            track.stop();
          } catch (_) {
            /* already stopped */
          }
        }
      }
      state.systemRoute = null;
      if (activated) {
        try {
          await api.system.deactivate();
        } catch (_) {
          /* ignore */
        }
        try {
          await engine.setOutputDevice('default');
        } catch (_) {
          /* ignore */
        }
      }
      state.captureBusy = false;
      if (!wasCancelled) {
        state.systemError = (err && err.message) || 'Could not start system audio enhancement.';
      }
      try {
        const fresh = await api.system.detect();
        if (!state.captureActive) state.systemInfo = fresh;
      } catch (_) {
        /* keep previous info */
      }
      updateSystemUI();
      if (!wasCancelled) {
        toast(`System audio: ${state.systemError}`, 'error', 4400);
      }
    }
  }

  async function stopSystemCapture(silent = false) {
    if (state.captureBusy) {
      // Cancel an in-flight start; its rollback will restore everything.
      state.captureAttempt += 1;
      return;
    }
    if (state.captureStopping) return;
    const wasActive = state.captureActive;
    const stream = state.captureStream;
    if (!wasActive && !stream) {
      if (state.mode === 'system') refreshSystemInfo({ force: true });
      return;
    }
    state.captureStream = null;
    state.captureActive = false;
    state.captureBusy = false;
    state.captureStopping = true;
    state.systemRoute = null;
    state.systemError = null;
    engine.disconnectStream();
    if (stream) {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch (_) {
          /* already stopped */
        }
      }
    }
    updateSystemUI();

    let result = null;
    try {
      try {
        result = await api.system.deactivate();
      } catch (err) {
        result = {
          ok: false,
          error: (err && err.message) || 'Could not restore the default playback device.',
        };
      }
      try {
        await engine.setOutputDevice('default');
      } catch (_) {
        /* ignore */
      }
      try {
        const info = await api.system.detect();
        state.systemInfo = info;
      } catch (_) {
        /* keep previous info */
      }
      if (result && result.ok === false && result.error) {
        state.systemError = result.error;
        toast(`System audio: ${result.error}`, 'error', 4400);
      } else if (!silent && wasActive) {
        toast('System audio stopped — playback restored', 'success', 2400);
      }
    } finally {
      state.captureStopping = false;
      updateSystemUI();
    }
  }

  async function enumerateAudioDevices() {
    try {
      return await navigator.mediaDevices.enumerateDevices();
    } catch (_) {
      return [];
    }
  }

  async function runVbCableSetup() {
    if (state.vbInstall && state.vbInstall.status === 'working') return;
    state.vbInstall = { status: 'working', stage: 'downloading', percent: 0, message: '' };
    updateSystemUI();
    try {
      const res = await api.system.installVbCable();
      if (res && res.ok) {
        state.vbInstall = { status: 'launched', stage: 'launched', percent: 100, message: '' };
        toast('VB-CABLE installer opened — click Install Driver, then return here', 'success', 5600);
      } else {
        const message = (res && res.error) || 'Could not start the VB-CABLE setup.';
        state.vbInstall = { status: 'error', stage: '', percent: 0, message };
        toast(`VB-CABLE setup: ${message}`, 'error', 5200);
      }
    } catch (err) {
      const message = (err && err.message) || 'Could not start the VB-CABLE setup.';
      state.vbInstall = { status: 'error', stage: '', percent: 0, message };
      toast(`VB-CABLE setup: ${message}`, 'error', 5200);
    }
    updateSystemUI();
  }

  function bindSystemView() {
    $('#system-toggle-btn').addEventListener('click', () => {
      if (state.captureBusy || state.captureStopping) return;
      if (state.captureActive) stopSystemCapture();
      else startSystemCapture();
    });
    const installBtn = $('#system-install-btn');
    if (installBtn) {
      installBtn.addEventListener('click', () => runVbCableSetup());
    }
    const manualBtn = $('#system-manual-btn');
    if (manualBtn) {
      manualBtn.addEventListener('click', async () => {
        try {
          const ok = await api.app.openExternal(VB_CABLE_URL);
          if (!ok) toast('Could not open the VB-CABLE website', 'error');
        } catch (_) {
          toast('Could not open the VB-CABLE website', 'error');
        }
      });
    }
    if (api.system.onVbInstallProgress) {
      api.system.onVbInstallProgress((progress) => {
        if (!progress || !state.vbInstall || state.vbInstall.status !== 'working') return;
        const nextStage = progress.stage || state.vbInstall.stage;
        const nextPercent =
          typeof progress.percent === 'number' ? progress.percent : state.vbInstall.percent;
        if (nextStage === state.vbInstall.stage && nextPercent === state.vbInstall.percent) return;
        state.vbInstall.stage = nextStage;
        state.vbInstall.percent = nextPercent;
        updateSystemUI();
      });
    }
    const recheckBtn = $('#system-recheck-btn');
    if (recheckBtn) {
      recheckBtn.addEventListener('click', () => refreshSystemInfo({ force: true }));
    }
    window.addEventListener('focus', () => {
      if (state.mode === 'system') refreshSystemInfo();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.mode === 'system') refreshSystemInfo();
    });
  }

  // ------------------------------------------------------------------------
  // Keyboard shortcuts
  // ------------------------------------------------------------------------
  function isTypingTarget(target) {
    if (!target || !(target instanceof Element)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  function seekBy(delta) {
    if (state.currentIndex < 0) return;
    const duration = audio.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    audio.currentTime = clamp((audio.currentTime || 0) + delta, 0, duration);
    formatTimeUI();
  }

  function bindKeyboard() {
    document.addEventListener('keydown', (event) => {
      const modalOpen = !$('#modal-backdrop').hidden;
      if (modalOpen) {
        if (event.key === 'Escape') {
          event.preventDefault();
          closeSavePresetModal();
        } else if (event.key === 'Enter' && document.activeElement === $('#preset-name-input')) {
          event.preventDefault();
          confirmSavePreset();
        }
        return;
      }

      if (event.key === 'Escape') {
        const popover = $('#theme-popover');
        if (!popover.hidden) {
          popover.hidden = true;
          $('#theme-btn').setAttribute('aria-expanded', 'false');
        }
        return;
      }

      const target = event.target instanceof Element ? event.target : null;
      const isRange = Boolean(target && target.tagName === 'INPUT' && target.type === 'range');
      const isTextInput = isTypingTarget(target) && !isRange;

      if (event.ctrlKey && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        openFiles();
        return;
      }
      if (isTextInput) return;

      if (event.ctrlKey && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
        event.preventDefault();
        if (state.mode === 'player') {
          if (event.key === 'ArrowRight') nextTrack(false);
          else prevTrack();
        }
        return;
      }

      // Let a focused slider keep its native arrow-key handling.
      if (isRange && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
        return;
      }

      switch (event.code) {
        case 'Space':
          if (state.mode === 'player') {
            event.preventDefault();
            togglePlay();
          }
          break;
        case 'ArrowRight':
          if (state.mode === 'player') {
            event.preventDefault();
            seekBy(5);
          }
          break;
        case 'ArrowLeft':
          if (state.mode === 'player') {
            event.preventDefault();
            seekBy(-5);
          }
          break;
        case 'ArrowUp':
          event.preventDefault();
          setVolumeFromUser(Math.round(state.settings.volume * 100) + 5);
          break;
        case 'ArrowDown':
          event.preventDefault();
          setVolumeFromUser(Math.round(state.settings.volume * 100) - 5);
          break;
        case 'KeyB':
          event.preventDefault();
          engine.resume();
          setEnabled(!state.settings.enabled);
          break;
        case 'KeyM':
          event.preventDefault();
          toggleMute();
          break;
        case 'KeyS':
          if (!event.ctrlKey) {
            event.preventDefault();
            toggleShuffle();
          }
          break;
        case 'KeyR':
          if (!event.ctrlKey) {
            event.preventDefault();
            cycleRepeat();
          }
          break;
        default:
          break;
      }
    });
  }

  // ------------------------------------------------------------------------
  // Window controls
  // ------------------------------------------------------------------------
  function bindWindowControls() {
    $('#win-min').addEventListener('click', () => api.window.minimize());
    $('#win-max').addEventListener('click', () => api.window.toggleMaximize());
    $('#win-close').addEventListener('click', () => api.window.close());

    const maxBtn = $('#win-max');
    const applyMaximized = (maximized) => {
      maxBtn.innerHTML = maximized ? ICON_WIN_RESTORE : ICON_WIN_MAX;
      maxBtn.title = maximized ? 'Restore down' : 'Maximize';
      maxBtn.setAttribute('aria-label', maxBtn.title);
    };
    api.window.onMaximizedChange(applyMaximized);
    api.window
      .isMaximized()
      .then(applyMaximized)
      .catch(() => {});
  }

  // ------------------------------------------------------------------------
  // Visualizer
  // ------------------------------------------------------------------------
  const viz = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    dpr: 1,
    bars: 56,
    levels: new Float32Array(56),
    peaks: new Float32Array(56),
  };

  function resizeVisualizer() {
    const canvas = viz.canvas;
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    viz.width = rect.width;
    viz.height = rect.height;
    viz.dpr = dpr;
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));

    const bars = clamp(Math.floor(rect.width / 13), 28, 72);
    if (bars !== viz.bars) {
      viz.bars = bars;
      viz.levels = new Float32Array(bars);
      viz.peaks = new Float32Array(bars);
    }
  }

  function drawVisualizer() {
    requestAnimationFrame(drawVisualizer);
    const g = viz.ctx;
    if (!g || !viz.width || !viz.height) return;
    if (document.hidden) return;

    g.setTransform(viz.dpr, 0, 0, viz.dpr, 0, 0);
    g.clearRect(0, 0, viz.width, viz.height);

    const width = viz.width;
    const height = viz.height;
    const bars = viz.bars;
    const padX = 18;
    const padTop = 46;
    const padBottom = 18;
    const baseY = height - padBottom;
    const maxBarH = Math.max(24, baseY - padTop);
    const usable = width - padX * 2;
    const step = usable / bars;
    const barW = Math.max(2.5, Math.min(9, step * 0.56));

    const spectrum = engine.ctx ? engine.getSpectrum() : null;
    const sampleRate = engine.ctx ? engine.ctx.sampleRate : 48000;
    const binHz = sampleRate / 2 / (spectrum ? spectrum.length : 1024);

    const accent = theme.accent;
    const accent2 = theme.accent2;

    // Baseline
    g.fillStyle = 'rgba(255, 255, 255, 0.055)';
    g.fillRect(padX, baseY + 0.5, usable, 1);

    const barsPath = new Path2D();
    const reflPath = new Path2D();
    const peaksPath = new Path2D();

    for (let i = 0; i < bars; i++) {
      const t0 = i / bars;
      const t1 = (i + 1) / bars;
      const f0 = 32 * Math.pow(15000 / 32, t0);
      const f1 = 32 * Math.pow(15000 / 32, t1);
      let target = 0;
      if (spectrum) {
        const b0 = clamp(Math.floor(f0 / binHz), 0, spectrum.length - 1);
        const b1 = clamp(Math.ceil(f1 / binHz), b0 + 1, spectrum.length);
        let sum = 0;
        let weight = 0;
        for (let b = b0; b < b1; b++) {
          // Gentle tilt so high frequencies still animate visibly.
          const tilt = 1 + (b / spectrum.length) * 0.9;
          sum += (spectrum[b] / 255) * tilt;
          weight += tilt;
        }
        const avg = weight ? sum / weight : 0;
        target = clamp(Math.pow(avg, 1.45) * 1.15, 0, 1);
      }

      const prev = viz.levels[i];
      const next = target > prev ? prev + (target - prev) * 0.5 : prev + (target - prev) * 0.14;
      viz.levels[i] = next;

      let peak = viz.peaks[i];
      peak = Math.max(next, peak - 0.012);
      viz.peaks[i] = peak;

      const level = next;
      const h = Math.max(2.5, level * maxBarH);
      const x = padX + i * step + (step - barW) / 2;
      const y = baseY - h;
      const r = Math.min(barW / 2, h / 2);

      barsPath.roundRect(x, y, barW, h, r);

      // Subtle reflection below the baseline.
      const rh = Math.min(20, h * 0.35);
      reflPath.roundRect(x, baseY + 2, barW, rh, Math.min(barW / 2, rh / 2));

      if (peak > 0.04) {
        const py = baseY - Math.max(2.5, peak * maxBarH) - 4;
        peaksPath.roundRect(x, py, barW, 2, 1);
      }
    }

    // Reflections
    const reflGrad = g.createLinearGradient(0, baseY, 0, baseY + 22);
    reflGrad.addColorStop(0, rgba(accent2, 0.22));
    reflGrad.addColorStop(1, rgba(accent2, 0));
    g.fillStyle = reflGrad;
    g.fill(reflPath);

    // Bars with a soft glow
    const barGrad = g.createLinearGradient(0, baseY, 0, padTop);
    barGrad.addColorStop(0, accent);
    barGrad.addColorStop(0.55, accent2);
    barGrad.addColorStop(1, '#ffffff');
    g.save();
    g.shadowColor = rgba(accent, 0.45);
    g.shadowBlur = 14;
    g.fillStyle = barGrad;
    g.fill(barsPath);
    g.restore();

    // Peak caps
    g.fillStyle = 'rgba(255, 255, 255, 0.72)';
    g.fill(peaksPath);
  }

  // ------------------------------------------------------------------------
  // Sync everything
  // ------------------------------------------------------------------------
  function syncAllControls() {
    syncEqUI();
    syncEffectUI();
    updatePresetUI();
    updateEffectToggleUI();
    updateVolumeUI();
    updateTransportButtons();
    updateNowPlaying(
      state.currentIndex >= 0 && state.tracks[state.currentIndex] ? state.tracks[state.currentIndex] : null
    );
    syncPlaybackUI();
  }

  // ------------------------------------------------------------------------
  // Init
  // ------------------------------------------------------------------------
  async function init() {
    audio = $('#audio');
    viz.canvas = $('#visualizer');
    viz.ctx = viz.canvas.getContext('2d');

    let boot = null;
    try {
      boot = await api.app.getBootstrap();
    } catch (err) {
      console.error('bootstrap failed', err);
    }
    state.boot = boot || {
      name: 'PulseFX',
      version: '1.0.0',
      platform: 'unknown',
      systemRouting: 'vb-cable',
      store: {},
    };

    state.settings = sanitizeSettings(state.boot.store);
    state.mode = state.settings.mode;

    $('#app-version').textContent = `${state.boot.name || 'PulseFX'} v${state.boot.version || '1.0.0'}`;

    // Build dynamic UI
    buildThemeUI();
    buildEqUI();
    buildEffectsUI();
    renderPresets();

    // Bind events
    bindWindowControls();
    bindTabs();
    bindPresets();
    bindEqActions();
    bindEffectActions();
    bindEffectToggle();
    bindPlayer();
    bindPlaylist();
    bindDragAndDrop();
    bindKeyboard();
    bindPopover();
    bindSystemView();

    // Modal wiring
    $('#modal-cancel').addEventListener('click', closeSavePresetModal);
    $('#modal-save').addEventListener('click', confirmSavePreset);
    $('#modal-backdrop').addEventListener('pointerdown', (event) => {
      if (event.target === $('#modal-backdrop')) closeSavePresetModal();
    });

    // Apply saved settings to engine + UI
    state.activePresetId = findMatchingPreset()?.id || null;
    applyTheme(state.settings.themeId, false);
    engine.applySnapshot(state.settings, true);
    engine.setVolume(state.settings.volume, true);
    engine.setEnabled(state.settings.enabled, true);

    for (const tab of $$('.mode-tab')) {
      tab.classList.toggle('active', tab.dataset.mode === state.mode);
    }
    $('#view-player').classList.toggle('active', state.mode === 'player');
    $('#view-system').classList.toggle('active', state.mode === 'system');

    syncAllControls();
    updateSystemUI();
    renderPlaylist();
    if (state.mode === 'system') refreshSystemInfo({ force: true });

    // Visualizer
    resizeVisualizer();
    if (window.ResizeObserver) {
      new ResizeObserver(resizeVisualizer).observe(viz.canvas.parentElement);
    }
    window.addEventListener('resize', resizeVisualizer);
    requestAnimationFrame(drawVisualizer);

    // Flush settings on unload
    window.addEventListener('beforeunload', () => {
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
        api.app.saveSettings(serializeSettings());
      }
    });

    // Debug / smoke-test hooks
    window.__pulsefxSmoke = async () => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const clickPreset = (id) => {
        const el = $(`.preset-item[data-preset-id="${id}"]`);
        if (el) el.click();
      };
      const before = {
        activePreset: state.activePresetId,
        eq: state.settings.eq.slice(),
      };
      clickPreset('movies');
      const afterPresetClick = {
        activePreset: state.activePresetId,
        domActive: $('.preset-item.active')?.dataset.presetId || null,
        eq: state.settings.eq.slice(),
        effects: Object.assign({}, state.settings.effects),
        vizPreset: $('#viz-preset').textContent,
      };

      engine.init();
      engine.applySnapshot(state.settings, true);
      await engine.resume();
      await wait(140);
      const engineState = engine.getDebugState();

      // Exercise bypass through the real button.
      $('#effect-toggle').click();
      await wait(180);
      const bypassed = {
        enabled: state.settings.enabled,
        dry: Math.round(engine.getDebugState().dry * 100) / 100,
        wet: Math.round(engine.getDebugState().wet * 100) / 100,
      };
      $('#effect-toggle').click();
      await wait(180);
      const restored = {
        enabled: state.settings.enabled,
        dry: Math.round(engine.getDebugState().dry * 100) / 100,
        wet: Math.round(engine.getDebugState().wet * 100) / 100,
      };

      // Exercise an EQ tweak: the active preset should switch to another match or Custom.
      const customPresetCount = state.settings.customPresets.length;

      const doc = document.documentElement;
      const overflow = {
        docScrollW: doc.scrollWidth,
        docClientW: doc.clientWidth,
        docScrollH: doc.scrollHeight,
        docClientH: doc.clientHeight,
        bodyOverflowX: doc.scrollWidth > window.innerWidth,
        bodyOverflowY: doc.scrollHeight > window.innerHeight,
      };

      return {
        version: state.boot.version,
        platform: state.boot.platform,
        systemRouting: state.boot.systemRouting,
        presets: {
          builtIn: BUILT_IN_PRESETS.length,
          custom: customPresetCount,
          domItems: $$('.preset-item').length,
          before,
          afterPresetClick,
        },
        controls: {
          eqBands: $$('.eq-band').length,
          eqInputs: $$('#eq-bands input[type="range"]').length,
          effectSliders: $$('.effect-row input[type="range"]').length,
          themeSwatches: $$('.theme-swatch').length,
          trackRows: $$('.track-item').length,
          tabs: $$('.mode-tab').length,
        },
        engine: Object.assign({}, engineState, {
          scheduledEq: engine.eqValues.slice(),
          scheduledEffects: Object.assign({}, engine.effects),
        }),
        bypassed,
        restored,
        overflow,
        visualizer: {
          bars: viz.bars,
          width: Math.round(viz.width),
          height: Math.round(viz.height),
        },
        activePresetAfterToggle: state.activePresetId,
      };
    };

    window.__pulsefxSmokePlayback = async (rawTrack) => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      addRawTracks([rawTrack], { silent: true });
      await wait(1100);
      const spectrum = engine.getSpectrum();
      let sum = 0;
      let max = 0;
      if (spectrum) {
        for (let i = 0; i < spectrum.length; i++) {
          sum += spectrum[i];
          if (spectrum[i] > max) max = spectrum[i];
        }
      }
      return {
        tracks: state.tracks.length,
        currentIndex: state.currentIndex,
        playing: state.playing,
        paused: audio.paused,
        currentTime: Math.round(audio.currentTime * 100) / 100,
        duration: Math.round((audio.duration || 0) * 100) / 100,
        readyState: audio.readyState,
        ctxState: engine.ctx ? engine.ctx.state : null,
        spectrumSum: sum,
        spectrumMax: max,
        peakLevel: Math.round(engine.getPeakLevel() * 1000) / 1000,
        title: $('#track-title').textContent,
        artist: $('#track-artist').textContent,
        trackRows: $$('.track-item').length,
        activeRows: $$('.track-item.active').length,
        vizBadge: $('#viz-status').textContent,
        vizEmptyHidden: $('#viz-empty').classList.contains('hidden'),
        engine: engine.getDebugState(),
      };
    };

    window.__pulsefxSmokeStopPlayback = () => {
      audio.pause();
      audio.currentTime = 0;
      return true;
    };

    // Replays the current track (used after system audio mode to prove the
    // player still works once the output sink has been reset).
    window.__pulsefxSmokeReplay = async () => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      if (!state.tracks.length || state.currentIndex < 0) {
        return { playError: 'No track loaded' };
      }
      try {
        audio.currentTime = 0;
        await audio.play();
      } catch (err) {
        return { playError: (err && err.message) || String(err) };
      }
      await wait(900);
      const spectrum = engine.getSpectrum();
      let sum = 0;
      let max = 0;
      if (spectrum) {
        for (let i = 0; i < spectrum.length; i++) {
          sum += spectrum[i];
          if (spectrum[i] > max) max = spectrum[i];
        }
      }
      const result = {
        playing: state.playing,
        paused: audio.paused,
        currentTime: Math.round(audio.currentTime * 100) / 100,
        ctxState: engine.ctx ? engine.ctx.state : null,
        ctxSinkId: engine.ctx && 'sinkId' in engine.ctx ? engine.ctx.sinkId : null,
        spectrumSum: sum,
        spectrumMax: max,
        peakLevel: Math.round(engine.getPeakLevel() * 1000) / 1000,
        engineHasStreamSource: Boolean(engine.streamSource),
      };
      audio.pause();
      audio.currentTime = 0;
      return result;
    };

    const systemOverflow = () => {
      const doc = document.documentElement;
      return {
        bodyOverflowX: doc.scrollWidth > window.innerWidth,
        bodyOverflowY: doc.scrollHeight > window.innerHeight,
        scrollH: doc.scrollHeight,
        clientH: doc.clientHeight,
      };
    };

    window.__pulsefxSmokeSystemStart = async () => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const btn = $('#system-toggle-btn');
      // Give the initial device detection a moment to finish before clicking.
      const detectDeadline = Date.now() + 6000;
      while (Date.now() < detectDeadline && (state.systemDetecting || state.systemInfo === null) && !state.systemError) {
        await wait(100);
      }
      if (!state.captureActive && !state.captureBusy && !btn.disabled) btn.click();
      const deadline = Date.now() + 14000;
      while (Date.now() < deadline) {
        if (!state.captureBusy && (state.captureActive || state.systemError || state.systemInfo || btn.disabled)) {
          break;
        }
        await wait(100);
      }
      await wait(500);
      const stream = state.captureStream;
      return {
        captureActive: state.captureActive,
        captureBusy: state.captureBusy,
        captureStopping: state.captureStopping,
        captureAttempt: state.captureAttempt,
        systemError: state.systemError,
        cable: state.systemInfo && state.systemInfo.cable
          ? { name: state.systemInfo.cable.name, id: state.systemInfo.cable.id }
          : null,
        defaultEndpoint: state.systemInfo && state.systemInfo.default ? state.systemInfo.default.name : null,
        route: state.systemRoute,
        setupVisible: $('#system-setup') ? !$('#system-setup').hidden : false,
        installButtonLabel: $('#system-install-btn')?.textContent || null,
        installButtonDisabled: $('#system-install-btn')?.disabled ?? null,
        installStatus: $('#system-install-status')?.textContent || null,
        installStatusHidden: $('#system-install-status')?.hidden ?? null,
        toggleHidden: btn.hidden,
        toggleDisabled: btn.disabled,
        streamActive: Boolean(stream),
        audioTracks: stream
          ? stream.getAudioTracks().map((t) => ({
              label: t.label,
              kind: t.kind,
              readyState: t.readyState,
              muted: t.muted,
              enabled: t.enabled,
              settings: typeof t.getSettings === 'function' ? t.getSettings() : null,
            }))
          : [],
        videoTracks: stream ? stream.getVideoTracks().length : 0,
        engineHasStreamSource: Boolean(engine.streamSource),
        ctxState: engine.ctx ? engine.ctx.state : null,
        ctxSinkId: engine.ctx && 'sinkId' in engine.ctx ? engine.ctx.sinkId : null,
        statusText: $('#system-status-text').textContent,
        statusClass: $('#system-status').className,
        orbLive: $('#system-orb').classList.contains('live'),
        buttonLabel: $('#system-toggle-label')?.textContent || null,
        note: $('#system-note').textContent,
        peak: Math.round(engine.getPeakLevel() * 1000) / 1000,
        overflow: systemOverflow(),
      };
    };

    window.__pulsefxSmokeSystemSample = () => {
      const spectrum = engine.getSpectrum();
      let sum = 0;
      let max = 0;
      if (spectrum) {
        for (let i = 0; i < spectrum.length; i++) {
          sum += spectrum[i];
          if (spectrum[i] > max) max = spectrum[i];
        }
      }
      return {
        captureActive: state.captureActive,
        engineHasStreamSource: Boolean(engine.streamSource),
        ctxState: engine.ctx ? engine.ctx.state : null,
        ctxSinkId: engine.ctx && 'sinkId' in engine.ctx ? engine.ctx.sinkId : null,
        route: state.systemRoute,
        peak: Math.round(engine.getPeakLevel() * 1000) / 1000,
        spectrumSum: sum,
        spectrumMax: max,
        streamLabel: state.captureStream && state.captureStream.getAudioTracks()[0]
          ? state.captureStream.getAudioTracks()[0].label
          : null,
      };
    };

    window.__pulsefxSmokeSystemStop = async () => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      if (state.captureActive) {
        $('#system-toggle-btn').click();
      }
      const deadline = Date.now() + 15000;
      while (Date.now() < deadline && (state.captureBusy || state.captureActive || state.captureStopping)) {
        await wait(100);
      }
      await wait(300);
      return {
        captureActive: state.captureActive,
        captureBusy: state.captureBusy,
        captureStopping: state.captureStopping,
        streamActive: Boolean(state.captureStream),
        engineHasStreamSource: Boolean(engine.streamSource),
        ctxSinkId: engine.ctx && 'sinkId' in engine.ctx ? engine.ctx.sinkId : null,
        route: state.systemRoute,
        defaultEndpoint: state.systemInfo && state.systemInfo.default ? state.systemInfo.default.name : null,
        statusText: $('#system-status-text').textContent,
        buttonLabel: $('#system-toggle-label')?.textContent || null,
        systemError: state.systemError,
      };
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
