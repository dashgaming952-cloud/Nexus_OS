/**
 * NEXUS OS — Core Application Views
 * Landing, Dashboard, Practical Laboratory, Algorithm Playground, Progress Tracker, Settings
 */

import {
  MODULES_CATALOG,
  getAllPracticals,
  getModuleProgress,
  getOverallProgress,
  getPracticalStatus
} from './progress.js';
import {
  loadState,
  getSettings,
  updateSettings,
  resetProgress,
  exportStateJSON
} from './storage.js';
import {
  loadAIConfig,
  saveAIConfig,
  clearAIConfig,
  testGeminiConnection
} from './ai/nexus-ai-service.js';
import { navigateTo, escapeHTML, showToast } from './navigation.js';
import {
  fcfs,
  sjf,
  srtf,
  priorityNonPreemptive,
  priorityPreemptive,
  roundRobin,
  multilevelQueue,
  multilevelFeedbackQueue
} from './algorithms/cpu-scheduling.js';
import { runPageReplacement } from './algorithms/page-replacement.js';
import { runDiskScheduling } from './algorithms/disk-scheduling.js';

export function renderLandingView(container) {
  const overall = getOverallProgress();

  container.innerHTML = `
    <section class="landing-hero">
      <div class="hero-eyebrow">STATIC CLIENT-SIDE OS ENGINEERING WORKBENCH</div>
      <h1 class="hero-title">Master Operating Systems through deterministic, real-time browser simulations.</h1>
      <p class="hero-lead">
        NEXUS OS implements ${overall.total} interactive practicals across 5 core OS modules—CPU scheduling,
        synchronization, deadlocks, virtual memory, and disk I/O—running 100% locally in vanilla JavaScript.
      </p>
      <div class="hero-actions">
        <button type="button" class="btn btn-primary" id="land-go-dash">Open Dashboard</button>
        <button type="button" class="btn btn-secondary" id="land-go-lab">Practical Laboratory</button>
        <button type="button" class="btn btn-secondary" id="land-go-play">Algorithm Playground</button>
      </div>
    </section>

    <div class="callout callout-info" style="margin-bottom: 24px;">
      <strong>Local-Only Persistence:</strong> Your progress (${overall.completed}/${overall.total} completed) and settings are saved
      locally in your browser via <code>localStorage</code>. No account is required and data is not synchronized across devices.
    </div>

    <h2 style="font-size:1.15rem;margin-bottom:14px;">Curriculum Architecture (5 Modules)</h2>
    <div class="grid-3">
      ${MODULES_CATALOG.map(m => {
        const prog = getModuleProgress(m.id);
        return `
          <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="badge badge-teal">MODULE ${m.number}</span>
                <span class="mono" style="font-size:0.78rem;color:var(--text-muted);">${prog.completed}/${prog.total} done</span>
              </div>
              <h3 class="card-title">${escapeHTML(m.title)}</h3>
              <p class="card-subtitle" style="margin:8px 0 14px;">${escapeHTML(m.description)}</p>
            </div>
            <div>
              <div class="progress-track" style="margin-bottom:12px;">
                <div class="progress-fill" style="width:${prog.percent}%"></div>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" data-open-mod="${m.id}" style="width:100%;">
                Launch Module ${m.number}
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  document.getElementById('land-go-dash').onclick = () => navigateTo('dashboard');
  document.getElementById('land-go-lab').onclick = () => navigateTo('lab');
  document.getElementById('land-go-play').onclick = () => navigateTo('playground');
  container.querySelectorAll('button[data-open-mod]').forEach(btn => {
    btn.onclick = () => navigateTo(btn.dataset.openMod);
  });
}

export function renderDashboardView(container) {
  const overall = getOverallProgress();
  const state = loadState();

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Engineering Dashboard</h1>
        <p>Track module mastery, recent simulations, and jump directly into any practical.</p>
      </div>
      <button type="button" class="btn btn-primary btn-sm" id="dash-open-play">Compare Algorithms</button>
    </div>

    <div class="grid-4" style="margin-bottom:24px;">
      <div class="metric-card">
        <div class="metric-label">Overall Completion</div>
        <div class="metric-value">${overall.percent}%</div>
        <div class="metric-note">${overall.completed} of ${overall.total} practicals</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Attempted</div>
        <div class="metric-value">${overall.attempted}</div>
        <div class="metric-note">Simulations executed</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Modules Active</div>
        <div class="metric-value">5</div>
        <div class="metric-note">Full OS curriculum</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Storage Mode</div>
        <div class="metric-value" style="font-size:1.1rem;">localStorage</div>
        <div class="metric-note">Browser-local only</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 class="card-title">Module-Wise Mastery</h3>
        <div style="display:flex;flex-direction:column;gap:14px;margin-top:14px;">
          ${MODULES_CATALOG.map(m => {
            const p = getModuleProgress(m.id);
            return `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:4px;">
                  <a href="#${m.id}" style="font-weight:600;">${m.number}. ${escapeHTML(m.title)}</a>
                  <span class="mono">${p.completed}/${p.total} (${p.percent}%)</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${p.percent}%"></div></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Recent Activity</h3>
        <div class="log-console" style="margin-top:12px;max-height:260px;">
          ${
            state.activities.length
              ? state.activities
                  .slice(0, 12)
                  .map(
                    a => `<div class="log-entry">
                      <span class="badge ${a.action === 'completed' ? 'badge-success' : 'badge-info'}">${a.action.toUpperCase()}</span>
                      <strong>${escapeHTML(a.label)}</strong>
                      <span style="opacity:0.65;font-size:0.72rem;">(${new Date(a.timestamp).toLocaleTimeString()})</span>
                    </div>`
                  )
                  .join('')
              : '<p class="card-subtitle">No activity recorded yet. Launch any module to begin.</p>'
          }
        </div>
      </div>
    </div>
  `;

  document.getElementById('dash-open-play').onclick = () => navigateTo('playground');
}

export function renderLabView(container) {
  const all = getAllPracticals();
  let filterMod = 'all';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Practical Laboratory</h1>
        <p>Complete checklist of all ${all.length} OS practicals across Modules 01–05.</p>
      </div>
      <div>
        <select id="lab-filter" class="form-select" style="width:220px;">
          <option value="all">All Modules (${all.length})</option>
          ${MODULES_CATALOG.map(m => `<option value="${m.id}">Module ${m.number}: ${escapeHTML(m.shortTitle)}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr><th>Module</th><th>Practical</th><th>Level</th><th>Status</th><th>Action</th></tr>
        </thead>
        <tbody id="lab-tbody"></tbody>
      </table>
    </div>
  `;

  const renderRows = () => {
    const filtered = filterMod === 'all' ? all : all.filter(p => p.moduleId === filterMod);
    document.getElementById('lab-tbody').innerHTML = filtered
      .map(p => {
        const st = getPracticalStatus(p.id);
        const badgeCls = st === 'completed' ? 'badge-success' : st === 'attempted' ? 'badge-info' : '';
        return `
          <tr>
            <td class="mono">M${p.moduleNumber}</td>
            <td><strong>${escapeHTML(p.title)}</strong></td>
            <td><span class="badge">${escapeHTML(p.difficulty)}</span></td>
            <td><span class="badge ${badgeCls}">${st.toUpperCase()}</span></td>
            <td>
              <button type="button" class="btn btn-secondary btn-sm" data-route="${p.route}" data-tab="${p.tab}">
                Open Lab
              </button>
            </td>
          </tr>
        `;
      })
      .join('');

    document.querySelectorAll('#lab-tbody button[data-route]').forEach(btn => {
      btn.onclick = () => navigateTo(btn.dataset.route, { tab: btn.dataset.tab });
    });
  };

  document.getElementById('lab-filter').onchange = e => {
    filterMod = e.target.value;
    renderRows();
  };

  renderRows();
}

export function renderPlaygroundView(container) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Algorithm Playground</h1>
        <p>Benchmark multiple OS algorithms side-by-side on identical workloads.</p>
      </div>
    </div>

    <div class="tabs-bar" id="pg-tabs">
      <button class="tab-btn active" data-mode="cpu">CPU Scheduling Benchmark</button>
      <button class="tab-btn" data-mode="page">Page Replacement Benchmark</button>
      <button class="tab-btn" data-mode="disk">Disk Scheduling Benchmark</button>
    </div>

    <div id="pg-body"></div>
  `;

  const switchMode = mode => {
    container.querySelectorAll('#pg-tabs .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
    const body = document.getElementById('pg-body');

    if (mode === 'cpu') {
      const sample = [
        { pid: 'P1', at: 0, bt: 8, priority: 2, queue: 0 },
        { pid: 'P2', at: 1, bt: 4, priority: 1, queue: 0 },
        { pid: 'P3', at: 2, bt: 9, priority: 3, queue: 1 },
        { pid: 'P4', at: 3, bt: 5, priority: 2, queue: 2 }
      ];
      const rows = [
        ['FCFS', fcfs(sample)],
        ['SJF', sjf(sample)],
        ['SRTF', srtf(sample)],
        ['Priority (NP)', priorityNonPreemptive(sample)],
        ['Priority (P)', priorityPreemptive(sample)],
        ['Round Robin (q=3)', roundRobin(sample, 3)],
        ['MLQ (q=3)', multilevelQueue(sample, 3)],
        ['MLFQ (3,6)', multilevelFeedbackQueue(sample, 3, 6)]
      ];
      body.innerHTML = `
        <div class="card">
          <h3 class="card-title">Workload: P1(0,8), P2(1,4), P3(2,9), P4(3,5)</h3>
          <div class="table-wrap" style="margin-top:12px;">
            <table class="data-table">
              <thead><tr><th>Algorithm</th><th>Avg TAT</th><th>Avg WT</th><th>Avg RT</th><th>CPU Util</th><th>Throughput</th></tr></thead>
              <tbody>
                ${rows
                  .map(
                    ([name, res]) => `<tr>
                      <td><strong>${name}</strong></td>
                      <td class="mono">${res.averages.avgTat}</td>
                      <td class="mono">${res.averages.avgWt}</td>
                      <td class="mono">${res.averages.avgRt}</td>
                      <td class="mono">${res.averages.cpuUtil}%</td>
                      <td class="mono">${res.averages.throughput}</td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (mode === 'page') {
      const refs = '7 0 1 2 0 3 0 4 2 3 0 3 2';
      const algos = ['fifo', 'optimal', 'lru', 'second-chance', 'lfu', 'mfu'];
      body.innerHTML = `
        <div class="card">
          <div class="form-row" style="max-width:520px;align-items:end;margin-bottom:14px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Reference String</label>
              <input id="pg-pr-refs" class="form-input" value="${refs}" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Frames</label>
              <input type="number" id="pg-pr-frames" class="form-input" min="1" max="10" value="3" />
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="pg-pr-run">Compare All 6</button>
          <div class="table-wrap" id="pg-pr-table" style="margin-top:14px;"></div>
        </div>
      `;
      const runPR = () => {
        try {
          const rStr = document.getElementById('pg-pr-refs').value;
          const fCnt = Number(document.getElementById('pg-pr-frames').value);
          const results = algos.map(a => runPageReplacement(rStr, fCnt, a));
          document.getElementById('pg-pr-table').innerHTML = `
            <table class="data-table">
              <thead><tr><th>Algorithm</th><th>Page Faults</th><th>Page Hits</th><th>Fault Rate</th><th>Hit Rate</th></tr></thead>
              <tbody>
                ${results
                  .map(
                    r => `<tr>
                      <td class="mono"><strong>${r.algorithm.toUpperCase()}</strong></td>
                      <td class="mono">${r.faults}</td>
                      <td class="mono">${r.hits}</td>
                      <td class="mono">${r.faultRate}%</td>
                      <td class="mono">${r.hitRate}%</td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          `;
        } catch (err) {
          document.getElementById('pg-pr-table').innerHTML = `<div class="form-error">${escapeHTML(err.message)}</div>`;
        }
      };
      document.getElementById('pg-pr-run').onclick = runPR;
      runPR();
    } else {
      const algos = ['fcfs', 'sstf', 'scan', 'cscan', 'look', 'clook'];
      body.innerHTML = `
        <div class="card">
          <div class="form-row" style="max-width:520px;align-items:end;margin-bottom:14px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Request Queue</label>
              <input id="pg-ds-q" class="form-input" value="98, 183, 37, 122, 14, 124, 65, 67" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Initial Head (0–199)</label>
              <input type="number" id="pg-ds-h" class="form-input" min="0" max="199" value="53" />
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="pg-ds-run">Compare All 6</button>
          <div class="table-wrap" id="pg-ds-table" style="margin-top:14px;"></div>
        </div>
      `;
      const runDS = () => {
        try {
          const q = document.getElementById('pg-ds-q').value;
          const h = Number(document.getElementById('pg-ds-h').value);
          const results = algos.map(a => runDiskScheduling(q, h, 200, a, 'up'));
          document.getElementById('pg-ds-table').innerHTML = `
            <table class="data-table">
              <thead><tr><th>Algorithm</th><th>Total Seek (cyl)</th><th>Avg Seek</th><th>Sequence</th></tr></thead>
              <tbody>
                ${results
                  .map(
                    r => `<tr>
                      <td class="mono"><strong>${r.algorithm.toUpperCase()}</strong></td>
                      <td class="mono">${r.totalSeek}</td>
                      <td class="mono">${r.avgSeek}</td>
                      <td class="mono" style="font-size:0.76rem;">${r.sequence.join(' → ')}</td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          `;
        } catch (err) {
          document.getElementById('pg-ds-table').innerHTML = `<div class="form-error">${escapeHTML(err.message)}</div>`;
        }
      };
      document.getElementById('pg-ds-run').onclick = runDS;
      runDS();
    }
  };

  container.querySelectorAll('#pg-tabs .tab-btn').forEach(btn => {
    btn.onclick = () => switchMode(btn.dataset.mode);
  });

  switchMode('cpu');
}

export function renderProgressView(container) {
  const overall = getOverallProgress();
  const state = loadState();

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Progress Tracker</h1>
        <p>Detailed completion metrics stored locally in your browser.</p>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" id="prog-export">Export JSON</button>
    </div>

    <div class="grid-3" style="margin-bottom:20px;">
      <div class="metric-card"><div class="metric-label">Completed</div><div class="metric-value">${overall.completed} / ${overall.total}</div></div>
      <div class="metric-card"><div class="metric-label">Attempted</div><div class="metric-value">${overall.attempted}</div></div>
      <div class="metric-card"><div class="metric-label">Mastery</div><div class="metric-value">${overall.percent}%</div></div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 class="card-title">Module Breakdown</h3>
        <div style="display:flex;flex-direction:column;gap:14px;margin-top:12px;">
          ${MODULES_CATALOG.map(m => {
            const p = getModuleProgress(m.id);
            return `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:4px;">
                  <strong>${m.number}. ${escapeHTML(m.title)}</strong>
                  <span class="mono">${p.completed}/${p.total} (${p.percent}%)</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${p.percent}%"></div></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Activity Log</h3>
        <div class="log-console" style="margin-top:12px;max-height:280px;">
          ${
            state.activities.length
              ? state.activities
                  .map(
                    a => `<div class="log-entry">
                      <span class="badge ${a.action === 'completed' ? 'badge-success' : 'badge-info'}">${a.action.toUpperCase()}</span>
                      ${escapeHTML(a.label)}
                    </div>`
                  )
                  .join('')
              : '<p class="card-subtitle">No recorded activities yet.</p>'
          }
        </div>
      </div>
    </div>
  `;

  document.getElementById('prog-export').onclick = () => {
    const blob = new Blob([exportStateJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexus-os-progress.json';
    a.click();
    URL.revokeObjectURL(url);
  };
}

export function renderSettingsView(container) {
  const s = getSettings();
  const aiCfg = loadAIConfig();

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Settings & Local Storage</h1>
        <p>Configure appearance, simulation speed, Gemini AI session credentials, and local browser storage.</p>
      </div>
    </div>

    <div class="grid-2" style="margin-bottom:20px;">
      <div class="card">
        <h3 class="card-title">Preferences</h3>
        <div class="form-group" style="margin-top:12px;">
          <label class="form-label" for="set-theme">Interface Theme</label>
          <select id="set-theme" class="form-select">
            <option value="light" ${s.theme === 'light' ? 'selected' : ''}>Warm Engineering Light (Default)</option>
            <option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>Dark Slate</option>
            <option value="contrast" ${s.theme === 'contrast' ? 'selected' : ''}>High Contrast</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="set-speed">Simulation Playback Speed</label>
          <select id="set-speed" class="form-select">
            <option value="1000" ${s.speedMs === 1000 ? 'selected' : ''}>Slow (1000 ms/step)</option>
            <option value="600" ${s.speedMs === 600 ? 'selected' : ''}>Normal (600 ms/step)</option>
            <option value="250" ${s.speedMs === 250 ? 'selected' : ''}>Fast (250 ms/step)</option>
          </select>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="set-q">Default RR Quantum</label>
            <input type="number" id="set-q" class="form-input" min="1" value="${s.defaultQuantum}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="set-frames">Default Page Frames</label>
            <input type="number" id="set-frames" class="form-input" min="1" max="10" value="${s.defaultFrames}" />
          </div>
        </div>

        <button type="button" class="btn btn-primary btn-sm" id="set-save">Save Preferences</button>
      </div>

      <div class="card">
        <h3 class="card-title">Local Storage & Data Privacy</h3>
        <div class="callout callout-info" style="margin:12px 0;">
          All progress, completed practicals, and preferences are stored exclusively in this browser's
          <code>localStorage</code>. NEXUS OS has no backend, collects zero personal data, and does not sync
          across different browsers or devices.
        </div>
        <button type="button" class="btn btn-danger btn-sm" id="set-reset">Reset All Progress</button>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">NEXUS AI — Gemini API Configuration</h3>
          <p class="card-subtitle">Uses Cloudflare Worker Secrets (<code>/api/gemini</code>) by default, with optional session override.</p>
        </div>
        <span class="badge ${aiCfg.endpoint === '/api/gemini' || aiCfg.keys.length ? 'badge-success' : 'badge-warning'}" id="ai-cfg-badge">
          ${aiCfg.endpoint === '/api/gemini' ? 'CLOUDFLARE SECRETS (/api/gemini)' : aiCfg.keys.length ? `${aiCfg.keys.length} SESSION KEY(S)` : 'NO KEY SET'}
        </span>
      </div>

      <div class="callout callout-info" style="margin-bottom:14px;">
        <strong>Production Mode Active:</strong> When deployed on Cloudflare Workers, NEXUS AI automatically calls
        <code>/api/gemini</code>, which reads your <code>GEMINI_API_KEY_1..3</code> from <strong>Cloudflare Secrets</strong>
        with automatic fallback—no browser API key entry required.
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="ai-model-select">Gemini Model</label>
          <select id="ai-model-select" class="form-select">
            <option value="gemini-3-flash-preview" ${aiCfg.model === 'gemini-3-flash-preview' ? 'selected' : ''}>gemini-3-flash-preview (Recommended)</option>
            <option value="gemini-3.5-flash-lite" ${aiCfg.model === 'gemini-3.5-flash-lite' ? 'selected' : ''}>gemini-3.5-flash-lite</option>
            <option value="gemini-3-pro-preview" ${aiCfg.model === 'gemini-3-pro-preview' ? 'selected' : ''}>gemini-3-pro-preview</option>
            <option value="gemini-3.5-flash" ${aiCfg.model === 'gemini-3.5-flash' ? 'selected' : ''}>gemini-3.5-flash</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="ai-endpoint-input">API Endpoint URL</label>
          <input id="ai-endpoint-input" class="form-input mono" value="${escapeHTML(aiCfg.endpoint)}" />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="ai-keys-input">Optional Local Session Key(s) — only needed if overriding endpoint to direct Google API</label>
        <textarea id="ai-keys-input" class="form-textarea mono" rows="2" placeholder="Leave blank when using Cloudflare Secrets (/api/gemini)...">${escapeHTML(aiCfg.keys.join('\n'))}</textarea>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
        <button type="button" class="btn btn-primary btn-sm" id="ai-cfg-save">Save for Session</button>
        <button type="button" class="btn btn-secondary btn-sm" id="ai-cfg-test">Test API Connection</button>
        <button type="button" class="btn btn-danger btn-sm" id="ai-cfg-clear">Reset to /api/gemini</button>
      </div>
      <div id="ai-cfg-status" style="margin-top:12px;"></div>
    </div>
  `;

  document.getElementById('set-save').onclick = () => {
    const theme = document.getElementById('set-theme').value;
    const speedMs = Number(document.getElementById('set-speed').value);
    const defaultQuantum = Math.max(1, Number(document.getElementById('set-q').value));
    const defaultFrames = Math.max(1, Math.min(10, Number(document.getElementById('set-frames').value)));
    updateSettings({ theme, speedMs, defaultQuantum, defaultFrames });
    showToast('Settings saved.');
  };

  document.getElementById('set-reset').onclick = () => {
    if (window.confirm('Reset all completed and attempted practicals? Settings will be preserved.')) {
      resetProgress(false);
      window.dispatchEvent(new CustomEvent('nexus:progress-updated'));
      showToast('Progress has been reset.');
    }
  };

  const syncBadge = cfg => {
    const badge = document.getElementById('ai-cfg-badge');
    if (badge) {
      const ok = cfg.endpoint === '/api/gemini' || cfg.keys.length > 0;
      badge.className = `badge ${ok ? 'badge-success' : 'badge-warning'}`;
      badge.textContent = cfg.endpoint === '/api/gemini'
        ? 'CLOUDFLARE SECRETS (/api/gemini)'
        : cfg.keys.length
        ? `${cfg.keys.length} SESSION KEY(S)`
        : 'NO KEY SET';
    }
  };

  document.getElementById('ai-cfg-save').onclick = () => {
    const keys = document.getElementById('ai-keys-input').value;
    const model = document.getElementById('ai-model-select').value;
    const endpoint = document.getElementById('ai-endpoint-input').value;
    const saved = saveAIConfig({ keys, model, endpoint });
    syncBadge(saved);
    document.getElementById('ai-cfg-status').innerHTML =
      `<div class="callout callout-info">Saved ${saved.keys.length} key(s) for this browser session.</div>`;
    showToast('Gemini API settings saved for this session.');
  };

  document.getElementById('ai-cfg-test').onclick = async () => {
    const keys = document.getElementById('ai-keys-input').value;
    const model = document.getElementById('ai-model-select').value;
    const endpoint = document.getElementById('ai-endpoint-input').value;
    const saved = saveAIConfig({ keys, model, endpoint });
    syncBadge(saved);
    const statusEl = document.getElementById('ai-cfg-status');
    statusEl.innerHTML = '<div class="callout">Testing Gemini API connection...</div>';
    const res = await testGeminiConnection();
    statusEl.innerHTML = `<div class="callout ${res.ok ? 'callout-info' : 'callout-warning'}">${escapeHTML(res.message)}</div>`;
  };

  document.getElementById('ai-cfg-clear').onclick = () => {
    clearAIConfig();
    const fresh = loadAIConfig();
    document.getElementById('ai-keys-input').value = '';
    document.getElementById('ai-endpoint-input').value = fresh.endpoint;
    syncBadge(fresh);
    document.getElementById('ai-cfg-status').innerHTML =
      '<div class="callout">Reset to default Cloudflare Secrets proxy (<code>/api/gemini</code>).</div>';
    showToast('Reset to /api/gemini.');
  };
}
