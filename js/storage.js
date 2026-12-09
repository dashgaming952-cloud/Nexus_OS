/**
 * NEXUS OS — LocalStorage Persistence Layer
 * Stores user progress, recent activities, and preferences locally in the browser.
 * No backend, no account, no cross-device synchronization.
 */

const STORAGE_KEY = 'nexus_os_state_v1';

const DEFAULT_STATE = {
  completed: [],
  attempted: [],
  activities: [],
  settings: {
    theme: 'light',
    speedMs: 600,
    defaultQuantum: 3,
    defaultFrames: 3,
    defaultHeadPos: 53
  }
};

function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaults();
    const parsed = JSON.parse(raw);
    return {
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      attempted: Array.isArray(parsed.attempted) ? parsed.attempted : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      settings: {
        ...DEFAULT_STATE.settings,
        ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {})
      }
    };
  } catch (err) {
    console.warn('NEXUS OS: Failed to read localStorage, using defaults.', err);
    return cloneDefaults();
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.warn('NEXUS OS: Failed to write localStorage.', err);
    return false;
  }
}

export function updateSettings(partial) {
  const state = loadState();
  state.settings = { ...state.settings, ...partial };
  saveState(state);
  if (partial.theme) {
    applyTheme(partial.theme);
  }
  return state.settings;
}

export function getSettings() {
  return loadState().settings;
}

export function applyTheme(theme) {
  const valid = ['light', 'dark', 'contrast'].includes(theme) ? theme : 'light';
  document.documentElement.setAttribute('data-theme', valid);
}

export function resetProgress(includeSettings = false) {
  if (includeSettings) {
    const fresh = cloneDefaults();
    saveState(fresh);
    applyTheme(fresh.settings.theme);
    return fresh;
  }
  const current = loadState();
  const next = {
    ...cloneDefaults(),
    settings: current.settings
  };
  saveState(next);
  return next;
}

export function exportStateJSON() {
  return JSON.stringify(loadState(), null, 2);
}
