/**
 * NEXUS OS — Module 05: File Systems & Disk Scheduling
 * Covers all 11 practicals:
 * - File Operations
 * - Directory Structures
 * - File Allocation: Contiguous, Linked, Indexed
 * - Disk Scheduling: FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK
 */

import { simulateContiguous, simulateLinked, simulateIndexed } from '../algorithms/file-allocation.js';
import { runDiskScheduling } from '../algorithms/disk-scheduling.js';
import {
  createPlaybackController,
  renderPlaybackBarHTML,
  bindPlaybackBar
} from '../simulations/process-simulation.js';
import { renderDiskSeekSVG, renderDiskBlocksGridHTML } from '../simulations/disk-simulation.js';
import { markAttempted, markCompleted, getPracticalStatus } from '../progress.js';
import { getSettings } from '../storage.js';
import { escapeHTML, showToast } from '../navigation.js';
import { renderExplanationHTML, bindExplanationToggles } from '../explanations/explanation-component.js';
import { MODULE5_EXPLANATIONS } from '../explanations/module5-explanations.js';
import { setAIContext } from '../ai/nexus-ai-context.js';

let activeController = null;

export function destroyModule5() {
  if (activeController) {
    activeController.destroy();
    activeController = null;
  }
}

export function renderModule5(container, params = {}) {
  destroyModule5();
  const initialTab = ['file-ops', 'dir-struct', 'file-alloc', 'disk-sched'].includes(params.tab)
    ? params.tab
    : 'disk-sched';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <span class="badge badge-teal">MODULE 05</span>
        <h1>File Systems & Disk Scheduling</h1>
        <p>Virtual file operations, directory hierarchies, contiguous/linked/indexed allocation, and 6 disk arm schedulers.</p>
      </div>
      <div class="header-verify" id="m5-header-verify"></div>
    </div>

    <div class="tabs-bar" id="m5-tabs">
      <button class="tab-btn ${initialTab === 'disk-sched' ? 'active' : ''}" data-tab="disk-sched">Disk Scheduling (6 Algos)</button>
      <button class="tab-btn ${initialTab === 'file-alloc' ? 'active' : ''}" data-tab="file-alloc">File Allocation (Contiguous/Linked/Indexed)</button>
      <button class="tab-btn ${initialTab === 'file-ops' ? 'active' : ''}" data-tab="file-ops">File Operations</button>
      <button class="tab-btn ${initialTab === 'dir-struct' ? 'active' : ''}" data-tab="dir-struct">Directory Structures</button>
    </div>

    <div id="m5-content"></div>
    <div id="m5-explanation"></div>
  `;

  const syncHeaderVerify = practicalId => {
    const hv = container.querySelector('#m5-header-verify');
    if (!hv || !practicalId) return;
    const st = getPracticalStatus(practicalId);
    hv.innerHTML = `
      <span class="badge ${st === 'completed' ? 'badge-success' : st === 'attempted' ? 'badge-info' : ''}" id="m5-st-${practicalId}">${st.toUpperCase()}</span>
      <button type="button" class="btn btn-teal btn-sm" id="m5-done-${practicalId}" ${st === 'completed' ? 'disabled' : ''}>
        ${st === 'completed' ? 'Completed' : 'Mark Practical Completed'}
      </button>
    `;
    const btn = document.getElementById(`m5-done-${practicalId}`);
    if (btn) {
      btn.onclick = () => {
        markCompleted(practicalId);
        syncHeaderVerify(practicalId);
        showToast('Practical marked completed!');
      };
    }
  };

  let renderedExpId = null;
  const updateExplanation = practicalId => {
    syncHeaderVerify(practicalId);
    setAIContext({
      module: 'Module 05: File Systems & Disk Scheduling',
      practicalId,
      practicalTitle: MODULE5_EXPLANATIONS[practicalId]?.title || practicalId,
      algorithm: practicalId.replace('m5-', '').toUpperCase()
    });
    if (renderedExpId === practicalId) return;
    renderedExpId = practicalId;
    const expEl = container.querySelector('#m5-explanation');
    if (expEl && MODULE5_EXPLANATIONS[practicalId]) {
      expEl.innerHTML = renderExplanationHTML(practicalId, MODULE5_EXPLANATIONS[practicalId]);
      bindExplanationToggles(expEl);
    }
  };

  const switchTab = key => {
    destroyModule5();
    container.querySelectorAll('#m5-tabs .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === key));
    const el = container.querySelector('#m5-content');
    if (key === 'disk-sched') renderDiskSchedTab(el, updateExplanation);
    else if (key === 'file-alloc') renderFileAllocTab(el, updateExplanation);
    else if (key === 'file-ops') { updateExplanation('m5-file-ops'); renderFileOpsTab(el); }
    else { updateExplanation('m5-dir-struct'); renderDirStructTab(el); }
  };

  container.querySelectorAll('#m5-tabs .tab-btn').forEach(btn => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });

  switchTab(initialTab);
}

function renderVerifyBar() {
  return '';
}

function bindVerifyBar() {}

function renderDiskSchedTab(el, updateExplanation) {
  const settings = getSettings();
  const ALGO_IDS = {
    fcfs: 'm5-disk-fcfs',
    sstf: 'm5-disk-sstf',
    scan: 'm5-disk-scan',
    cscan: 'm5-disk-cscan',
    look: 'm5-disk-look',
    clook: 'm5-disk-clook'
  };

  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">Disk Scheduling Parameters</h3>
        <div class="form-group">
          <label class="form-label" for="m5-ds-algo">Algorithm</label>
          <select id="m5-ds-algo" class="form-select">
            <option value="fcfs">FCFS</option>
            <option value="sstf">SSTF (Shortest Seek Time First)</option>
            <option value="scan">SCAN (Elevator)</option>
            <option value="cscan">C-SCAN (Circular SCAN)</option>
            <option value="look">LOOK</option>
            <option value="clook">C-LOOK</option>
          </select>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="m5-ds-head">Initial Head</label>
            <input type="number" id="m5-ds-head" class="form-input" min="0" value="${settings.defaultHeadPos || 53}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="m5-ds-size">Disk Cylinders</label>
            <input type="number" id="m5-ds-size" class="form-input" min="10" value="200" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="m5-ds-dir">Initial Direction (SCAN / LOOK)</label>
          <select id="m5-ds-dir" class="form-select">
            <option value="up">Upward (Toward max cylinder)</option>
            <option value="down">Downward (Toward 0)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="m5-ds-queue">Request Queue</label>
          <input id="m5-ds-queue" class="form-input" value="98, 183, 37, 122, 14, 124, 65, 67" />
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="m5-ds-run">Run Disk Scheduler</button>
        <div id="m5-ds-err"></div>
      </div>

      <div class="card">
        <h3 class="card-title">Head Movement & Seek Distance</h3>
        ${renderPlaybackBarHTML('m5-ds', 'Seek')}
        <div class="grid-3" id="m5-ds-metrics" style="margin-bottom:14px;"></div>
        <div id="m5-ds-chart"></div>
      </div>
    </div>
    <div id="m5-ds-verify"></div>
  `;

  const run = () => {
    destroyModule5();
    const errEl = document.getElementById('m5-ds-err');
    errEl.innerHTML = '';
    try {
      const algo = document.getElementById('m5-ds-algo').value;
      const head = Number(document.getElementById('m5-ds-head').value);
      const size = Number(document.getElementById('m5-ds-size').value);
      const dir = document.getElementById('m5-ds-dir').value;
      const queue = document.getElementById('m5-ds-queue').value;

      const res = runDiskScheduling(queue, head, size, algo, dir);
      const practicalId = ALGO_IDS[algo];
      if (updateExplanation) updateExplanation(practicalId);
      markAttempted(practicalId);
      setAIContext({
        inputs: { head, diskSize: size, direction: dir, queue },
        output: { totalSeek: res.totalSeek, avgSeek: res.avgSeek, sequence: res.sequence }
      });

      document.getElementById('m5-ds-metrics').innerHTML = `
        <div class="metric-card"><div class="metric-label">Total Seek Distance</div><div class="metric-value">${res.totalSeek} cyl</div></div>
        <div class="metric-card"><div class="metric-label">Average Seek</div><div class="metric-value">${res.avgSeek} cyl</div></div>
        <div class="metric-card"><div class="metric-label">Requests Served</div><div class="metric-value">${res.requests.length}</div></div>
      `;

      const chartEl = document.getElementById('m5-ds-chart');
      let syncBar = null;
      activeController = createPlaybackController({
        totalSteps: res.sequence.length,
        onStep: step => {
          const limit = step === 0 ? res.sequence.length : step;
          chartEl.innerHTML = renderDiskSeekSVG(res, limit);
        },
        onStateChange: st => syncBar && syncBar(st)
      });
      syncBar = bindPlaybackBar('m5-ds', activeController, 'Seek');
      chartEl.innerHTML = renderDiskSeekSVG(res, res.sequence.length);

      document.getElementById('m5-ds-verify').innerHTML = renderVerifyBar(practicalId);
      bindVerifyBar(practicalId);
    } catch (err) {
      errEl.innerHTML = `<div class="form-error">${escapeHTML(err.message)}</div>`;
    }
  };

  document.getElementById('m5-ds-run').onclick = run;
  document.getElementById('m5-ds-algo').onchange = run;
  run();
}

function renderFileAllocTab(el, updateExplanation) {
  const sampleFiles = [
    { name: 'kernel.bin', start: 0, length: 4 },
    { name: 'init.cfg', start: 6, length: 3 },
    { name: 'notes.txt', start: 12, length: 5 }
  ];

  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">File Allocation Method</h3>
        <div class="form-group">
          <label class="form-label" for="m5-fa-method">Allocation Strategy</label>
          <select id="m5-fa-method" class="form-select">
            <option value="contiguous">Contiguous Allocation</option>
            <option value="linked">Linked Allocation</option>
            <option value="indexed">Indexed Allocation</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="m5-fa-blocks">Total Disk Blocks</label>
          <input type="number" id="m5-fa-blocks" class="form-input" min="16" max="64" value="24" />
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="m5-fa-run">Simulate Allocation</button>
      </div>

      <div class="card">
        <h3 class="card-title">Disk Block Map & Directory Table</h3>
        <div id="m5-fa-grid" style="margin-bottom:14px;"></div>
        <div class="table-wrap" id="m5-fa-dir"></div>
      </div>
    </div>
    <div id="m5-fa-verify"></div>
  `;

  const run = () => {
    const method = document.getElementById('m5-fa-method').value;
    const total = Math.max(16, Math.min(64, Number(document.getElementById('m5-fa-blocks').value)));
    const res =
      method === 'contiguous'
        ? simulateContiguous(total, sampleFiles)
        : method === 'linked'
        ? simulateLinked(total, sampleFiles)
        : simulateIndexed(total, sampleFiles);

    const practicalId =
      method === 'contiguous'
        ? 'm5-contiguous-alloc'
        : method === 'linked'
        ? 'm5-linked-alloc'
        : 'm5-indexed-alloc';
    if (updateExplanation) updateExplanation(practicalId);
    markAttempted(practicalId);

    document.getElementById('m5-fa-grid').innerHTML = renderDiskBlocksGridHTML(res.blocks);
    document.getElementById('m5-fa-dir').innerHTML = `
      <table class="data-table">
        <thead><tr><th>File</th><th>Length</th><th>Allocation Metadata</th></tr></thead>
        <tbody>
          ${res.directory
            .map(
              d => `<tr>
                <td class="mono"><strong>${escapeHTML(d.name)}</strong></td>
                <td class="mono">${d.length} blocks</td>
                <td class="mono">${
                  method === 'contiguous'
                    ? `Start=${d.start}, Blocks=[${d.blocks.join(', ')}]`
                    : method === 'linked'
                    ? `Start=${d.start}, End=${d.end}, Chain=[${d.chain.join('→')}]`
                    : `IndexBlock=#${d.indexBlock}, Data=[${d.dataBlocks.join(', ')}]`
                }</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;

    document.getElementById('m5-fa-verify').innerHTML = renderVerifyBar(practicalId);
    bindVerifyBar(practicalId);
  };

  document.getElementById('m5-fa-run').onclick = run;
  document.getElementById('m5-fa-method').onchange = run;
  run();
}

function renderFileOpsTab(el) {
  let files = [
    { name: 'readme.txt', size: 120, content: 'NEXUS OS kernel boot configuration.', open: false, pointer: 0 },
    { name: 'data.log', size: 64, content: '0x01 INIT_OK; 0x02 MOUNT_ROOT;', open: false, pointer: 0 }
  ];
  const logs = ['Virtual File Control Block (FCB) table initialized.'];

  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">File System Operations</h3>
        <div class="form-group">
          <label class="form-label" for="m5-fo-name">File Name</label>
          <input id="m5-fo-name" class="form-input" value="notes.txt" />
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button type="button" class="btn btn-primary btn-sm" id="m5-fo-create">create()</button>
          <button type="button" class="btn btn-secondary btn-sm" id="m5-fo-open">open()</button>
          <button type="button" class="btn btn-secondary btn-sm" id="m5-fo-write">write(+32B)</button>
          <button type="button" class="btn btn-secondary btn-sm" id="m5-fo-seek">seek(0)</button>
          <button type="button" class="btn btn-secondary btn-sm" id="m5-fo-close">close()</button>
          <button type="button" class="btn btn-danger btn-sm" id="m5-fo-delete">delete()</button>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Open-File Table & FCB Metadata</h3>
        <div class="table-wrap" id="m5-fo-table" style="margin-bottom:14px;"></div>
        <div class="log-console" id="m5-fo-log"></div>
      </div>
    </div>
    ${renderVerifyBar('m5-file-ops')}
  `;
  bindVerifyBar('m5-file-ops');

  const render = () => {
    document.getElementById('m5-fo-table').innerHTML = `
      <table class="data-table">
        <thead><tr><th>File Name</th><th>Size (B)</th><th>State</th><th>File Pointer</th></tr></thead>
        <tbody>
          ${files
            .map(
              f => `<tr>
                <td class="mono"><strong>${escapeHTML(f.name)}</strong></td>
                <td class="mono">${f.size}</td>
                <td><span class="badge ${f.open ? 'badge-success' : ''}">${f.open ? 'OPEN' : 'CLOSED'}</span></td>
                <td class="mono">${f.pointer}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
    document.getElementById('m5-fo-log').innerHTML = logs
      .slice(0, 12)
      .map(l => `<div class="log-entry">• ${escapeHTML(l)}</div>`)
      .join('');
  };

  const act = (fn) => {
    const name = document.getElementById('m5-fo-name').value.trim();
    if (!name) return showToast('Enter a file name.');
    markAttempted('m5-file-ops');
    fn(name);
    render();
  };

  document.getElementById('m5-fo-create').onclick = () =>
    act(name => {
      if (files.some(f => f.name === name)) return logs.unshift(`create("${name}") failed: already exists.`);
      files.push({ name, size: 0, content: '', open: false, pointer: 0 });
      logs.unshift(`create("${name}"): allocated FCB.`);
    });

  document.getElementById('m5-fo-open').onclick = () =>
    act(name => {
      const f = files.find(x => x.name === name);
      if (!f) return logs.unshift(`open("${name}") failed: ENOENT.`);
      f.open = true;
      logs.unshift(`open("${name}"): added to Open-File Table.`);
    });

  document.getElementById('m5-fo-write').onclick = () =>
    act(name => {
      const f = files.find(x => x.name === name);
      if (!f || !f.open) return logs.unshift(`write("${name}") failed: file must be OPEN first.`);
      f.size += 32;
      f.pointer += 32;
      logs.unshift(`write("${name}", 32B): size=${f.size}, pointer=${f.pointer}.`);
    });

  document.getElementById('m5-fo-seek').onclick = () =>
    act(name => {
      const f = files.find(x => x.name === name);
      if (!f || !f.open) return logs.unshift(`seek("${name}") failed: file not open.`);
      f.pointer = 0;
      logs.unshift(`seek("${name}", 0): reset file pointer to 0.`);
    });

  document.getElementById('m5-fo-close').onclick = () =>
    act(name => {
      const f = files.find(x => x.name === name);
      if (!f) return logs.unshift(`close("${name}") failed: ENOENT.`);
      f.open = false;
      logs.unshift(`close("${name}"): removed from Open-File Table.`);
    });

  document.getElementById('m5-fo-delete').onclick = () =>
    act(name => {
      const idx = files.findIndex(x => x.name === name);
      if (idx === -1) return logs.unshift(`delete("${name}") failed: ENOENT.`);
      files.splice(idx, 1);
      logs.unshift(`delete("${name}"): FCB and blocks reclaimed.`);
    });

  render();
}

function renderDirStructTab(el) {
  const STRUCTURES = {
    single: {
      name: 'Single-Level Directory',
      pros: 'Simple implementation, fast lookup.',
      cons: 'Name collisions across users; no grouping.',
      tree: `/ (root)\n├── report.pdf\n├── main.c\n├── notes.txt\n└── kernel.bin`
    },
    two: {
      name: 'Two-Level Directory',
      pros: 'Isolates users (UFD under MFD); avoids name collisions.',
      cons: 'Users cannot organize subdirectories or easily share files.',
      tree: `/ (MFD)\n├── user_alice/\n│   ├── report.pdf\n│   └── main.c\n└── user_bob/\n    ├── report.pdf\n    └── lab.txt`
    },
    tree: {
      name: 'Tree-Structured Directory',
      pros: 'Arbitrary depth, grouping, absolute & relative paths.',
      cons: 'Path traversal overhead; no shared links without acyclic graph.',
      tree: `/\n├── bin/\n│   └── sh\n├── home/\n│   └── nexus/\n│       ├── docs/report.pdf\n│       └── src/main.c\n└── etc/fstab`
    },
    acyclic: {
      name: 'Acyclic-Graph Directory',
      pros: 'Supports shared files/directories via hard & symbolic links.',
      cons: 'Requires reference counting and cycle avoidance.',
      tree: `/\n├── team_a/shared_lib.so  ──┐\n└── team_b/lib_link.so   ───┴─▶ [Inode #408: shared_lib.so (links=2)]`
    }
  };

  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">Directory Structure Model</h3>
        <div class="form-group">
          <label class="form-label" for="m5-dir-type">Select Structure</label>
          <select id="m5-dir-type" class="form-select">
            <option value="single">Single-Level Directory</option>
            <option value="two">Two-Level Directory</option>
            <option value="tree" selected>Tree-Structured Directory</option>
            <option value="acyclic">Acyclic-Graph Directory</option>
          </select>
        </div>
      </div>
      <div class="card">
        <h3 class="card-title" id="m5-dir-title"></h3>
        <p id="m5-dir-pros"></p>
        <p id="m5-dir-cons"></p>
        <pre class="log-console" id="m5-dir-tree" style="white-space:pre;line-height:1.5;"></pre>
      </div>
    </div>
    ${renderVerifyBar('m5-dir-struct')}
  `;
  bindVerifyBar('m5-dir-struct');

  const update = () => {
    const key = document.getElementById('m5-dir-type').value;
    const s = STRUCTURES[key];
    markAttempted('m5-dir-struct');
    document.getElementById('m5-dir-title').textContent = s.name;
    document.getElementById('m5-dir-pros').innerHTML = `<strong>Advantages:</strong> ${escapeHTML(s.pros)}`;
    document.getElementById('m5-dir-cons').innerHTML = `<strong>Limitations:</strong> ${escapeHTML(s.cons)}`;
    document.getElementById('m5-dir-tree').textContent = s.tree;
  };

  document.getElementById('m5-dir-type').onchange = update;
  update();
}
