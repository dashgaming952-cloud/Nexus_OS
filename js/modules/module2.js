/**
 * NEXUS OS — Module 02: CPU Scheduling
 * Implements interactive UI + playback for all 8 algorithms:
 * FCFS, SJF, SRTF, Non-Preemptive Priority, Preemptive Priority, Round Robin, MLQ, MLFQ
 */

import {
  fcfs,
  sjf,
  srtf,
  priorityNonPreemptive,
  priorityPreemptive,
  roundRobin,
  multilevelQueue,
  multilevelFeedbackQueue
} from '../algorithms/cpu-scheduling.js';
import {
  createPlaybackController,
  renderPlaybackBarHTML,
  bindPlaybackBar,
  renderGanttChartHTML
} from '../simulations/process-simulation.js';
import { markAttempted, markCompleted, getPracticalStatus } from '../progress.js';
import { getSettings } from '../storage.js';
import { escapeHTML, showToast } from '../navigation.js';
import { renderExplanationHTML, bindExplanationToggles } from '../explanations/explanation-component.js';
import { MODULE2_EXPLANATIONS } from '../explanations/module2-explanations.js';
import { setAIContext } from '../ai/nexus-ai-context.js';

const ALGO_META = {
  fcfs: { id: 'm2-fcfs', name: 'FCFS (First-Come, First-Served)', desc: 'Non-preemptive FIFO queue ordered by arrival time.' },
  sjf: { id: 'm2-sjf', name: 'SJF (Shortest Job First)', desc: 'Non-preemptive scheduling selecting the shortest burst time among arrived processes.' },
  srtf: { id: 'm2-srtf', name: 'SRTF (Shortest Remaining Time First)', desc: 'Preemptive version of SJF; switches whenever a newly arrived process has smaller remaining time.' },
  'priority-np': { id: 'm2-priority-np', name: 'Non-Preemptive Priority', desc: 'Selects highest-priority ready process (lower number = higher priority by default).' },
  'priority-p': { id: 'm2-priority-p', name: 'Preemptive Priority', desc: 'Preempts running process if a higher-priority process arrives.' },
  rr: { id: 'm2-rr', name: 'Round Robin (RR)', desc: 'Time-sliced preemptive scheduling with configurable time quantum q.' },
  mlq: { id: 'm2-mlq', name: 'Multilevel Queue (MLQ)', desc: 'Q0: System (RR), Q1: Batch (SJF), Q2: Background (FCFS) with strict inter-queue priority.' },
  mlfq: { id: 'm2-mlfq', name: 'Multilevel Feedback Queue (MLFQ)', desc: '3-level feedback queue: Q0 (RR q0) → Q1 (RR q1) → Q2 (FCFS) with automatic demotion.' }
};

let activeController = null;

export function destroyModule2() {
  if (activeController) {
    activeController.destroy();
    activeController = null;
  }
}

export function renderModule2(container, params = {}) {
  destroyModule2();
  const defaultAlgo = ALGO_META[params.tab] ? params.tab : 'fcfs';
  let currentAlgo = defaultAlgo;

  let processes = [
    { pid: 'P1', at: 0, bt: 6, priority: 2, queue: 0 },
    { pid: 'P2', at: 1, bt: 4, priority: 1, queue: 0 },
    { pid: 'P3', at: 2, bt: 8, priority: 3, queue: 1 },
    { pid: 'P4', at: 3, bt: 3, priority: 2, queue: 2 }
  ];

  container.innerHTML = `
    <div class="page-header">
      <div>
        <span class="badge badge-teal">MODULE 02</span>
        <h1>CPU Scheduling Laboratory</h1>
        <p>Configure process workloads, execute all 8 scheduling algorithms, and inspect step-by-step Gantt charts.</p>
      </div>
      <div class="header-verify">
        <span class="badge" id="m2-practical-badge">PENDING</span>
        <button type="button" class="btn btn-teal btn-sm" id="m2-mark-complete">Mark Practical Completed</button>
      </div>
    </div>

    <div class="tabs-bar" id="m2-tabs">
      ${Object.entries(ALGO_META)
        .map(
          ([key, meta]) =>
            `<button class="tab-btn ${key === currentAlgo ? 'active' : ''}" data-algo="${key}">${key.toUpperCase()}</button>`
        )
        .join('')}
    </div>

    <div class="split-lab">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Process Workload</h3>
            <p class="card-subtitle">Edit Arrival, Burst, Priority & Queue</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="m2-add-proc">+ Add</button>
        </div>

        <div class="table-wrap" style="margin-bottom: 12px;">
          <table class="data-table" id="m2-proc-table">
            <thead>
              <tr>
                <th>PID</th><th>AT</th><th>BT</th><th>Prio</th><th>Q</th><th></th>
              </tr>
            </thead>
            <tbody></tbody>
          </table>
        </div>

        <div id="m2-algo-params" class="form-group"></div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
          <button type="button" class="btn btn-primary btn-sm" id="m2-compute">Compute Schedule</button>
          <button type="button" class="btn btn-secondary btn-sm" id="m2-preset-convoy">Convoy Preset</button>
          <button type="button" class="btn btn-ghost btn-sm" id="m2-random">Random</button>
        </div>
        <div id="m2-error"></div>
      </div>

      <div>
        <div class="card" style="margin-bottom: 16px;">
          <div class="card-header">
            <div>
              <h3 class="card-title" id="m2-algo-title"></h3>
              <p class="card-subtitle" id="m2-algo-desc"></p>
            </div>
          </div>

          ${renderPlaybackBarHTML('m2-sim', 'Segment')}
          <div id="m2-gantt-area"></div>
        </div>

        <div class="grid-4" id="m2-metrics" style="margin-bottom: 16px;"></div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Process Metrics Table</h3>
          </div>
          <div class="table-wrap" id="m2-results-table"></div>
        </div>
      </div>
    </div>
    <div id="m2-explanation"></div>
  `;

  const renderProcessTable = () => {
    const tbody = container.querySelector('#m2-proc-table tbody');
    tbody.innerHTML = processes
      .map(
        (p, i) => `
        <tr>
          <td><input class="form-input form-input-sm" style="width:54px" data-idx="${i}" data-field="pid" value="${escapeHTML(p.pid)}" /></td>
          <td><input type="number" min="0" class="form-input form-input-sm" style="width:54px" data-idx="${i}" data-field="at" value="${p.at}" /></td>
          <td><input type="number" min="1" class="form-input form-input-sm" style="width:54px" data-idx="${i}" data-field="bt" value="${p.bt}" /></td>
          <td><input type="number" min="0" class="form-input form-input-sm" style="width:54px" data-idx="${i}" data-field="priority" value="${p.priority}" /></td>
          <td><input type="number" min="0" max="2" class="form-input form-input-sm" style="width:46px" data-idx="${i}" data-field="queue" value="${p.queue}" /></td>
          <td><button type="button" class="btn btn-ghost btn-sm" data-del="${i}" title="Remove">×</button></td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('input').forEach(inp => {
      inp.onchange = () => {
        const idx = Number(inp.dataset.idx);
        const field = inp.dataset.field;
        processes[idx][field] = field === 'pid' ? inp.value : Number(inp.value);
      };
    });

    tbody.querySelectorAll('button[data-del]').forEach(btn => {
      btn.onclick = () => {
        if (processes.length <= 1) {
          showToast('At least one process is required.');
          return;
        }
        processes.splice(Number(btn.dataset.del), 1);
        renderProcessTable();
        runSimulation();
      };
    });
  };

  const renderAlgoParams = () => {
    const el = document.getElementById('m2-algo-params');
    const settings = getSettings();
    if (currentAlgo === 'rr' || currentAlgo === 'mlq') {
      el.innerHTML = `
        <label class="form-label" for="m2-quantum">Time Quantum (q)</label>
        <input type="number" id="m2-quantum" class="form-input" min="1" value="${settings.defaultQuantum || 3}" />
      `;
    } else if (currentAlgo === 'mlfq') {
      el.innerHTML = `
        <div class="form-row">
          <div>
            <label class="form-label" for="m2-q0">Q0 Quantum</label>
            <input type="number" id="m2-q0" class="form-input" min="1" value="3" />
          </div>
          <div>
            <label class="form-label" for="m2-q1">Q1 Quantum</label>
            <input type="number" id="m2-q1" class="form-input" min="1" value="6" />
          </div>
        </div>
      `;
    } else if (currentAlgo === 'priority-np' || currentAlgo === 'priority-p') {
      el.innerHTML = `
        <label class="form-label" for="m2-prio-order">Priority Convention</label>
        <select id="m2-prio-order" class="form-select">
          <option value="low">Lower Number = Higher Priority (e.g., 1 &gt; 2)</option>
          <option value="high">Higher Number = Higher Priority (e.g., 5 &gt; 1)</option>
        </select>
      `;
    } else {
      el.innerHTML = '';
    }
  };

  let renderedExpId = null;
  const renderExplanation = practicalId => {
    if (renderedExpId === practicalId) return;
    renderedExpId = practicalId;
    const expEl = document.getElementById('m2-explanation');
    if (expEl) {
      expEl.innerHTML = renderExplanationHTML(practicalId, MODULE2_EXPLANATIONS[practicalId]);
      bindExplanationToggles(expEl);
    }
  };

  const syncCompletionUI = () => {
    const meta = ALGO_META[currentAlgo];
    const st = getPracticalStatus(meta.id);
    const badge = document.getElementById('m2-practical-badge');
    const btn = document.getElementById('m2-mark-complete');
    if (badge) {
      badge.textContent = st.toUpperCase();
      badge.className = `badge ${st === 'completed' ? 'badge-success' : st === 'attempted' ? 'badge-info' : ''}`;
    }
    if (btn) {
      btn.disabled = st === 'completed';
      btn.textContent = st === 'completed' ? 'Completed' : 'Mark Practical Completed';
    }
  };

  const runSimulation = () => {
    destroyModule2();
    const errEl = document.getElementById('m2-error');
    errEl.innerHTML = '';

    const meta = ALGO_META[currentAlgo];
    document.getElementById('m2-algo-title').textContent = meta.name;
    document.getElementById('m2-algo-desc').textContent = meta.desc;
    renderExplanation(meta.id);

    try {
      let output;
      if (currentAlgo === 'fcfs') output = fcfs(processes);
      else if (currentAlgo === 'sjf') output = sjf(processes);
      else if (currentAlgo === 'srtf') output = srtf(processes);
      else if (currentAlgo === 'priority-np') {
        const lower = (document.getElementById('m2-prio-order')?.value || 'low') === 'low';
        output = priorityNonPreemptive(processes, lower);
      } else if (currentAlgo === 'priority-p') {
        const lower = (document.getElementById('m2-prio-order')?.value || 'low') === 'low';
        output = priorityPreemptive(processes, lower);
      } else if (currentAlgo === 'rr') {
        const q = Number(document.getElementById('m2-quantum')?.value || 3);
        output = roundRobin(processes, q);
      } else if (currentAlgo === 'mlq') {
        const q0 = Number(document.getElementById('m2-quantum')?.value || 3);
        output = multilevelQueue(processes, q0);
      } else if (currentAlgo === 'mlfq') {
        const q0 = Number(document.getElementById('m2-q0')?.value || 3);
        const q1 = Number(document.getElementById('m2-q1')?.value || 6);
        output = multilevelFeedbackQueue(processes, q0, q1);
      }

      markAttempted(meta.id);
      syncCompletionUI();
      setAIContext({
        module: 'Module 02: CPU Scheduling',
        practicalId: meta.id,
        practicalTitle: meta.name,
        algorithm: currentAlgo.toUpperCase(),
        inputs: { processes },
        output: { averages: output.averages, results: output.results, gantt: output.gantt }
      });

      // Render metrics
      document.getElementById('m2-metrics').innerHTML = `
        <div class="metric-card"><div class="metric-label">Avg Turnaround</div><div class="metric-value">${output.averages.avgTat}</div></div>
        <div class="metric-card"><div class="metric-label">Avg Waiting</div><div class="metric-value">${output.averages.avgWt}</div></div>
        <div class="metric-card"><div class="metric-label">Avg Response</div><div class="metric-value">${output.averages.avgRt}</div></div>
        <div class="metric-card"><div class="metric-label">CPU Utilization</div><div class="metric-value">${output.averages.cpuUtil}%</div></div>
      `;

      // Render table
      document.getElementById('m2-results-table').innerHTML = `
        <table class="data-table">
          <thead><tr><th>PID</th><th>AT</th><th>BT</th><th>CT</th><th>TAT</th><th>WT</th><th>RT</th></tr></thead>
          <tbody>
            ${output.results
              .map(
                r => `<tr>
                  <td class="mono"><strong>${escapeHTML(r.pid)}</strong></td>
                  <td class="mono">${r.at}</td>
                  <td class="mono">${r.bt}</td>
                  <td class="mono">${r.ct}</td>
                  <td class="mono">${r.tat}</td>
                  <td class="mono">${r.wt}</td>
                  <td class="mono">${r.rt}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      `;

      const ganttArea = document.getElementById('m2-gantt-area');
      let syncBar = null;
      const totalSegs = output.gantt.length;

      activeController = createPlaybackController({
        totalSteps: totalSegs,
        onStep: step => {
          const limit = step === 0 ? totalSegs : step;
          ganttArea.innerHTML = renderGanttChartHTML(output.gantt, limit);
        },
        onStateChange: st => syncBar && syncBar(st)
      });
      syncBar = bindPlaybackBar('m2-sim', activeController, 'Segment');
      ganttArea.innerHTML = renderGanttChartHTML(output.gantt, totalSegs);
    } catch (err) {
      errEl.innerHTML = `<div class="form-error">${escapeHTML(err.message)}</div>`;
    }
  };

  container.querySelectorAll('#m2-tabs .tab-btn').forEach(btn => {
    btn.onclick = () => {
      currentAlgo = btn.dataset.algo;
      container.querySelectorAll('#m2-tabs .tab-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderAlgoParams();
      runSimulation();
    };
  });

  document.getElementById('m2-add-proc').onclick = () => {
    const nextNum = processes.length + 1;
    processes.push({ pid: `P${nextNum}`, at: nextNum - 1, bt: 4, priority: 2, queue: 0 });
    renderProcessTable();
  };

  document.getElementById('m2-compute').onclick = runSimulation;

  document.getElementById('m2-preset-convoy').onclick = () => {
    processes = [
      { pid: 'P1', at: 0, bt: 18, priority: 3, queue: 2 },
      { pid: 'P2', at: 1, bt: 2, priority: 1, queue: 0 },
      { pid: 'P3', at: 2, bt: 1, priority: 1, queue: 0 }
    ];
    renderProcessTable();
    runSimulation();
  };

  document.getElementById('m2-random').onclick = () => {
    processes = Array.from({ length: 4 }, (_, i) => ({
      pid: `P${i + 1}`,
      at: i === 0 ? 0 : Math.floor(Math.random() * 6),
      bt: 1 + Math.floor(Math.random() * 9),
      priority: 1 + Math.floor(Math.random() * 4),
      queue: i % 3
    }));
    renderProcessTable();
    runSimulation();
  };

  document.getElementById('m2-mark-complete').onclick = () => {
    const meta = ALGO_META[currentAlgo];
    markCompleted(meta.id);
    syncCompletionUI();
    showToast(`${meta.name} marked completed!`);
  };

  renderProcessTable();
  renderAlgoParams();
  runSimulation();
}
