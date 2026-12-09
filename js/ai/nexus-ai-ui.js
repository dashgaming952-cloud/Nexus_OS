/**
 * NEXUS OS — NEXUS AI Chat UI & Right-Side Assistant Drawer
 * Integrated engineering workspace design:
 * - Dedicated #ai-tutor page with 72/28 chat + contextual panel
 * - Full-height right-side slide-over drawer for secondary access
 * - Clean header with "New" + "⋯" options menu
 * - Compact API setup notice & contextual error bar (never inside message bubbles)
 * - Auto-expanding multiline composer
 */

import {
  hasConfiguredCredentials,
  loadConversations,
  saveConversations,
  createConversation,
  setActiveConversation,
  clearActiveConversation,
  sendMessageToGemini
} from './nexus-ai-service.js';
import { getAIContext } from './nexus-ai-context.js';
import { escapeHTML, navigateTo, showToast } from '../navigation.js';

const SUGGESTED_PROMPTS = [
  { label: 'Explain this problem', text: 'Explain the current practical problem from beginner level, including why it is important.' },
  { label: 'Explain my output', text: 'Explain my current simulation inputs and calculated output step by step.' },
  { label: 'Why executed first?', text: 'Based on my current inputs and algorithm, why did the first step or process execute first?' },
  { label: 'Step-by-step numerical', text: 'Give me a worked numerical example for this topic and show every formula and intermediate calculation.' },
  { label: 'Find mistake in input', text: 'Check my current inputs and tell me if there are any edge cases or mistakes.' },
  { label: 'Quiz Mode', text: 'Start a 3-question interactive Quiz Mode on the current module. Ask Question 1 first and wait for my answer.' },
  { label: 'Practice questions', text: 'Generate 3 VTU M25BCS301 practice questions (easy, medium, exam-level) on this topic.' },
  { label: 'Exam Prep answer', text: 'Write a structured university exam answer for this topic with definition, algorithm, formula, and example.' }
];

/**
 * XSS-safe Markdown formatter supporting code blocks, tables, lists, headings, bold/italic.
 */
export function formatAIMarkdown(rawText) {
  let text = escapeHTML(rawText || '');

  const codeBlocks = [];
  text = text.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, _lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(`<pre class="ai-code-block"><code>${code.trimEnd()}</code></pre>`);
    return `@@CODEBLOCK_${idx}@@`;
  });

  text = text.replace(/`([^`\n]+)`/g, '<code class="ai-inline-code">$1</code>');
  text = text.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');

  const lines = text.split('\n');
  const out = [];
  let inList = false;
  let tableRows = [];

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  const flushTable = () => {
    if (tableRows.length === 0) return;
    const parseCells = row =>
      row
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map(c => c.trim());

    const headers = parseCells(tableRows[0]);
    const bodyStart = tableRows.length > 1 && /^[\s|:-]+$/.test(tableRows[1]) ? 2 : 1;
    const bodyRows = tableRows.slice(bodyStart).map(parseCells);

    out.push(`
      <div class="ai-md-table-wrap">
        <table class="data-table">
          <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
          <tbody>
            ${bodyRows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </div>
    `);
    tableRows = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      closeList();
      tableRows.push(trimmed);
      continue;
    }
    flushTable();

    if (!trimmed) {
      closeList();
      continue;
    }
    if (/^@@CODEBLOCK_(\d+)@@$/.test(trimmed)) {
      closeList();
      out.push(trimmed);
      continue;
    }
    const hMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (hMatch) {
      closeList();
      out.push(`<h4 class="ai-md-heading">${hMatch[2]}</h4>`);
      continue;
    }
    const liMatch = trimmed.match(/^[-*]\s+(.*)$/) || trimmed.match(/^\d+\.\s+(.*)$/);
    if (liMatch) {
      if (!inList) {
        out.push('<ul class="ai-md-list">');
        inList = true;
      }
      out.push(`<li>${liMatch[1]}</li>`);
      continue;
    }
    closeList();
    out.push(`<p>${trimmed}</p>`);
  }

  flushTable();
  closeList();

  let html = out.join('');
  html = html.replace(/@@CODEBLOCK_(\d+)@@/g, (_, idx) => codeBlocks[Number(idx)] || '');
  return html;
}

function mountChatWidget(rootEl, { isDrawer = false, onClose = null, onStateSync = null } = {}) {
  let abortController = null;
  let isLoading = false;
  let lastError = null;
  let lastFailedPrompt = '';
  let menuOpen = false;

  const render = () => {
    const convState = loadConversations();
    const activeChat = convState.list.find(c => c.id === convState.activeId) || convState.list[0];
    const ctx = getAIContext();
    const hasKey = hasConfiguredCredentials();

    const ctxSummary = ctx.practicalTitle
      ? `${ctx.module} · ${ctx.practicalTitle}${ctx.algorithm ? ` (${ctx.algorithm})` : ''}`
      : ctx.module;

    rootEl.innerHTML = `
      <div class="ai-shell">
        <div class="ai-header">
          <div class="ai-brand">
            <span class="ai-dot ${hasKey ? '' : 'warn'}" title="${hasKey ? 'Ready' : 'API key required'}"></span>
            <div style="min-width:0;">
              <div class="ai-title-row">
                <span class="ai-title">NEXUS AI</span>
                <span class="ai-status-text">${hasKey ? 'Ready' : 'Setup needed'}</span>
              </div>
              <div class="ai-subtitle-ctx" title="${escapeHTML(ctxSummary)}">${escapeHTML(ctxSummary)}</div>
            </div>
          </div>

          <div class="ai-header-actions">
            <button type="button" class="btn btn-secondary btn-sm ai-new-btn" title="Start new conversation">+ New</button>
            <div class="ai-menu-wrap">
              <button type="button" class="btn btn-ghost btn-sm ai-more-btn" aria-expanded="${menuOpen ? 'true' : 'false'}" aria-label="More options">⋯</button>
              ${
                menuOpen
                  ? `<div class="ai-menu-dropdown" role="menu">
                      ${
                        isDrawer
                          ? '<button type="button" class="ai-menu-item ai-expand-page-btn" role="menuitem">↗ Open Full AI Page</button><div class="ai-menu-divider"></div>'
                          : ''
                      }
                      <button type="button" class="ai-menu-item ai-clear-btn" role="menuitem">Clear Current Chat</button>
                      <button type="button" class="ai-menu-item ai-open-settings" role="menuitem">API Settings</button>
                      ${
                        convState.list.length > 1
                          ? `<div class="ai-menu-divider"></div>
                             ${convState.list
                               .slice(0, 5)
                               .map(
                                 c => `<button type="button" class="ai-menu-item ai-switch-conv" data-cid="${escapeHTML(c.id)}" role="menuitem">
                                   ${c.id === activeChat.id ? '● ' : ''}${escapeHTML(c.title)}
                                 </button>`
                               )
                               .join('')}`
                          : ''
                      }
                    </div>`
                  : ''
              }
            </div>
            ${onClose ? '<button type="button" class="btn btn-ghost btn-sm ai-close-btn" aria-label="Close assistant">✕</button>' : ''}
          </div>
        </div>

        ${
          !hasKey
            ? `<div class="ai-compact-notice">
                <span>API key not configured for this session.</span>
                <button type="button" class="btn btn-primary btn-sm ai-open-settings">Configure API Key</button>
              </div>`
            : ''
        }

        <div class="ai-messages" role="log" aria-live="polite">
          ${
            activeChat.messages.length === 0
              ? `<div class="ai-empty-state">
                  <div class="ai-empty-title">Ask NEXUS AI about Operating Systems</div>
                  <p>Context-aware assistance for VTU / MIT Mysore M25BCS301. Choose a quick prompt or ask your own question below.</p>
                  <div class="ai-prompts-grid">
                    ${SUGGESTED_PROMPTS.map(
                      p => `<button type="button" class="ai-prompt-chip" data-prompt="${escapeHTML(p.text)}">${escapeHTML(p.label)}</button>`
                    ).join('')}
                  </div>
                </div>`
              : activeChat.messages
                  .map(
                    (m, idx) => `
                <div class="ai-msg ${m.role === 'user' ? 'ai-msg-user' : 'ai-msg-model'}">
                  <div class="ai-msg-meta">
                    <span>${m.role === 'user' ? 'You' : 'NEXUS AI'}</span>
                    ${
                      m.role === 'model'
                        ? `<button type="button" class="ai-copy-btn" data-copy-idx="${idx}" title="Copy response">Copy</button>`
                        : ''
                    }
                  </div>
                  <div class="ai-msg-body">
                    ${m.role === 'user' ? `<p>${escapeHTML(m.text)}</p>` : formatAIMarkdown(m.text)}
                  </div>
                </div>
              `
                  )
                  .join('')
          }
          ${
            isLoading
              ? `<div class="ai-msg ai-msg-model">
                  <div class="ai-msg-meta"><span>NEXUS AI</span></div>
                  <div class="ai-msg-body"><span class="ai-typing">Thinking &amp; analyzing context...</span></div>
                </div>`
              : ''
          }
        </div>

        ${
          lastError
            ? `<div class="ai-error-bar" role="alert">
                <span>${escapeHTML(lastError)}</span>
                <div class="ai-error-actions">
                  ${lastFailedPrompt ? '<button type="button" class="btn btn-secondary btn-sm ai-retry-btn">Retry</button>' : ''}
                  <button type="button" class="btn btn-secondary btn-sm ai-open-settings">Settings</button>
                  <button type="button" class="btn btn-ghost btn-sm ai-dismiss-err" aria-label="Dismiss error">✕</button>
                </div>
              </div>`
            : ''
        }

        <div class="ai-composer">
          <div class="ai-composer-box">
            <textarea class="ai-input" rows="1" placeholder="Ask about any OS concept, formula, or your simulation output..."></textarea>
            ${
              isLoading
                ? '<button type="button" class="btn btn-danger btn-sm ai-stop-btn">Stop</button>'
                : '<button type="button" class="btn btn-primary btn-sm ai-send-btn">Send</button>'
            }
          </div>
          <div class="ai-composer-hint">
            <span>Enter to send · Shift+Enter for new line</span>
            <span>M25BCS301 Syllabus</span>
          </div>
        </div>
      </div>
    `;

    const msgsEl = rootEl.querySelector('.ai-messages');
    if (msgsEl) msgsEl.scrollTop = msgsEl.scrollHeight;

    // Header actions
    rootEl.querySelector('.ai-new-btn')?.addEventListener('click', () => {
      menuOpen = false;
      lastError = null;
      createConversation();
      render();
      if (onStateSync) onStateSync();
    });

    rootEl.querySelector('.ai-more-btn')?.addEventListener('click', e => {
      e.stopPropagation();
      menuOpen = !menuOpen;
      render();
    });

    rootEl.querySelector('.ai-expand-page-btn')?.addEventListener('click', () => {
      menuOpen = false;
      if (onClose) onClose();
      navigateTo('ai-tutor');
    });

    rootEl.querySelector('.ai-clear-btn')?.addEventListener('click', () => {
      menuOpen = false;
      lastError = null;
      clearActiveConversation();
      render();
      if (onStateSync) onStateSync();
    });

    rootEl.querySelectorAll('.ai-switch-conv').forEach(btn => {
      btn.addEventListener('click', () => {
        menuOpen = false;
        lastError = null;
        setActiveConversation(btn.dataset.cid);
        render();
        if (onStateSync) onStateSync();
      });
    });

    rootEl.querySelector('.ai-close-btn')?.addEventListener('click', () => {
      menuOpen = false;
      if (onClose) onClose();
    });

    rootEl.querySelectorAll('.ai-open-settings').forEach(btn => {
      btn.addEventListener('click', () => {
        menuOpen = false;
        if (onClose) onClose();
        navigateTo('settings');
      });
    });

    rootEl.querySelector('.ai-dismiss-err')?.addEventListener('click', () => {
      lastError = null;
      render();
    });

    rootEl.querySelector('.ai-retry-btn')?.addEventListener('click', () => {
      if (lastFailedPrompt) handleSend(lastFailedPrompt, true);
    });

    rootEl.querySelectorAll('.ai-prompt-chip').forEach(chip => {
      chip.addEventListener('click', () => handleSend(chip.dataset.prompt));
    });

    rootEl.querySelectorAll('.ai-copy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const msg = activeChat.messages[Number(btn.dataset.copyIdx)];
        if (msg && navigator.clipboard) {
          navigator.clipboard.writeText(msg.text).then(() => showToast('Response copied.'));
        }
      });
    });

    // Auto-expanding multiline composer
    const inputEl = rootEl.querySelector('.ai-input');
    const sendBtn = rootEl.querySelector('.ai-send-btn');
    const stopBtn = rootEl.querySelector('.ai-stop-btn');

    if (inputEl) {
      const autoResize = () => {
        inputEl.style.height = 'auto';
        inputEl.style.height = `${Math.min(140, inputEl.scrollHeight)}px`;
      };
      inputEl.addEventListener('input', autoResize);
      inputEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          handleSend(inputEl.value);
        }
      });
    }

    if (sendBtn && inputEl) {
      sendBtn.addEventListener('click', () => handleSend(inputEl.value));
    }

    if (stopBtn) {
      stopBtn.addEventListener('click', () => {
        if (abortController) abortController.abort();
      });
    }
  };

  const handleSend = async (rawText, isRetry = false) => {
    if (isLoading) return;
    const text = String(rawText || '').trim();
    if (!text) {
      showToast('Please enter a message.');
      return;
    }

    menuOpen = false;
    lastError = null;
    lastFailedPrompt = '';

    const state = loadConversations();
    const chat = state.list.find(c => c.id === state.activeId) || state.list[0];
    const priorMessages = isRetry ? chat.messages.slice(0, -1) : [...chat.messages];

    if (!isRetry) {
      chat.messages.push({ role: 'user', text, timestamp: new Date().toISOString() });
      if (chat.messages.length === 1) {
        chat.title = text.slice(0, 28) + (text.length > 28 ? '…' : '');
      }
      saveConversations(state);
    }

    isLoading = true;
    abortController = new AbortController();
    render();
    if (onStateSync) onStateSync();

    try {
      const res = await sendMessageToGemini(text, priorMessages, abortController.signal);
      const updated = loadConversations();
      const target = updated.list.find(c => c.id === updated.activeId);
      if (target) {
        target.messages.push({
          role: 'model',
          text: res.text,
          timestamp: new Date().toISOString()
        });
        saveConversations(updated);
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        lastError = 'Generation stopped.';
      } else {
        lastError = String(err?.message || 'Unable to reach Gemini API.');
        lastFailedPrompt = text;
      }
    } finally {
      isLoading = false;
      abortController = null;
      render();
      if (onStateSync) onStateSync();
    }
  };

  const onContextOrConfigUpdate = () => {
    if (!isLoading) render();
  };

  const onDocClick = e => {
    if (menuOpen && !rootEl.querySelector('.ai-menu-wrap')?.contains(e.target)) {
      menuOpen = false;
      render();
    }
  };

  window.addEventListener('nexus:ai-context-updated', onContextOrConfigUpdate);
  window.addEventListener('nexus:ai-config-updated', onContextOrConfigUpdate);
  document.addEventListener('click', onDocClick);

  render();

  return {
    refresh: render,
    sendPrompt: text => handleSend(text),
    destroy() {
      if (abortController) abortController.abort();
      window.removeEventListener('nexus:ai-context-updated', onContextOrConfigUpdate);
      window.removeEventListener('nexus:ai-config-updated', onContextOrConfigUpdate);
      document.removeEventListener('click', onDocClick);
    }
  };
}

let activeViewInstance = null;

export function destroyAITutorView() {
  if (activeViewInstance) {
    activeViewInstance.destroy();
    activeViewInstance = null;
  }
}

export function renderAITutorView(container) {
  destroyAITutorView();
  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>NEXUS AI</h1>
        <p>Your personal Operating Systems tutor.</p>
      </div>
    </div>

    <div class="ai-page-grid">
      <div class="ai-page-main" id="ai-page-mount"></div>
      <aside class="ai-side-panel" id="ai-side-panel" aria-label="Learning Context & Sessions"></aside>
    </div>
  `;

  const sideEl = container.querySelector('#ai-side-panel');
  const renderSidePanel = () => {
    if (!sideEl) return;
    const ctx = getAIContext();
    const convState = loadConversations();

    sideEl.innerHTML = `
      <div class="ai-side-section">
        <h3>Active Context</h3>
        <div class="callout" style="font-size:0.8rem;">
          <div><strong>Module:</strong> ${escapeHTML(ctx.module)}</div>
          ${ctx.practicalTitle ? `<div><strong>Practical:</strong> ${escapeHTML(ctx.practicalTitle)}</div>` : ''}
          ${ctx.algorithm ? `<div><strong>Algorithm:</strong> ${escapeHTML(ctx.algorithm)}</div>` : ''}
        </div>
      </div>

      <div class="ai-side-section">
        <h3>Quick Actions</h3>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${SUGGESTED_PROMPTS.slice(0, 5)
            .map(
              p => `<button type="button" class="btn btn-secondary btn-sm ai-side-prompt" style="justify-content:flex-start;" data-prompt="${escapeHTML(p.text)}">${escapeHTML(p.label)}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="ai-side-section">
        <h3>Conversations</h3>
        <div class="ai-conv-list">
          ${convState.list
            .map(
              c => `<button type="button" class="ai-conv-item ${c.id === convState.activeId ? 'active' : ''}" data-cid="${escapeHTML(c.id)}">
                <span class="ai-conv-item-title">${escapeHTML(c.title)}</span>
                <span class="mono" style="font-size:0.7rem;opacity:0.7;">${c.messages.length}</span>
              </button>`
            )
            .join('')}
        </div>
      </div>
    `;

    sideEl.querySelectorAll('.ai-side-prompt').forEach(btn => {
      btn.addEventListener('click', () => activeViewInstance && activeViewInstance.sendPrompt(btn.dataset.prompt));
    });

    sideEl.querySelectorAll('.ai-conv-item').forEach(btn => {
      btn.addEventListener('click', () => {
        setActiveConversation(btn.dataset.cid);
        activeViewInstance && activeViewInstance.refresh();
        renderSidePanel();
      });
    });
  };

  activeViewInstance = mountChatWidget(container.querySelector('#ai-page-mount'), {
    isDrawer: false,
    onStateSync: renderSidePanel
  });
  renderSidePanel();
}

export function initFloatingAIDrawer() {
  const fab = document.getElementById('ai-fab');
  const drawer = document.getElementById('ai-drawer');
  const backdrop = document.getElementById('ai-drawer-backdrop');
  const drawerMount = document.getElementById('ai-drawer-mount');
  if (!fab || !drawer || !drawerMount) return;

  let drawerInstance = null;

  const openDrawer = () => {
    drawer.classList.remove('hidden');
    if (backdrop) backdrop.classList.remove('hidden');
    fab.setAttribute('aria-expanded', 'true');
    if (!drawerInstance) {
      drawerInstance = mountChatWidget(drawerMount, {
        isDrawer: true,
        onClose: closeDrawer
      });
    } else {
      drawerInstance.refresh();
    }
  };

  const closeDrawer = () => {
    drawer.classList.add('hidden');
    if (backdrop) backdrop.classList.add('hidden');
    fab.setAttribute('aria-expanded', 'false');
  };

  const syncFabVisibility = () => {
    const isFullAIPage = window.location.hash.startsWith('#ai-tutor');
    fab.classList.toggle('hidden', isFullAIPage);
    if (isFullAIPage) closeDrawer();
  };

  fab.addEventListener('click', () => {
    if (drawer.classList.contains('hidden')) openDrawer();
    else closeDrawer();
  });

  if (backdrop) backdrop.addEventListener('click', closeDrawer);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !drawer.classList.contains('hidden')) {
      closeDrawer();
    }
  });

  window.addEventListener('hashchange', syncFabVisibility);
  syncFabVisibility();
}
