/**
 * NEXUS OS — NEXUS AI Chat UI & Floating Assistant Drawer
 * Renders both the full-page AI Tutor view (#ai-tutor) and the floating drawer.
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
 * Lightweight, XSS-safe Markdown formatter for AI responses.
 */
export function formatAIMarkdown(rawText) {
  let text = escapeHTML(rawText || '');

  // Fenced code blocks ```lang ... ```
  const codeBlocks = [];
  text = text.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(
      `<pre class="ai-code-block"><code>${code.trimEnd()}</code></pre>`
    );
    return `@@CODEBLOCK_${idx}@@`;
  });

  // Inline code `...`
  text = text.replace(/`([^`\n]+)`/g, '<code class="ai-inline-code">$1</code>');

  // Bold **...**
  text = text.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');

  // Italic *...*
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');

  // Process line-by-line for headings, lists, and paragraphs
  const lines = text.split('\n');
  const out = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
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
  closeList();

  let html = out.join('');
  html = html.replace(/@@CODEBLOCK_(\d+)@@/g, (_, idx) => codeBlocks[Number(idx)] || '');
  return html;
}

function mountChatWidget(rootEl, { compact = false, onClose = null } = {}) {
  let abortController = null;
  let isLoading = false;

  const render = () => {
    const convState = loadConversations();
    const activeChat = convState.list.find(c => c.id === convState.activeId) || convState.list[0];
    const ctx = getAIContext();
    const hasKey = hasConfiguredCredentials();

    const ctxSummary = ctx.practicalTitle
      ? `${ctx.module} · ${ctx.practicalTitle}${ctx.algorithm ? ` (${ctx.algorithm})` : ''}`
      : `${ctx.module}`;

    rootEl.innerHTML = `
      <div class="ai-shell ${compact ? 'ai-shell-compact' : ''}">
        <div class="ai-header">
          <div class="ai-brand">
            <span class="ai-dot"></span>
            <div>
              <div class="ai-title">NEXUS AI</div>
              <div class="ai-subtitle">OS Professor · M25BCS301</div>
            </div>
          </div>
          <div class="ai-header-actions">
            <select class="form-select form-input-sm ai-conv-select" aria-label="Select conversation" title="Switch conversation">
              ${convState.list
                .map(
                  c => `<option value="${escapeHTML(c.id)}" ${c.id === activeChat.id ? 'selected' : ''}>${escapeHTML(c.title)} (${c.messages.length})</option>`
                )
                .join('')}
            </select>
            <button type="button" class="btn btn-secondary btn-sm ai-new-btn" title="New conversation">+ New</button>
            <button type="button" class="btn btn-ghost btn-sm ai-clear-btn" title="Clear messages">Clear</button>
            ${onClose ? '<button type="button" class="btn btn-ghost btn-sm ai-close-btn" aria-label="Close assistant">✕</button>' : ''}
          </div>
        </div>

        <div class="ai-context-bar">
          <span class="badge badge-teal">CONTEXT</span>
          <span class="ai-context-text" title="${escapeHTML(ctxSummary)}">${escapeHTML(ctxSummary)}</span>
        </div>

        ${
          !hasKey
            ? `<div class="ai-key-banner">
                <div>
                  <strong>Gemini API Key Required:</strong> Configure your Gemini API key in Settings for this session to start chatting.
                </div>
                <button type="button" class="btn btn-primary btn-sm ai-open-settings">Configure API Key</button>
              </div>`
            : ''
        }

        <div class="ai-messages" role="log" aria-live="polite">
          ${
            activeChat.messages.length === 0
              ? `<div class="ai-empty-state">
                  <div class="ai-empty-title">Ask NEXUS AI anything about Operating Systems</div>
                  <p>I can see your current module, inputs, and simulation output. Pick a prompt below or ask your own question.</p>
                  <div class="ai-prompts-grid">
                    ${SUGGESTED_PROMPTS.map(
                      p => `<button type="button" class="ai-prompt-chip" data-prompt="${escapeHTML(p.text)}">${escapeHTML(p.label)}</button>`
                    ).join('')}
                  </div>
                </div>`
              : activeChat.messages
                  .map(
                    (m, idx) => `
                <div class="ai-msg ${m.role === 'user' ? 'ai-msg-user' : 'ai-msg-model'} ${m.isError ? 'ai-msg-error' : ''}">
                  <div class="ai-msg-meta">
                    <span>${m.role === 'user' ? 'You' : 'NEXUS AI'}</span>
                    ${
                      m.role === 'model' && !m.isError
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
              ? `<div class="ai-msg ai-msg-model ai-loading-bubble">
                  <div class="ai-msg-meta"><span>NEXUS AI</span></div>
                  <div class="ai-msg-body"><span class="ai-typing">Analyzing context &amp; generating response...</span></div>
                </div>`
              : ''
          }
        </div>

        <div class="ai-composer">
          <textarea class="form-textarea ai-input" rows="2" placeholder="Ask about FCFS, Banker's Algorithm, Page Replacement, or your current output... (Enter to send, Shift+Enter for new line)"></textarea>
          <div class="ai-composer-actions">
            ${
              isLoading
                ? '<button type="button" class="btn btn-danger btn-sm ai-stop-btn">Stop</button>'
                : '<button type="button" class="btn btn-primary btn-sm ai-send-btn">Send</button>'
            }
          </div>
        </div>
      </div>
    `;

    const msgsEl = rootEl.querySelector('.ai-messages');
    if (msgsEl) msgsEl.scrollTop = msgsEl.scrollHeight;

    // Bind events
    const convSelect = rootEl.querySelector('.ai-conv-select');
    if (convSelect) {
      convSelect.onchange = () => {
        setActiveConversation(convSelect.value);
        render();
      };
    }

    const newBtn = rootEl.querySelector('.ai-new-btn');
    if (newBtn) {
      newBtn.onclick = () => {
        createConversation();
        render();
      };
    }

    const clearBtn = rootEl.querySelector('.ai-clear-btn');
    if (clearBtn) {
      clearBtn.onclick = () => {
        clearActiveConversation();
        render();
      };
    }

    const closeBtn = rootEl.querySelector('.ai-close-btn');
    if (closeBtn && onClose) {
      closeBtn.onclick = onClose;
    }

    const settingsBtn = rootEl.querySelector('.ai-open-settings');
    if (settingsBtn) {
      settingsBtn.onclick = () => {
        if (onClose) onClose();
        navigateTo('settings');
      };
    }

    rootEl.querySelectorAll('.ai-prompt-chip').forEach(chip => {
      chip.onclick = () => handleSend(chip.dataset.prompt);
    });

    rootEl.querySelectorAll('.ai-copy-btn').forEach(btn => {
      btn.onclick = () => {
        const msg = activeChat.messages[Number(btn.dataset.copyIdx)];
        if (msg && navigator.clipboard) {
          navigator.clipboard.writeText(msg.text).then(() => showToast('Response copied to clipboard.'));
        }
      };
    });

    const inputEl = rootEl.querySelector('.ai-input');
    const sendBtn = rootEl.querySelector('.ai-send-btn');
    const stopBtn = rootEl.querySelector('.ai-stop-btn');

    if (sendBtn && inputEl) {
      sendBtn.onclick = () => handleSend(inputEl.value);
      inputEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          handleSend(inputEl.value);
        }
      });
    }

    if (stopBtn) {
      stopBtn.onclick = () => {
        if (abortController) {
          abortController.abort();
        }
      };
    }
  };

  const handleSend = async rawText => {
    if (isLoading) return;
    const text = String(rawText || '').trim();
    if (!text) {
      showToast('Please enter a message.');
      return;
    }

    const state = loadConversations();
    const chat = state.list.find(c => c.id === state.activeId) || state.list[0];
    const priorMessages = [...chat.messages];

    chat.messages.push({ role: 'user', text, timestamp: new Date().toISOString() });
    if (chat.messages.length === 1) {
      chat.title = text.slice(0, 28) + (text.length > 28 ? '…' : '');
    }
    saveConversations(state);

    isLoading = true;
    abortController = new AbortController();
    render();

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
      const updated = loadConversations();
      const target = updated.list.find(c => c.id === updated.activeId);
      if (target) {
        const msgText =
          err?.name === 'AbortError'
            ? 'Generation stopped by user.'
            : String(err?.message || 'Unknown error contacting Gemini API.');
        target.messages.push({
          role: 'model',
          text: msgText,
          isError: err?.name !== 'AbortError',
          timestamp: new Date().toISOString()
        });
        saveConversations(updated);
      }
    } finally {
      isLoading = false;
      abortController = null;
      render();
    }
  };

  const onContextOrConfigUpdate = () => {
    if (!isLoading) render();
  };

  window.addEventListener('nexus:ai-context-updated', onContextOrConfigUpdate);
  window.addEventListener('nexus:ai-config-updated', onContextOrConfigUpdate);

  render();

  return {
    refresh: render,
    destroy() {
      if (abortController) abortController.abort();
      window.removeEventListener('nexus:ai-context-updated', onContextOrConfigUpdate);
      window.removeEventListener('nexus:ai-config-updated', onContextOrConfigUpdate);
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
        <span class="badge badge-teal">AI ASSISTANT</span>
        <h1>NEXUS AI — Operating Systems Tutor</h1>
        <p>Context-aware Gemini tutor aligned with the VTU / MIT Mysore M25BCS301 Operating Systems syllabus.</p>
      </div>
    </div>
    <div id="ai-page-mount" class="ai-page-mount"></div>
  `;
  activeViewInstance = mountChatWidget(container.querySelector('#ai-page-mount'), { compact: false });
}

export function initFloatingAIDrawer() {
  const fab = document.getElementById('ai-fab');
  const drawer = document.getElementById('ai-drawer');
  const drawerMount = document.getElementById('ai-drawer-mount');
  if (!fab || !drawer || !drawerMount) return;

  let drawerInstance = null;

  const openDrawer = () => {
    drawer.classList.remove('hidden');
    fab.setAttribute('aria-expanded', 'true');
    if (!drawerInstance) {
      drawerInstance = mountChatWidget(drawerMount, {
        compact: true,
        onClose: closeDrawer
      });
    } else {
      drawerInstance.refresh();
    }
  };

  const closeDrawer = () => {
    drawer.classList.add('hidden');
    fab.setAttribute('aria-expanded', 'false');
  };

  fab.addEventListener('click', () => {
    if (drawer.classList.contains('hidden')) openDrawer();
    else closeDrawer();
  });
}
