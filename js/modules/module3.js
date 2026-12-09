/**
 * NEXUS OS — Module 03: Process Synchronization & Deadlocks
 * Implements all 8 practicals:
 * 1. Peterson's Solution
 * 2. Binary & Counting Semaphores
 * 3. Producer-Consumer
 * 4. Readers-Writers
 * 5. Dining Philosophers
 * 6. Resource Allocation Graph (RAG)
 * 7. Banker's Algorithm
 * 8. Deadlock Detection & Recovery
 */

import {
  simulatePeterson,
  simulateSemaphore,
  simulateProducerConsumer,
  simulateReadersWriters,
  simulateDiningPhilosophers
} from '../algorithms/synchronization.js';
import {
  runBankersSafety,
  requestResources,
  detectDeadlock,
  analyzeRAG
} from '../algorithms/bankers-algorithm.js';
import {
  createPlaybackController,
  renderPlaybackBarHTML,
  bindPlaybackBar
} from '../simulations/process-simulation.js';
import {
  renderPetersonStepHTML,
  renderProducerConsumerStepHTML,
  renderDiningPhilosophersSVG
} from '../simulations/semaphore-simulation.js';
import { renderRAGSVG } from '../simulations/deadlock-simulation.js';
import { markAttempted, markCompleted, getPracticalStatus } from '../progress.js';
import { escapeHTML, showToast } from '../navigation.js';
import { renderExplanationHTML, bindExplanationToggles } from '../explanations/explanation-component.js';
import { MODULE3_EXPLANATIONS } from '../explanations/module3-explanations.js';
import { setAIContext } from '../ai/nexus-ai-context.js';

const TABS = [
  { key: 'peterson', id: 'm3-peterson', label: "Peterson's" },
  { key: 'semaphores', id: 'm3-semaphores', label: 'Semaphores' },
  { key: 'producer-consumer', id: 'm3-producer-consumer', label: 'Producer-Consumer' },
  { key: 'readers-writers', id: 'm3-readers-writers', label: 'Readers-Writers' },
  { key: 'dining-philosophers', id: 'm3-dining-philosophers', label: 'Dining Philosophers' },
  { key: 'rag', id: 'm3-rag', label: 'RAG' },
  { key: 'bankers', id: 'm3-bankers', label: "Banker's" },
  { key: 'deadlock-recovery', id: 'm3-deadlock-recovery', label: 'Detection & Recovery' }
];

let activeController = null;

export function destroyModule3() {
  if (activeController) {
    activeController.destroy();
    activeController = null;
  }
}

export function renderModule3(container, params = {}) {
  destroyModule3();
  const initialTab = TABS.some(t => t.key === params.tab) ? params.tab : 'peterson';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <span class="badge badge-teal">MODULE 03</span>
        <h1>Synchronization & Deadlocks</h1>
        <p>Interactive critical-section protocols, classical synchronization problems, RAG cycle detection, and Banker's safety checks.</p>
      </div>
      <div class="header-verify" id="m3-header-verify"></div>
    </div>

    <div class="tabs-bar" id="m3-tabs">
      ${TABS.map(
        t => `<button class="tab-btn ${t.key === initialTab ? 'active' : ''}" data-tab="${t.key}">${escapeHTML(t.label)}</button>`
      ).join('')}
    </div>

    <div id="m3-content"></div>
    <div id="m3-explanation"></div>
  `;

  const syncHeaderVerify = practicalId => {
    const hv = container.querySelector('#m3-header-verify');
    if (!hv || !practicalId) return;
    const st = getPracticalStatus(practicalId);
    hv.innerHTML = `
      <span class="badge ${st === 'completed' ? 'badge-success' : st === 'attempted' ? 'badge-info' : ''}" id="m3-st-${practicalId}">${st.toUpperCase()}</span>
      <button type="button" class="btn btn-teal btn-sm" id="m3-done-${practicalId}" ${st === 'completed' ? 'disabled' : ''}>
        ${st === 'completed' ? 'Completed' : 'Mark Practical Completed'}
      </button>
    `;
    const btn = document.getElementById(`m3-done-${practicalId}`);
    if (btn) {
      btn.onclick = () => {
        markCompleted(practicalId);
        syncHeaderVerify(practicalId);
        showToast('Practical marked completed!');
      };
    }
  };

  const switchTab = key => {
    destroyModule3();
    container.querySelectorAll('#m3-tabs .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === key));
    const tabMeta = TABS.find(t => t.key === key);
    if (tabMeta) {
      syncHeaderVerify(tabMeta.id);
      setAIContext({
        module: 'Module 03: Synchronization & Deadlocks',
        practicalId: tabMeta.id,
        practicalTitle: tabMeta.label,
        algorithm: tabMeta.label,
        inputs: null,
        output: null
      });
    }
    const expEl = container.querySelector('#m3-explanation');
    if (tabMeta && expEl) {
      expEl.innerHTML = renderExplanationHTML(tabMeta.id, MODULE3_EXPLANATIONS[tabMeta.id]);
      bindExplanationToggles(expEl);
    }
    const el = container.querySelector('#m3-content');
    if (key === 'peterson') renderPetersonTab(el);
    else if (key === 'semaphores') renderSemaphoresTab(el);
    else if (key === 'producer-consumer') renderProducerConsumerTab(el);
    else if (key === 'readers-writers') renderReadersWritersTab(el);
    else if (key === 'dining-philosophers') renderDiningTab(el);
    else if (key === 'rag') renderRAGTab(el);
    else if (key === 'bankers') renderBankersTab(el);
    else renderDetectionTab(el);
  };

  container.querySelectorAll('#m3-tabs .tab-btn').forEach(btn => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });

  switchTab(initialTab);
}

function completionFooterHTML() {
  return '';
}

function bindCompletionFooter() {}

function renderPetersonTab(el) {
  const sequence = ['P0_ENTER', 'P1_ENTER', 'P0_EXIT', 'P1_EXIT'];
  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">Peterson's 2-Process Solution</h3>
        <p class="card-subtitle">Build an execution sequence for P0 and P1 to verify mutual exclusion.</p>
        <div class="form-group" style="margin-top:12px;">
          <label class="form-label" for="m3-pet-seq">Execution Sequence</label>
          <select id="m3-pet-seq" class="form-select">
            <option value="P0_ENTER,P1_ENTER,P0_EXIT,P1_EXIT">Contention: P0 enters → P1 tries → P0 exits → P1 enters</option>
            <option value="P1_ENTER,P0_ENTER,P1_EXIT,P0_EXIT">Reverse Contention: P1 enters → P0 tries → P1 exits</option>
            <option value="P0_ENTER,P0_EXIT,P1_ENTER,P1_EXIT">Sequential: P0 enters &amp; exits → P1 enters &amp; exits</option>
          </select>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="m3-pet-load">Load Simulation</button>
      </div>
      <div class="card">
        <h3 class="card-title">Critical Section State Trace</h3>
        ${renderPlaybackBarHTML('m3-pet', 'Step')}
        <div id="m3-pet-view"></div>
      </div>
    </div>
    ${completionFooterHTML('m3-peterson')}
  `;
  bindCompletionFooter('m3-peterson');

  const load = () => {
    destroyModule3();
    const seq = document.getElementById('m3-pet-seq').value.split(',');
    const steps = simulatePeterson(seq);
    markAttempted('m3-peterson');
    const view = document.getElementById('m3-pet-view');
    let syncBar = null;
    activeController = createPlaybackController({
      totalSteps: steps.length,
      onStep: s => {
        const idx = s === 0 ? 0 : s - 1;
        view.innerHTML = renderPetersonStepHTML(steps[idx]);
      },
      onStateChange: st => syncBar && syncBar(st)
    });
    syncBar = bindPlaybackBar('m3-pet', activeController, 'Step');
    view.innerHTML = renderPetersonStepHTML(steps[0]);
  };

  document.getElementById('m3-pet-load').onclick = load;
  load();
}

function renderSemaphoresTab(el) {
  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">Semaphore Configuration</h3>
        <div class="form-group">
          <label class="form-label" for="m3-sem-type">Semaphore Type</label>
          <select id="m3-sem-type" class="form-select">
            <option value="counting">Counting Semaphore</option>
            <option value="binary">Binary Semaphore (Mutex)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="m3-sem-init">Initial Value (S)</label>
          <input type="number" id="m3-sem-init" class="form-input" min="0" max="10" value="2" />
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="m3-sem-load">Run Semaphore Trace</button>
      </div>
      <div class="card">
        <h3 class="card-title">wait(S) / signal(S) Execution</h3>
        ${renderPlaybackBarHTML('m3-sem', 'Op')}
        <div id="m3-sem-view"></div>
      </div>
    </div>
    ${completionFooterHTML('m3-semaphores')}
  `;
  bindCompletionFooter('m3-semaphores');

  const ops = [
    { op: 'wait', process: 'P1' },
    { op: 'wait', process: 'P2' },
    { op: 'wait', process: 'P3' },
    { op: 'wait', process: 'P4' },
    { op: 'signal', process: 'P1' },
    { op: 'signal', process: 'P2' }
  ];

  const load = () => {
    destroyModule3();
    const isBinary = document.getElementById('m3-sem-type').value === 'binary';
    const initVal = Number(document.getElementById('m3-sem-init').value);
    const steps = simulateSemaphore(ops, initVal, isBinary);
    markAttempted('m3-semaphores');
    const view = document.getElementById('m3-sem-view');
    let syncBar = null;
    activeController = createPlaybackController({
      totalSteps: steps.length,
      onStep: s => {
        const st = steps[s === 0 ? 0 : s - 1];
        view.innerHTML = `
          <div class="grid-3" style="margin-bottom:14px;">
            <div class="metric-card"><div class="metric-label">Semaphore S</div><div class="metric-value">${st.value}</div></div>
            <div class="metric-card"><div class="metric-label">Active Holders</div><div class="metric-value" style="font-size:1rem;">${st.activeHolders.length ? st.activeHolders.join(', ') : 'None'}</div></div>
            <div class="metric-card"><div class="metric-label">Blocked Queue</div><div class="metric-value" style="font-size:1rem;">${st.blockedQueue.length ? st.blockedQueue.join(', ') : 'Empty'}</div></div>
          </div>
          <div class="callout callout-info"><strong>${escapeHTML(st.op)}:</strong> ${escapeHTML(st.note)}</div>
        `;
      },
      onStateChange: st => syncBar && syncBar(st)
    });
    syncBar = bindPlaybackBar('m3-sem', activeController, 'Op');
    activeController.stepForward();
  };

  document.getElementById('m3-sem-load').onclick = load;
  load();
}

function renderProducerConsumerTab(el) {
  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">Bounded Buffer Settings</h3>
        <div class="form-group">
          <label class="form-label" for="m3-pc-cap">Buffer Capacity (1–10)</label>
          <input type="number" id="m3-pc-cap" class="form-input" min="1" max="10" value="4" />
        </div>
        <div class="form-group">
          <label class="form-label" for="m3-pc-seq">Scenario</label>
          <select id="m3-pc-seq" class="form-select">
            <option value="PRODUCE,PRODUCE,CONSUME,PRODUCE,PRODUCE,PRODUCE,CONSUME,CONSUME">Overflow &amp; Normal Flow</option>
            <option value="CONSUME,PRODUCE,PRODUCE,CONSUME,CONSUME,CONSUME">Underflow &amp; Recovery</option>
          </select>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="m3-pc-load">Simulate Buffer</button>
      </div>
      <div class="card">
        <h3 class="card-title">Producer-Consumer Synchronization</h3>
        ${renderPlaybackBarHTML('m3-pc', 'Step')}
        <div id="m3-pc-view"></div>
      </div>
    </div>
    ${completionFooterHTML('m3-producer-consumer')}
  `;
  bindCompletionFooter('m3-producer-consumer');

  const load = () => {
    destroyModule3();
    const cap = Number(document.getElementById('m3-pc-cap').value);
    const seq = document.getElementById('m3-pc-seq').value.split(',');
    const steps = simulateProducerConsumer(cap, seq);
    markAttempted('m3-producer-consumer');
    const view = document.getElementById('m3-pc-view');
    let syncBar = null;
    activeController = createPlaybackController({
      totalSteps: steps.length,
      onStep: s => {
        const st = steps[s === 0 ? 0 : s - 1];
        view.innerHTML = renderProducerConsumerStepHTML(st);
      },
      onStateChange: st => syncBar && syncBar(st)
    });
    syncBar = bindPlaybackBar('m3-pc', activeController, 'Step');
    view.innerHTML = renderProducerConsumerStepHTML(steps[0]);
  };

  document.getElementById('m3-pc-load').onclick = load;
  load();
}

function renderReadersWritersTab(el) {
  const actions = [
    { type: 'READ_START', id: 'R1' },
    { type: 'READ_START', id: 'R2' },
    { type: 'WRITE_START', id: 'W1' },
    { type: 'READ_END', id: 'R1' },
    { type: 'READ_END', id: 'R2' },
    { type: 'WRITE_START', id: 'W1' },
    { type: 'WRITE_END', id: 'W1' }
  ];

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Readers-Writers Problem (First Readers-Writers)</h3>
          <p class="card-subtitle">Multiple readers may read concurrently; writers require exclusive access via <code>rw_mutex</code>.</p>
        </div>
      </div>
      ${renderPlaybackBarHTML('m3-rw', 'Event')}
      <div id="m3-rw-view"></div>
    </div>
    ${completionFooterHTML('m3-readers-writers')}
  `;
  bindCompletionFooter('m3-readers-writers');

  const steps = simulateReadersWriters(actions);
  markAttempted('m3-readers-writers');
  const view = document.getElementById('m3-rw-view');
  let syncBar = null;
  activeController = createPlaybackController({
    totalSteps: steps.length,
    onStep: s => {
      const st = steps[s === 0 ? 0 : s - 1];
      view.innerHTML = `
        <div class="grid-3" style="margin-bottom:14px;">
          <div class="metric-card"><div class="metric-label">readCount</div><div class="metric-value">${st.readCount}</div></div>
          <div class="metric-card"><div class="metric-label">rw_mutex</div><div class="metric-value">${st.rwMutex}</div></div>
          <div class="metric-card"><div class="metric-label">Active Writer</div><div class="metric-value" style="font-size:1.1rem;">${st.activeWriter || 'None'}</div></div>
        </div>
        <p><strong>Active Readers:</strong> ${st.activeReaders.length ? st.activeReaders.join(', ') : 'None'}</p>
        <div class="callout callout-info"><strong>${escapeHTML(st.action)}:</strong> ${escapeHTML(st.note)}</div>
      `;
    },
    onStateChange: st => syncBar && syncBar(st)
  });
  syncBar = bindPlaybackBar('m3-rw', activeController, 'Event');
  activeController.stepForward();
}

function renderDiningTab(el) {
  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">Dining Philosophers Strategy</h3>
        <div class="form-group">
          <label class="form-label" for="m3-dp-strat">Fork Acquisition Strategy</label>
          <select id="m3-dp-strat" class="form-select">
            <option value="asymmetric">Asymmetric (Even: Left→Right, Odd: Right→Left) — Deadlock-Free</option>
            <option value="naive">Naive (All pick Left fork first) — Demonstrates Deadlock</option>
          </select>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="m3-dp-load">Load Table Simulation</button>
      </div>
      <div class="card">
        <h3 class="card-title">Circular Table State</h3>
        ${renderPlaybackBarHTML('m3-dp', 'Step')}
        <div id="m3-dp-view"></div>
      </div>
    </div>
    ${completionFooterHTML('m3-dining-philosophers')}
  `;
  bindCompletionFooter('m3-dining-philosophers');

  const load = () => {
    destroyModule3();
    const strat = document.getElementById('m3-dp-strat').value;
    const steps = simulateDiningPhilosophers(strat, 8);
    markAttempted('m3-dining-philosophers');
    const view = document.getElementById('m3-dp-view');
    let syncBar = null;
    activeController = createPlaybackController({
      totalSteps: steps.length,
      onStep: s => {
        const st = steps[s === 0 ? 0 : s - 1];
        view.innerHTML = renderDiningPhilosophersSVG(st);
      },
      onStateChange: st => syncBar && syncBar(st)
    });
    syncBar = bindPlaybackBar('m3-dp', activeController, 'Step');
    view.innerHTML = renderDiningPhilosophersSVG(steps[0]);
  };

  document.getElementById('m3-dp-load').onclick = load;
  load();
}

function renderRAGTab(el) {
  const processes = ['P0', 'P1', 'P2'];
  const resources = [
    { id: 'R0', instances: 1 },
    { id: 'R1', instances: 1 }
  ];
  let edges = [
    { from: 'P0', to: 'R0' },
    { from: 'R0', to: 'P1' },
    { from: 'P1', to: 'R1' },
    { from: 'R1', to: 'P0' }
  ];

  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">RAG Edge Builder</h3>
        <p class="card-subtitle">Process → Resource = Request; Resource → Process = Assignment.</p>
        <div class="form-row" style="margin-top:12px;">
          <div class="form-group">
            <label class="form-label" for="m3-rag-from">From</label>
            <select id="m3-rag-from" class="form-select">
              <option>P0</option><option>P1</option><option>P2</option><option>R0</option><option>R1</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="m3-rag-to">To</label>
            <select id="m3-rag-to" class="form-select">
              <option>R0</option><option>R1</option><option>P0</option><option>P1</option><option>P2</option>
            </select>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" id="m3-rag-add">Add Edge</button>
          <button type="button" class="btn btn-secondary btn-sm" id="m3-rag-clear">Clear Edges</button>
        </div>
        <div id="m3-rag-edges" style="margin-top:12px;"></div>
      </div>

      <div class="card">
        <h3 class="card-title">Resource Allocation Graph & Cycle Detection</h3>
        <div id="m3-rag-svg"></div>
        <div id="m3-rag-result" style="margin-top:12px;"></div>
      </div>
    </div>
    ${completionFooterHTML('m3-rag')}
  `;
  bindCompletionFooter('m3-rag');

  const update = () => {
    markAttempted('m3-rag');
    const analysis = analyzeRAG(processes, resources, edges);
    document.getElementById('m3-rag-svg').innerHTML = renderRAGSVG(processes, resources, edges, analysis.cycle);
    document.getElementById('m3-rag-result').innerHTML = `
      <div class="callout ${analysis.hasCycle ? 'callout-warning' : 'callout-info'}">
        <strong>${analysis.status}:</strong> ${escapeHTML(analysis.explanation)}
      </div>
    `;
    document.getElementById('m3-rag-edges').innerHTML = edges.length
      ? edges
          .map(
            (e, idx) =>
              `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;font-family:monospace;font-size:0.82rem;">
                <span>${e.from} → ${e.to}</span>
                <button type="button" class="btn btn-ghost btn-sm" data-del="${idx}">×</button>
              </div>`
          )
          .join('')
      : '<p class="card-subtitle">No edges added.</p>';

    document.querySelectorAll('#m3-rag-edges button[data-del]').forEach(b => {
      b.onclick = () => {
        edges.splice(Number(b.dataset.del), 1);
        update();
      };
    });
  };

  document.getElementById('m3-rag-add').onclick = () => {
    const from = document.getElementById('m3-rag-from').value;
    const to = document.getElementById('m3-rag-to').value;
    if (from[0] === to[0]) {
      showToast('RAG is bipartite: connect Process ↔ Resource.');
      return;
    }
    if (!edges.some(e => e.from === from && e.to === to)) {
      edges.push({ from, to });
    }
    update();
  };

  document.getElementById('m3-rag-clear').onclick = () => {
    edges = [];
    update();
  };

  update();
}

function renderBankersTab(el) {
  // Standard Silberschatz 5-process, 3-resource example
  let allocation = [
    [0, 1, 0],
    [2, 0, 0],
    [3, 0, 2],
    [2, 1, 1],
    [0, 0, 2]
  ];
  let max = [
    [7, 5, 3],
    [3, 2, 2],
    [9, 0, 2],
    [2, 2, 2],
    [4, 3, 3]
  ];
  let available = [3, 3, 2];

  el.innerHTML = `
    <div class="card" style="margin-bottom:16px;">
      <div class="card-header">
        <div>
          <h3 class="card-title">Banker's Algorithm — Safety & Resource Request</h3>
          <p class="card-subtitle">Edit Allocation, Max, and Available vectors (3 resources: A, B, C).</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="m3-bank-run">Run Safety Algorithm</button>
      </div>
      <div class="form-group">
        <label class="form-label">Available Vector [A, B, C] (comma-separated)</label>
        <input id="m3-bank-avail" class="form-input" style="max-width:220px;" value="3, 3, 2" />
      </div>
      <div class="grid-2" id="m3-bank-matrices"></div>
      <div id="m3-bank-error"></div>
    </div>

    <div class="card">
      <h3 class="card-title">Safety Sequence & Resource-Request Tester</h3>
      <div id="m3-bank-result" style="margin-bottom:14px;"></div>
      <div class="form-row" style="max-width:460px;align-items:end;">
        <div class="form-group" style="margin:0;">
          <label class="form-label">Process</label>
          <select id="m3-req-proc" class="form-select">
            <option value="0">P0</option><option value="1" selected>P1</option><option value="2">P2</option><option value="3">P3</option><option value="4">P4</option>
          </select>
        </div>
        <div class="form-group" style="margin:0;">
          <label class="form-label">Request [A, B, C]</label>
          <input id="m3-req-vec" class="form-input" value="1, 0, 2" />
        </div>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" id="m3-req-btn" style="margin-top:10px;">Test Resource Request</button>
      <div id="m3-req-out" style="margin-top:12px;"></div>
    </div>
    ${completionFooterHTML('m3-bankers')}
  `;
  bindCompletionFooter('m3-bankers');

  const renderMatrices = () => {
    const matRow = (title, matrix, idPrefix) => `
      <div>
        <div class="form-label">${title}</div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Proc</th><th>A</th><th>B</th><th>C</th></tr></thead>
            <tbody>
              ${matrix
                .map(
                  (row, i) => `
                <tr>
                  <td class="mono">P${i}</td>
                  ${row
                    .map(
                      (val, j) =>
                        `<td><input type="number" min="0" class="form-input form-input-sm" style="width:52px" data-mat="${idPrefix}" data-i="${i}" data-j="${j}" value="${val}" /></td>`
                    )
                    .join('')}
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('m3-bank-matrices').innerHTML =
      matRow('Allocation Matrix', allocation, 'alloc') + matRow('Max Matrix', max, 'max');

    document.querySelectorAll('#m3-bank-matrices input').forEach(inp => {
      inp.onchange = () => {
        const i = Number(inp.dataset.i);
        const j = Number(inp.dataset.j);
        const val = Number(inp.value);
        if (inp.dataset.mat === 'alloc') allocation[i][j] = val;
        else max[i][j] = val;
      };
    });
  };

  const runSafety = () => {
    const errEl = document.getElementById('m3-bank-error');
    errEl.innerHTML = '';
    try {
      available = document
        .getElementById('m3-bank-avail')
        .value.split(',')
        .map(s => Number(s.trim()));
      if (available.length !== 3 || available.some(n => !Number.isFinite(n) || n < 0)) {
        throw new Error('Available vector must have 3 non-negative numbers.');
      }
      const res = runBankersSafety(allocation, max, available);
      markAttempted('m3-bankers');

      document.getElementById('m3-bank-result').innerHTML = `
        <div class="callout ${res.safe ? 'callout-info' : 'callout-warning'}" style="margin-bottom:12px;">
          <strong>${res.safe ? 'SAFE STATE' : 'UNSAFE STATE'}:</strong>
          ${res.safe ? `Safe sequence: &lt;${res.sequence.join(' → ')}&gt;` : 'No safe sequence exists.'}
        </div>
        <div class="log-console">
          ${res.steps.map(s => `<div class="log-entry">• ${escapeHTML(s.note)}</div>`).join('')}
        </div>
      `;
    } catch (err) {
      errEl.innerHTML = `<div class="form-error">${escapeHTML(err.message)}</div>`;
    }
  };

  document.getElementById('m3-bank-run').onclick = runSafety;
  document.getElementById('m3-req-btn').onclick = () => {
    try {
      const pIdx = Number(document.getElementById('m3-req-proc').value);
      const req = document
        .getElementById('m3-req-vec')
        .value.split(',')
        .map(s => Number(s.trim()));
      if (req.length !== 3 || req.some(n => !Number.isFinite(n) || n < 0)) {
        throw new Error('Request vector must have 3 non-negative numbers.');
      }
      const res = requestResources(allocation, max, available, pIdx, req);
      document.getElementById('m3-req-out').innerHTML = `
        <div class="callout ${res.granted ? 'callout-info' : 'callout-warning'}">
          ${escapeHTML(res.reason)}
        </div>
      `;
    } catch (err) {
      document.getElementById('m3-req-out').innerHTML = `<div class="form-error">${escapeHTML(err.message)}</div>`;
    }
  };

  renderMatrices();
  runSafety();
}

function renderDetectionTab(el) {
  const allocation = [
    [0, 1, 0],
    [2, 0, 0],
    [3, 0, 3],
    [2, 1, 1],
    [0, 0, 2]
  ];
  const request = [
    [0, 0, 0],
    [2, 0, 2],
    [0, 0, 1],
    [1, 0, 0],
    [0, 0, 2]
  ];
  const available = [0, 0, 0];

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Deadlock Detection & Recovery</h3>
          <p class="card-subtitle">Detects deadlocked processes from Allocation, Request, and Available matrices and simulates victim termination.</p>
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-primary btn-sm" id="m3-det-run">Detect Deadlock</button>
          <button type="button" class="btn btn-danger btn-sm" id="m3-det-recover">Recover (Terminate Victim)</button>
        </div>
      </div>
      <div id="m3-det-out"></div>
    </div>
    ${completionFooterHTML('m3-deadlock-recovery')}
  `;
  bindCompletionFooter('m3-deadlock-recovery');

  let currentReq = request.map(r => [...r]);
  let currentAlloc = allocation.map(r => [...r]);
  let currentAvail = [...available];

  const run = () => {
    markAttempted('m3-deadlock-recovery');
    const res = detectDeadlock(currentAlloc, currentReq, currentAvail);
    document.getElementById('m3-det-out').innerHTML = `
      <div class="callout ${res.deadlocked ? 'callout-warning' : 'callout-info'}" style="margin-bottom:12px;">
        <strong>${res.deadlocked ? 'DEADLOCK DETECTED' : 'NO DEADLOCK'}:</strong>
        ${
          res.deadlocked
            ? `Deadlocked processes: ${res.deadlockedProcesses.join(', ')}`
            : `All processes can finish: &lt;${res.safeSequence.join(' → ')}&gt;`
        }
      </div>
      <div class="log-console">
        ${res.steps.map(s => `<div class="log-entry">• ${escapeHTML(s.note)}</div>`).join('')}
      </div>
    `;
    return res;
  };

  document.getElementById('m3-det-run').onclick = () => {
    currentReq = request.map(r => [...r]);
    currentAlloc = allocation.map(r => [...r]);
    currentAvail = [...available];
    run();
  };

  document.getElementById('m3-det-recover').onclick = () => {
    const res = detectDeadlock(currentAlloc, currentReq, currentAvail);
    if (!res.deadlocked) {
      showToast('System is not deadlocked.');
      return;
    }
    const victimName = res.deadlockedProcesses[0];
    const vIdx = Number(victimName.replace('P', ''));
    for (let j = 0; j < currentAvail.length; j++) {
      currentAvail[j] += currentAlloc[vIdx][j];
      currentAlloc[vIdx][j] = 0;
      currentReq[vIdx][j] = 0;
    }
    showToast(`Terminated ${victimName} and reclaimed its resources.`);
    run();
  };

  run();
}
