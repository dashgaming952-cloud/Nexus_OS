/**
 * NEXUS OS — Cloudflare Worker
 * Serves static assets and proxies /api/gemini using Cloudflare Secrets
 * with automatic multi-key fallback (GEMINI_API_KEY_1 -> _2 -> _3).
 */

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const ALLOWED_MODELS = new Set(['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash']);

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
  if (request.method !== 'POST') {
    return jsonResponse({ error: { message: 'Method not allowed. Use POST.' } }, 405);
  }

  const keys = collectSecretKeys(env);
  if (keys.length === 0) {
    return jsonResponse(
      { error: { message: 'No Gemini API keys configured in Cloudflare Secrets (set GEMINI_API_KEY_1..3).' } },
      500
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: { message: 'Invalid JSON request body.' } }, 400);
  }

  const model = ALLOWED_MODELS.has(body.model) ? body.model : 'gemini-2.5-flash';
  const payload = {
    system_instruction: body.system_instruction,
    contents: body.contents,
    generationConfig: body.generationConfig || { temperature: 0.4, maxOutputTokens: 2048 }
  };

  const url = `${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent`;
  const failures = [];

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
      failures.push(`Key #${i + 1}: ${errMsg}`);

      // Non-retryable model error
      if (resp.status === 404) {
        return jsonResponse({ error: { message: errMsg } }, 404);
      }
    } catch (err) {
      failures.push(`Key #${i + 1}: ${err?.message || 'Network error'}`);
    }
  }

  return jsonResponse(
    { error: { message: `All ${keys.length} Cloudflare Secret key(s) failed: ${failures.join(' | ')}` } },
    502
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/gemini') {
      return handleGeminiProxy(request, env);
    }
    return env.ASSETS.fetch(request);
  }
};
