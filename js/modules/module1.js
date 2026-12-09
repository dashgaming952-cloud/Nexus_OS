/**
 * NEXUS OS — Module 01: OS Fundamentals & Process Management
 * Practicals:
 * 1. System Calls & User/Kernel Mode Switch
 * 2. PCB & Process State Transitions
 * 3. Context Switch & fork() Process Tree
 */

import { markAttempted, markCompleted, getPracticalStatus } from '../progress.js';
import { escapeHTML, showToast } from '../navigation.js';
import { createPlaybackController, renderPlaybackBarHTML, bindPlaybackBar } from '../simulations/process-simulation.js';
import { renderExplanationHTML, bindExplanationToggles } from '../explanations/explanation-component.js';
import { MODULE1_EXPLANATIONS } from '../explanations/module1-explanations.js';
import { setAIContext } from '../ai/nexus-ai-context.js';

let activeController = null;

export function destroyModule1() {
  if (activeController) {
    activeController.destroy();
    activeController = null;
  }
}

export function renderModule1(container, params = {}) {
  destroyModule1();
  const initialTab = ['syscalls', 'pcb', 'fork'].includes(params.tab) ? params.tab : 'syscalls';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <span class="badge badge-teal">MODULE 01</span>
        <h1>OS Fundamentals & Process Management</h1>
        <p>Explore dual-mode execution, system call traps, Process Control Blocks (PCB), and fork() process trees.</p>
      </div>
      <div class="header-verify" id="m1-header-verify"></div>
    </div>

    <div class="tabs-bar" role="tablist">
      <button class="tab-btn ${initialTab === 'syscalls' ? 'active' : ''}" data-tab="syscalls">1. System Calls & Mode Switch</button>
      <button class="tab-btn ${initialTab === 'pcb' ? 'active' : ''}" data-tab="pcb">2. PCB & State Transitions</button>
      <button class="tab-btn ${initialTab === 'fork' ? 'active' : ''}" data-tab="fork">3. Context Switch & fork() Tree</button>
    </div>

    <div id="m1-tab-content"></div>
    <div id="m1-explanation"></div>
  `;

  const tabBtns = container.querySelectorAll('.tab-btn');
  const contentEl = container.querySelector('#m1-tab-content');
  const expEl = container.querySelector('#m1-explanation');
  const headerVerifyEl = container.querySelector('#m1-header-verify');

  const TAB_IDS = { syscalls: 'm1-syscalls', pcb: 'm1-pcb', fork: 'm1-fork' };

  const syncHeaderVerify = pid => {
    if (!headerVerifyEl || !pid) return;
    const status = getPracticalStatus(pid);
    headerVerifyEl.innerHTML = `
      <span class="badge ${status === 'completed' ? 'badge-success' : status === 'attempted' ? 'badge-info' : ''}" id="p-status-${pid}">
        ${status.toUpperCase()}
      </span>
      <button type="button" class="btn btn-teal btn-sm" id="complete-${pid}" ${status === 'completed' ? 'disabled' : ''}>
        ${status === 'completed' ? 'Completed' : 'Mark Practical Completed'}
      </button>
    `;
    const btn = document.getElementById(`complete-${pid}`);
    if (btn) {
      btn.onclick = () => {
        if (getPracticalStatus(pid) === 'pending') {
          showToast('Run the simulation at least once before marking completed.');
          return;
        }
        markCompleted(pid);
        syncHeaderVerify(pid);
        showToast('Practical marked as completed!');
      };
    }
  };

  const switchTab = tab => {
    destroyModule1();
    tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    const pid = TAB_IDS[tab];
    syncHeaderVerify(pid);
    setAIContext({
      module: 'Module 01: OS Fundamentals & Processes',
      practicalId: pid,
      practicalTitle: MODULE1_EXPLANATIONS[pid]?.title || tab,
      algorithm: tab,
      inputs: null,
      output: null
    });
    if (expEl && pid) {
      expEl.innerHTML = renderExplanationHTML(pid, MODULE1_EXPLANATIONS[pid]);
      bindExplanationToggles(expEl);
    }
    if (tab === 'syscalls') renderSyscallsTab(contentEl);
    else if (tab === 'pcb') renderPCBTab(contentEl);
    else renderForkTab(contentEl);
  };

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  switchTab(initialTab);
}

function renderCompletionBar() {
  return '';
}

function bindCompletionBar(practicalId) {
  // Synced in top header; listen for progress updates
  const badge = document.getElementById(`p-status-${practicalId}`);
  if (badge) {
    const st = getPracticalStatus(practicalId);
    badge.className = `badge ${st === 'completed' ? 'badge-success' : st === 'attempted' ? 'badge-info' : ''}`;
    badge.textContent = st.toUpperCase();
  }
}

function renderSyscallsTab(el) {
  const SYSCALLS = {
    read: { num: 0, args: 'fd=3, buf=0x7ffd10, count=256', kernelAction: 'VFS reads 256 bytes from file descriptor 3 into user buffer.' },
    write: { num: 1, args: 'fd=1, buf="NEXUS", count=5', kernelAction: 'TTY driver writes 5 bytes to stdout.' },
    fork: { num: 57, args: 'void', kernelAction: 'Kernel duplicates task_struct (PCB), assigns new PID, copies page tables (CoW).' },
    execve: { num: 59, args: 'path="/bin/sh", argv, envp', kernelAction: 'Replaces current address space with ELF binary "/bin/sh".' },
    wait4: { num: 61, args: 'pid=-1, status=0x7ffd24', kernelAction: 'Suspends parent until child terminates and reaps exit status.' },
    exit: { num: 60, args: 'error_code=0', kernelAction: 'Releases process memory/FDs, transitions state to ZOMBIE, signals parent.' }
  };

  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">System Call Parameters</h3>
        <p class="card-subtitle">Select a POSIX system call to trace User → Kernel → User execution.</p>
        <div class="form-group" style="margin-top: 12px;">
          <label class="form-label" for="m1-syscall-select">System Call</label>
          <select id="m1-syscall-select" class="form-select">
            <option value="read">read(fd, buf, count)</option>
            <option value="write">write(fd, buf, count)</option>
            <option value="fork">fork()</option>
            <option value="execve">execve(path, argv, envp)</option>
            <option value="wait4">wait4(pid, status)</option>
            <option value="exit">exit(code)</option>
          </select>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="m1-syscall-load">Load Trace</button>
      </div>

      <div class="card">
        <h3 class="card-title">Dual-Mode Execution Pipeline</h3>
        ${renderPlaybackBarHTML('m1-sys', 'Stage')}
        <div id="m1-sys-stage"></div>
      </div>
    </div>
    ${renderCompletionBar('m1-syscalls')}
  `;

  bindCompletionBar('m1-syscalls');

  const setup = () => {
    destroyModule1();
    const key = document.getElementById('m1-syscall-select').value;
    const sc = SYSCALLS[key];
    const stages = [
      { title: '1. User Mode', mode: 'USER (Ring 3)', desc: `Process invokes wrapper ${key}(${sc.args}). Syscall ID ${sc.num} loaded into RAX.` },
      { title: '2. Software Trap', mode: 'TRANSITION', desc: 'CPU executes SYSCALL / INT 0x80. Hardware saves RIP/RSP and switches to Ring 0.' },
      { title: '3. Dispatch Table', mode: 'KERNEL (Ring 0)', desc: `Kernel looks up sys_call_table[${sc.num}] -> sys_${key}().` },
      { title: '4. Kernel Execution', mode: 'KERNEL (Ring 0)', desc: sc.kernelAction },
      { title: '5. Return to User', mode: 'USER (Ring 3)', desc: 'Kernel restores user registers, executes SYSRET, returns result in RAX.' }
    ];

    const stageEl = document.getElementById('m1-sys-stage');
    const renderStep = step => {
      if (step > 0) markAttempted('m1-syscalls');
      const idx = step - 1;
      stageEl.innerHTML = `
        <div class="syscall-pipeline">
          ${stages
            .map(
              (s, i) => `
            <div class="pipeline-stage ${i === idx ? 'active' : ''}">
              <div style="font-weight:700;">${escapeHTML(s.title)}</div>
              <div style="font-size:0.7rem;opacity:0.8;margin-top:4px;">${escapeHTML(s.mode)}</div>
            </div>
          `
            )
            .join('')}
        </div>
        <div class="callout callout-info">
          ${idx >= 0 ? `<strong>${escapeHTML(stages[idx].title)}:</strong> ${escapeHTML(stages[idx].desc)}` : 'Press Run or Step Forward to trace the system call lifecycle.'}
        </div>
      `;
    };

    let syncBar = null;
    activeController = createPlaybackController({
      totalSteps: stages.length,
      onStep: step => renderStep(step),
      onStateChange: st => syncBar && syncBar(st)
    });
    syncBar = bindPlaybackBar('m1-sys', activeController, 'Stage');
    renderStep(0);
  };

  document.getElementById('m1-syscall-load').onclick = setup;
  document.getElementById('m1-syscall-select').onchange = setup;
  setup();
}

function renderPCBTab(el) {
  let state = 'NEW';
  let pc = 0x00401000;
  let cpuTime = 0;
  const pid = 1042;
  const history = ['Process created in NEW state.'];

  const TRANSITIONS = {
    NEW: [{ to: 'READY', label: 'Admit (Long-Term Scheduler)' }],
    READY: [{ to: 'RUNNING', label: 'Dispatch (CPU Scheduler)' }],
    RUNNING: [
      { to: 'READY', label: 'Time Quantum Expired (Interrupt)' },
      { to: 'WAITING', label: 'I/O or Event Wait' },
      { to: 'TERMINATED', label: 'Exit / Completion' }
    ],
    WAITING: [{ to: 'READY', label: 'I/O or Event Completed' }],
    TERMINATED: []
  };

  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">State Transition Controls</h3>
        <p class="card-subtitle">Trigger valid OS kernel transitions on PID ${pid}.</p>
        <div id="m1-pcb-actions" style="display:flex;flex-direction:column;gap:8px;margin-top:14px;"></div>
        <button type="button" class="btn btn-ghost btn-sm" id="m1-pcb-reset" style="margin-top:12px;">Reset Process</button>
      </div>

      <div class="card">
        <h3 class="card-title">5-State Process Diagram & Live PCB</h3>
        <div id="m1-pcb-diagram"></div>
        <h4 style="margin-top:16px;font-size:0.9rem;">Process Control Block (PCB)</h4>
        <div id="m1-pcb-fields"></div>
        <div class="log-console" id="m1-pcb-log" style="margin-top:14px;"></div>
      </div>
    </div>
    ${renderCompletionBar('m1-pcb')}
  `;

  bindCompletionBar('m1-pcb');

  const render = () => {
    const states = ['NEW', 'READY', 'RUNNING', 'WAITING', 'TERMINATED'];
    document.getElementById('m1-pcb-diagram').innerHTML = `
      <div class="state-diagram">
        ${states
          .map(
            (s, i) => `
          <div class="state-node ${state === s ? 'active' : ''}">${s}</div>
          ${i < states.length - 1 ? '<span class="state-arrow">→</span>' : ''}
        `
          )
          .join('')}
      </div>
    `;

    document.getElementById('m1-pcb-fields').innerHTML = `
      <div class="pcb-grid">
        <div class="pcb-field"><div class="pcb-field-label">PID</div><div class="pcb-field-val">${pid}</div></div>
        <div class="pcb-field"><div class="pcb-field-label">Current State</div><div class="pcb-field-val">${state}</div></div>
        <div class="pcb-field"><div class="pcb-field-label">Program Counter (PC)</div><div class="pcb-field-val">0x${pc.toString(16).padStart(8, '0')}</div></div>
        <div class="pcb-field"><div class="pcb-field-label">CPU Time Used</div><div class="pcb-field-val">${cpuTime} ms</div></div>
        <div class="pcb-field"><div class="pcb-field-label">Memory Limits</div><div class="pcb-field-val">Base 0x2000 / Limit 64KB</div></div>
        <div class="pcb-field"><div class="pcb-field-label">Open File Descriptors</div><div class="pcb-field-val">0:stdin, 1:stdout, 2:stderr</div></div>
      </div>
    `;

    const actionsEl = document.getElementById('m1-pcb-actions');
    const available = TRANSITIONS[state];
    actionsEl.innerHTML = available.length
      ? available
          .map(
            (t, idx) =>
              `<button type="button" class="btn btn-secondary btn-sm" data-idx="${idx}">${escapeHTML(t.label)} → ${t.to}</button>`
          )
          .join('')
      : '<div class="callout">Process is TERMINATED. Reset to simulate again.</div>';

    actionsEl.querySelectorAll('button').forEach(btn => {
      btn.onclick = () => {
        const tr = available[Number(btn.dataset.idx)];
        if (state === 'RUNNING') {
          pc += 16;
          cpuTime += 10;
        }
        history.unshift(`${state} → ${tr.to} (${tr.label})`);
        state = tr.to;
        markAttempted('m1-pcb');
        render();
      };
    });

    document.getElementById('m1-pcb-log').innerHTML = history
      .map(h => `<div class="log-entry">• ${escapeHTML(h)}</div>`)
      .join('');
  };

  document.getElementById('m1-pcb-reset').onclick = () => {
    state = 'NEW';
    pc = 0x00401000;
    cpuTime = 0;
    history.length = 0;
    history.push('Process reset to NEW state.');
    render();
  };

  render();
}

function renderForkTab(el) {
  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">fork() Call Depth</h3>
        <p class="card-subtitle">Simulate sequential <code>fork()</code> calls: $n$ calls create $2^n$ total processes.</p>
        <div class="form-group" style="margin-top:12px;">
          <label class="form-label" for="m1-fork-n">Number of sequential fork() calls (1–4)</label>
          <input type="number" id="m1-fork-n" class="form-input" min="1" max="4" value="3" />
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="m1-fork-build">Build Process Tree</button>
        <div id="m1-fork-error"></div>
      </div>

      <div class="card">
        <h3 class="card-title">Process Hierarchy & Context Switch</h3>
        ${renderPlaybackBarHTML('m1-fork', 'fork()')}
        <div id="m1-fork-output"></div>
      </div>
    </div>
    ${renderCompletionBar('m1-fork')}
  `;

  bindCompletionBar('m1-fork');

  const build = () => {
    destroyModule1();
    const errEl = document.getElementById('m1-fork-error');
    errEl.innerHTML = '';
    const n = Number(document.getElementById('m1-fork-n').value);
    if (!Number.isInteger(n) || n < 1 || n > 4) {
      errEl.innerHTML = '<div class="form-error">Please enter an integer between 1 and 4.</div>';
      return;
    }

    // Build generation snapshots
    let nextPid = 1001;
    let procs = [{ pid: 1000, ppid: 1, gen: 0 }];
    const snapshots = [{ gen: 0, procs: [...procs] }];

    for (let g = 1; g <= n; g++) {
      const children = procs.map(p => ({ pid: nextPid++, ppid: p.pid, gen: g }));
      procs = [...procs, ...children];
      snapshots.push({ gen: g, procs: [...procs] });
    }

    const outEl = document.getElementById('m1-fork-output');
    const renderStep = step => {
      if (step > 0) markAttempted('m1-fork');
      const snap = snapshots[Math.min(step, snapshots.length - 1)];
      outEl.innerHTML = `
        <div class="grid-3" style="margin-bottom:14px;">
          <div class="metric-card"><div class="metric-label">fork() Calls Executed</div><div class="metric-value">${snap.gen}</div></div>
          <div class="metric-card"><div class="metric-label">Total Processes (2^${snap.gen})</div><div class="metric-value">${snap.procs.length}</div></div>
          <div class="metric-card"><div class="metric-label">Child Processes</div><div class="metric-value">${snap.procs.length - 1}</div></div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>PID</th><th>Parent PID (PPID)</th><th>Created at fork() #</th><th>Role</th></tr></thead>
            <tbody>
              ${snap.procs
                .map(
                  p => `<tr>
                    <td class="mono">${p.pid}</td>
                    <td class="mono">${p.ppid}</td>
                    <td class="mono">${p.gen}</td>
                    <td>${p.pid === 1000 ? '<span class="badge badge-teal">ROOT PARENT</span>' : '<span class="badge">CHILD</span>'}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    };

    let syncBar = null;
    activeController = createPlaybackController({
      totalSteps: n,
      onStep: step => renderStep(step),
      onStateChange: st => syncBar && syncBar(st)
    });
    syncBar = bindPlaybackBar('m1-fork', activeController, 'fork()');
    renderStep(0);
  };

  document.getElementById('m1-fork-build').onclick = build;
  build();
}
