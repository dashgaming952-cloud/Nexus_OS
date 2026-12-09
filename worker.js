/**
 * NEXUS OS — Cloudflare Worker
 * Serves static assets and proxies /api/gemini using Cloudflare Secrets
 * with automatic multi-key fallback (GEMINI_API_KEY_1 -> _2 -> _3).
 */

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = 'gemini-3-flash-preview';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const MODEL_PATTERN = /^gemini-[a-z0-9.-]+$/i;

function collectSecretKeys(env) {
  const keys = [];
  if (env.GEMINI_API_KEYS) {
    String(env.GEMINI_API_KEYS)
      .split(/[\n,;]+/)
      .map(k => k.trim())
      .filter(Boolean)
      .forEach(k => keys.push(k));
  }
  for (const name of ['GEMINI_API_KEY_1', 'GEMINI_API_KEY_2', 'GEMINI_API_KEY_3', 'GEMINI_API_KEY']) {
    if (env[name] && String(env[name]).trim()) {
      keys.push(String(env[name]).trim());
    }
  }
  return [...new Set(keys)];
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handleGeminiProxy(request, env) {
  const keys = collectSecretKeys(env);
  if (request.method === 'GET') {
    return jsonResponse({ ok: keys.length > 0, keysConfigured: keys.length }, 200);
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: { message: 'Method not allowed. Use POST.' } }, 405);
  }

  if (keys.length === 0) {
    return jsonResponse(
      { error: { message: 'No Gemini API keys configured in Cloudflare Secrets (set GEMINI_API_KEY_1..3 and redeploy).' } },
      500
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: { message: 'Invalid JSON request body.' } }, 400);
  }

  const requestedModel = typeof body.model === 'string' && MODEL_PATTERN.test(body.model.trim())
    ? body.model.trim()
    : DEFAULT_MODEL;
  const modelsToTry = requestedModel === FALLBACK_MODEL ? [requestedModel] : [requestedModel, FALLBACK_MODEL];

  const payload = {
    system_instruction: body.system_instruction,
    contents: body.contents,
    generationConfig: body.generationConfig || { temperature: 0.4, maxOutputTokens: 2048 }
  };

  const failures = [];

  for (const model of modelsToTry) {
    const url = `${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent`;
    for (let i = 0; i < keys.length; i++) {
      try {
        const resp = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': keys[i]
          },
          body: JSON.stringify(payload)
        });

        const data = await resp.json().catch(() => null);
        if (resp.ok && data?.candidates?.length) {
          return jsonResponse(data, 200);
        }

        const errMsg = data?.error?.message || `HTTP ${resp.status}`;
        failures.push(`${model} / Key #${i + 1}: ${errMsg}`);

        // If model is 404, break inner key loop and try fallback model
        if (resp.status === 404) {
          break;
        }
      } catch (err) {
        failures.push(`${model} / Key #${i + 1}: ${err?.message || 'Network error'}`);
      }
    }
  }

  return jsonResponse(
    { error: { message: `All ${keys.length} Cloudflare Secret key(s) failed: ${failures.join(' | ')}` } },
    502
  );
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      if (url.pathname === '/api/gemini') {
        return await handleGeminiProxy(request, env);
      }
      return await env.ASSETS.fetch(request);
    } catch (err) {
      return jsonResponse({ error: { message: err?.message || 'Unexpected Worker error.' } }, 500);
    }
  }
};
