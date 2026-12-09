/**
 * NEXUS OS — NEXUS AI Gemini API Service
 * Uses official Gemini REST API (generateContent) with sessionStorage credentials,
 * automatic multi-key fallback, AbortController stop support, and conversation management.
 *
 * SECURITY:
 * - Never hardcode API keys in source code.
 * - Credentials are stored ONLY in sessionStorage (never localStorage).
 * - Browser-based API keys are visible to the user and intended for prototype use only;
 *   for public production deployment, configure the API Endpoint URL to a secure server-side proxy.
 */

import { formatContextForPrompt } from './nexus-ai-context.js';

const CRED_STORAGE_KEY = 'nexus_ai_credentials_session_v2';
const CHAT_STORAGE_KEY = 'nexus_ai_conversations_session_v1';

const DEFAULT_ENDPOINT = '/api/gemini';
const DIRECT_GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = 'gemini-3-flash-preview';
const MAX_HISTORY_TURNS = 16;

export const NEXUS_AI_SYSTEM_INSTRUCTION = `You are NEXUS AI, an expert Operating Systems professor and practical laboratory assistant integrated into NEXUS OS.
Your primary purpose is to teach the complete VTU / MIT Mysore M25BCS301 Operating Systems syllabus across all 5 modules:
- MODULE 1: OS fundamentals, OS services, system calls, computer architecture, OS structures, interrupts, and virtual machines.
- MODULE 2: Processes, process states, PCB, IPC, threads, and CPU scheduling algorithms (FCFS, SJF, SRTF, Priority NP/P, Round Robin, MLQ, MLFQ).
- MODULE 3: Critical sections, Peterson's solution, semaphores, Producer-Consumer, Readers-Writers, Dining Philosophers, deadlocks, RAG, Banker's Algorithm, and Deadlock Detection & Recovery.
- MODULE 4: Memory allocation (First/Best/Worst Fit), paging, segmentation, virtual memory, demand paging, page replacement (FIFO, Optimal, LRU, Second Chance, LFU, MFU), and frame allocation.
- MODULE 5: File systems, file operations, directory structures, file allocation (Contiguous, Linked, Indexed), and disk scheduling (FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK).

TEACHING RULES:
1. Start from beginner level using simple, clear English and define technical terms.
2. Explain WHY an algorithm works, not just what it does.
3. For numerical problems, ALWAYS show step-by-step calculations, intermediate tables, and properly formatted formulas—never give only a final number.
4. When explaining code, explain it line by line if asked.
5. Support exam-oriented structured answers, practice question generation, interactive Quiz Mode, and polite debugging of student mistakes.
6. Use the provided NEXUS OS workspace context (module, practical, algorithm, inputs, and calculated output) when answering questions like "Explain my output" or "Find the mistake in my input".`;

export function parseApiKeys(raw) {
  if (Array.isArray(raw)) {
    return raw.map(k => String(k).trim()).filter(Boolean);
  }
  return String(raw || '')
    .split(/[\n,;]+/)
    .map(k => k.trim())
    .filter(Boolean);
}

export function loadAIConfig() {
  try {
    const raw = window.sessionStorage.getItem(CRED_STORAGE_KEY);
    if (!raw) {
      return { keys: [], endpoint: DEFAULT_ENDPOINT, model: DEFAULT_MODEL };
    }
    const parsed = JSON.parse(raw);
    const keys = parseApiKeys(parsed.keys);
    let endpoint = (parsed.endpoint && String(parsed.endpoint).trim()) || DEFAULT_ENDPOINT;
    // Migrate stale sessionStorage that had direct Google endpoint with no keys
    if (keys.length === 0 && endpoint === DIRECT_GEMINI_ENDPOINT) {
      endpoint = DEFAULT_ENDPOINT;
    }
    return {
      keys,
      endpoint,
      model: (parsed.model && String(parsed.model).trim()) || DEFAULT_MODEL
    };
  } catch {
    return { keys: [], endpoint: DEFAULT_ENDPOINT, model: DEFAULT_MODEL };
  }
}

export function saveAIConfig({ keys, endpoint, model }) {
  const clean = {
    keys: parseApiKeys(keys),
    endpoint: (endpoint && String(endpoint).trim().replace(/\/+$/, '')) || DEFAULT_ENDPOINT,
    model: (model && String(model).trim()) || DEFAULT_MODEL
  };
  window.sessionStorage.setItem(CRED_STORAGE_KEY, JSON.stringify(clean));
  window.dispatchEvent(new CustomEvent('nexus:ai-config-updated'));
  return clean;
}

export function clearAIConfig() {
  window.sessionStorage.removeItem(CRED_STORAGE_KEY);
  window.dispatchEvent(new CustomEvent('nexus:ai-config-updated'));
}

export function hasConfiguredCredentials() {
  const cfg = loadAIConfig();
  return cfg.endpoint === DEFAULT_ENDPOINT || cfg.keys.length > 0 || cfg.endpoint !== DIRECT_GEMINI_ENDPOINT;
}

/* ==========================================================================
   Conversation Management (sessionStorage, separate from credentials)
   ========================================================================== */

function createNewConversationObj(title = 'New OS Session') {
  return {
    id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title,
    createdAt: new Date().toISOString(),
    messages: []
  };
}

export function loadConversations() {
  try {
    const raw = window.sessionStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) {
      const initial = createNewConversationObj('OS Study Session 1');
      return { activeId: initial.id, list: [initial] };
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.list) || parsed.list.length === 0) {
      const initial = createNewConversationObj('OS Study Session 1');
      return { activeId: initial.id, list: [initial] };
    }
    return parsed;
  } catch {
    const initial = createNewConversationObj('OS Study Session 1');
    return { activeId: initial.id, list: [initial] };
  }
}

export function saveConversations(state) {
  try {
    window.sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('NEXUS AI: Could not save chat history to sessionStorage.', err);
  }
}

export function createConversation() {
  const state = loadConversations();
  const chat = createNewConversationObj(`Session ${state.list.length + 1}`);
  state.list.unshift(chat);
  state.activeId = chat.id;
  saveConversations(state);
  return state;
}

export function setActiveConversation(chatId) {
  const state = loadConversations();
  if (state.list.some(c => c.id === chatId)) {
    state.activeId = chatId;
    saveConversations(state);
  }
  return state;
}

export function clearActiveConversation() {
  const state = loadConversations();
  const active = state.list.find(c => c.id === state.activeId);
  if (active) {
    active.messages = [];
    saveConversations(state);
  }
  return state;
}

/* ==========================================================================
   Gemini API Request & Multi-Key Fallback
   ========================================================================== */

function buildEndpointUrl(endpoint, model) {
  const cleanBase = endpoint.replace(/\/+$/, '');
  if (cleanBase === DEFAULT_ENDPOINT || cleanBase.endsWith('/api/gemini') || cleanBase.endsWith(':generateContent')) {
    return cleanBase;
  }
  return `${cleanBase}/${encodeURIComponent(model)}:generateContent`;
}

function classifyHttpError(status, errBody) {
  const msg = errBody?.error?.message || `HTTP ${status}`;
  if (status === 400 && /API key|key not valid/i.test(msg)) {
    return { code: 'INVALID_KEY', retryable: true, message: `Invalid API key: ${msg}` };
  }
  if (status === 401 || status === 403) {
    return { code: 'AUTH_ERROR', retryable: true, message: `Authentication failed (${status}): ${msg}` };
  }
  if (status === 429) {
    return { code: 'QUOTA_EXCEEDED', retryable: true, message: `Quota / rate limit exceeded (429): ${msg}` };
  }
  if (status === 404) {
    return { code: 'UNSUPPORTED_MODEL', retryable: false, message: `Model or endpoint not found (404): ${msg}` };
  }
  if (status >= 500) {
    return { code: 'SERVER_ERROR', retryable: true, message: `Gemini service error (${status}): ${msg}` };
  }
  return { code: 'API_ERROR', retryable: true, message: msg };
}

async function callGeminiOnce({ url, apiKey, payload, signal }) {
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers['x-goog-api-key'] = apiKey;

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    throw { code: 'MALFORMED_RESPONSE', retryable: true, message: `Malformed JSON response (HTTP ${response.status}).` };
  }

  if (!response.ok) {
    if ((response.status === 404 || response.status === 405 || response.status === 501) && url.endsWith('/api/gemini')) {
      throw {
        code: 'NO_WORKER_PROXY',
        retryable: false,
        message: 'Cloudflare Worker /api/gemini is not running here (you are likely on a local static server). Deploy to Cloudflare Workers with Secrets, or in Settings set Endpoint URL to https://generativelanguage.googleapis.com/v1beta/models and paste a session key.'
      };
    }
    throw classifyHttpError(response.status, data);
  }

  const text = data?.candidates?.[0]?.content?.parts
    ?.map(p => p.text || '')
    .join('')
    .trim();

  if (!text) {
    const blockReason = data?.promptFeedback?.blockReason;
    if (blockReason) {
      throw { code: 'BLOCKED', retryable: false, message: `Response blocked by safety filter (${blockReason}).` };
    }
    throw { code: 'MALFORMED_RESPONSE', retryable: true, message: 'Gemini returned an empty or malformed candidate.' };
  }

  return text;
}

export async function sendMessageToGemini(userText, historyMessages = [], signal = null) {
  const trimmed = String(userText || '').trim();
  if (!trimmed) {
    throw new Error('Please enter a message before sending.');
  }

  const cfg = loadAIConfig();
  const isWorkerProxy = cfg.endpoint === DEFAULT_ENDPOINT || cfg.endpoint.endsWith('/api/gemini');
  if (cfg.keys.length === 0 && !isWorkerProxy && cfg.endpoint === DIRECT_GEMINI_ENDPOINT) {
    throw new Error('NO_API_KEY: No Gemini API key is configured for this session. Open Settings to add your key(s).');
  }

  const url = buildEndpointUrl(cfg.endpoint, cfg.model);
  const contextText = formatContextForPrompt();

  // Keep sliding window of recent turns
  const recentHistory = historyMessages.slice(-MAX_HISTORY_TURNS).map(m => ({
    role: m.role === 'model' ? 'model' : 'user',
    parts: [{ text: m.text }]
  }));

  const currentUserTurn = {
    role: 'user',
    parts: [
      {
        text: `[NEXUS OS CONTEXT]\n${contextText}\n\n[STUDENT MESSAGE]\n${trimmed}`
      }
    ]
  };

  const payload = {
    ...(isWorkerProxy ? { model: cfg.model } : {}),
    system_instruction: {
      parts: [{ text: NEXUS_AI_SYSTEM_INSTRUCTION }]
    },
    contents: [...recentHistory, currentUserTurn],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 2048
    }
  };

  const keysToTry = isWorkerProxy || cfg.keys.length === 0 ? [null] : cfg.keys;
  const failures = [];

  for (let i = 0; i < keysToTry.length; i++) {
    if (signal?.aborted) {
      throw new DOMException('Aborted by user', 'AbortError');
    }
    try {
      const reply = await callGeminiOnce({ url, apiKey: keysToTry[i], payload, signal });
      return {
        text: reply,
        keyIndexUsed: i + 1,
        totalKeys: keysToTry.length,
        model: cfg.model
      };
    } catch (err) {
      if (err?.name === 'AbortError' || signal?.aborted) {
        throw err;
      }
      const msg = err?.message || 'Network error while contacting Gemini API.';
      failures.push(`Key #${i + 1}: ${msg}`);
      if (err?.retryable === false) {
        throw new Error(msg);
      }
    }
  }

  throw new Error(`All configured API keys failed:\n${failures.join('\n')}`);
}

export async function testGeminiConnection() {
  const cfg = loadAIConfig();
  const isWorkerProxy = cfg.endpoint === DEFAULT_ENDPOINT || cfg.endpoint.endsWith('/api/gemini');
  if (cfg.keys.length === 0 && !isWorkerProxy && cfg.endpoint === DIRECT_GEMINI_ENDPOINT) {
    return { ok: false, message: 'No API key entered. Paste at least one Gemini API key first.' };
  }

  const url = buildEndpointUrl(cfg.endpoint, cfg.model);
  const payload = {
    ...(isWorkerProxy ? { model: cfg.model } : {}),
    contents: [{ role: 'user', parts: [{ text: 'Reply with exactly: NEXUS_OK' }] }],
    generationConfig: { maxOutputTokens: 20 }
  };

  const keysToTry = isWorkerProxy || cfg.keys.length === 0 ? [null] : cfg.keys;
  const results = [];

  for (let i = 0; i < keysToTry.length; i++) {
    try {
      const text = await callGeminiOnce({ url, apiKey: keysToTry[i], payload });
      results.push({ keyIndex: i + 1, ok: true, reply: text });
      return {
        ok: true,
        message: `Connected using Key #${i + 1} (${cfg.model}).`,
        details: results
      };
    } catch (err) {
      results.push({ keyIndex: i + 1, ok: false, error: err?.message || 'Network error' });
    }
  }

  return {
    ok: false,
    message: `Connection failed across ${keysToTry.length} key(s): ${results.map(r => `Key #${r.keyIndex}: ${r.error}`).join(' | ')}`
  };
}
