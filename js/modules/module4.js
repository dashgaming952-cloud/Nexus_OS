/**
 * NEXUS OS — Module 04: Memory Management & Virtual Memory
 * Covers all 12 practicals:
 * - Contiguous Allocation: First Fit, Best Fit, Worst Fit
 * - Paging Address Translation
 * - Segmentation Address Translation
 * - Page Replacement: FIFO, Optimal, LRU, Second Chance, LFU, MFU
 * - Frame Allocation (Equal & Proportional)
 */

import {
  allocateMemory,
  translatePaging,
  translateSegmentation,
  allocateFrames
} from '../algorithms/memory-allocation.js';
import { runPageReplacement } from '../algorithms/page-replacement.js';
import {
  createPlaybackController,
  renderPlaybackBarHTML,
  bindPlaybackBar
} from '../simulations/process-simulation.js';
import {
  renderMemoryBlocksHTML,
  renderPageFrameMatrixHTML
} from '../simulations/memory-simulation.js';
import { markAttempted, markCompleted, getPracticalStatus } from '../progress.js';
import { getSettings } from '../storage.js';
import { escapeHTML, showToast } from '../navigation.js';
import { renderExplanationHTML, bindExplanationToggles } from '../explanations/explanation-component.js';
import { MODULE4_EXPLANATIONS } from '../explanations/module4-explanations.js';
import { setAIContext } from '../ai/nexus-ai-context.js';

let activeController = null;

export function destroyModule4() {
  if (activeController) {
    activeController.destroy();
    activeController = null;
  }
}

export function renderModule4(container, params = {}) {
  destroyModule4();
  const initialTab = ['contiguous', 'paging', 'segmentation', 'replacement', 'frame-alloc'].includes(params.tab)
    ? params.tab
    : 'contiguous';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <span class="badge badge-teal">MODULE 04</span>
        <h1>Memory Management & Virtual Memory</h1>
        <p>Contiguous allocation strategies, paging/segmentation translation, 6 page replacement algorithms, and frame allocation.</p>
      </div>
      <div class="header-verify" id="m4-header-verify"></div>
    </div>

    <div class="tabs-bar" id="m4-tabs">
      <button class="tab-btn ${initialTab === 'contiguous' ? 'active' : ''}" data-tab="contiguous">Contiguous (First/Best/Worst Fit)</button>
      <button class="tab-btn ${initialTab === 'paging' ? 'active' : ''}" data-tab="paging">Paging</button>
      <button class="tab-btn ${initialTab === 'segmentation' ? 'active' : ''}" data-tab="segmentation">Segmentation</button>
      <button class="tab-btn ${initialTab === 'replacement' ? 'active' : ''}" data-tab="replacement">Page Replacement (6 Algos)</button>
      <button class="tab-btn ${initialTab === 'frame-alloc' ? 'active' : ''}" data-tab="frame-alloc">Frame Allocation</button>
    </div>

    <div id="m4-content"></div>
    <div id="m4-explanation"></div>
  `;

  const syncHeaderVerify = practicalId => {
    const hv = container.querySelector('#m4-header-verify');
    if (!hv || !practicalId) return;
    const st = getPracticalStatus(practicalId);
    hv.innerHTML = `
      <span class="badge ${st === 'completed' ? 'badge-success' : st === 'attempted' ? 'badge-info' : ''}" id="m4-st-${practicalId}">${st.toUpperCase()}</span>
      <button type="button" class="btn btn-teal btn-sm" id="m4-done-${practicalId}" ${st === 'completed' ? 'disabled' : ''}>
        ${st === 'completed' ? 'Completed' : 'Mark Practical Completed'}
      </button>
    `;
    const btn = document.getElementById(`m4-done-${practicalId}`);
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
      module: 'Module 04: Memory & Virtual Memory',
      practicalId,
      practicalTitle: MODULE4_EXPLANATIONS[practicalId]?.title || practicalId,
      algorithm: practicalId.replace('m4-', '').toUpperCase()
    });
    if (renderedExpId === practicalId) return;
    renderedExpId = practicalId;
    const expEl = container.querySelector('#m4-explanation');
    if (expEl && MODULE4_EXPLANATIONS[practicalId]) {
      expEl.innerHTML = renderExplanationHTML(practicalId, MODULE4_EXPLANATIONS[practicalId]);
      bindExplanationToggles(expEl);
    }
  };

  const switchTab = key => {
    destroyModule4();
    container.querySelectorAll('#m4-tabs .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === key));
    const el = container.querySelector('#m4-content');
    if (key === 'contiguous') renderContiguousTab(el, updateExplanation);
    else if (key === 'paging') { updateExplanation('m4-paging'); renderPagingTab(el); }
    else if (key === 'segmentation') { updateExplanation('m4-segmentation'); renderSegmentationTab(el); }
    else if (key === 'replacement') renderReplacementTab(el, updateExplanation);
    else { updateExplanation('m4-frame-alloc'); renderFrameAllocTab(el); }
  };

  container.querySelectorAll('#m4-tabs .tab-btn').forEach(btn => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });

  switchTab(initialTab);
}

function renderVerifyBar() {
  return '';
}

function bindVerifyBar() {}

function renderContiguousTab(el, updateExplanation) {
  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">Memory Partitions & Processes</h3>
        <div class="form-group">
          <label class="form-label" for="m4-fit-algo">Allocation Strategy</label>
          <select id="m4-fit-algo" class="form-select">
            <option value="first-fit">First Fit</option>
            <option value="best-fit">Best Fit</option>
            <option value="worst-fit">Worst Fit</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="m4-blocks">Memory Blocks (KB, comma-separated)</label>
          <input id="m4-blocks" class="form-input" value="100, 500, 200, 300, 600" />
        </div>
        <div class="form-group">
          <label class="form-label" for="m4-procs">Process Sizes (KB, comma-separated)</label>
          <input id="m4-procs" class="form-input" value="212, 417, 112, 426" />
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="m4-fit-run">Allocate Memory</button>
        <div id="m4-fit-err"></div>
      </div>

      <div class="card">
        <h3 class="card-title">Partition Map & Fragmentation</h3>
        <div id="m4-fit-map"></div>
        <div class="grid-3" id="m4-fit-metrics" style="margin:14px 0;"></div>
        <div class="log-console" id="m4-fit-log"></div>
      </div>
    </div>
    <div id="m4-fit-verify"></div>
  `;

  const run = () => {
    const errEl = document.getElementById('m4-fit-err');
    errEl.innerHTML = '';
    try {
      const strat = document.getElementById('m4-fit-algo').value;
      const blocks = document.getElementById('m4-blocks').value.split(',').map(s => Number(s.trim()));
      const procs = document
        .getElementById('m4-procs')
        .value.split(',')
        .map((s, i) => ({ pid: `P${i + 1}`, size: Number(s.trim()) }));

      const res = allocateMemory(blocks, procs, strat);
      const practicalId = strat === 'first-fit' ? 'm4-first-fit' : strat === 'best-fit' ? 'm4-best-fit' : 'm4-worst-fit';
      if (updateExplanation) updateExplanation(practicalId);
      markAttempted(practicalId);

      document.getElementById('m4-fit-map').innerHTML = renderMemoryBlocksHTML(res.blocksState);
      document.getElementById('m4-fit-metrics').innerHTML = `
        <div class="metric-card"><div class="metric-label">Allocated</div><div class="metric-value">${res.allocations.length} / ${procs.length}</div></div>
        <div class="metric-card"><div class="metric-label">Internal Frag</div><div class="metric-value">${res.totalInternalFrag} KB</div></div>
        <div class="metric-card"><div class="metric-label">External Frag</div><div class="metric-value">${res.externalFrag} KB</div></div>
      `;
      document.getElementById('m4-fit-log').innerHTML = res.steps
        .map(s => `<div class="log-entry">• ${escapeHTML(s.note)}</div>`)
        .join('');

      document.getElementById('m4-fit-verify').innerHTML = renderVerifyBar(practicalId);
      bindVerifyBar(practicalId);
    } catch (err) {
      errEl.innerHTML = `<div class="form-error">${escapeHTML(err.message)}</div>`;
    }
  };

  document.getElementById('m4-fit-run').onclick = run;
  document.getElementById('m4-fit-algo').onchange = run;
  run();
}

function renderPagingTab(el) {
  const pageTable = [
    { page: 0, frame: 5, valid: true },
    { page: 1, frame: 2, valid: true },
    { page: 2, frame: 7, valid: true },
    { page: 3, frame: null, valid: false }
  ];
  const tlb = [{ page: 0, frame: 5 }];

  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">Logical Address Input</h3>
        <div class="form-group">
          <label class="form-label" for="m4-pg-size">Page Size (bytes)</label>
          <input type="number" id="m4-pg-size" class="form-input" min="1" value="1024" />
        </div>
        <div class="form-group">
          <label class="form-label" for="m4-pg-la">Logical Address (bytes)</label>
          <input type="number" id="m4-pg-la" class="form-input" min="0" value="2500" />
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="m4-pg-run">Translate Address</button>
        <div id="m4-pg-err"></div>
      </div>

      <div class="card">
        <h3 class="card-title">Page Table & Physical Address Translation</h3>
        <div id="m4-pg-out" style="margin-bottom:14px;"></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Page #</th><th>Frame #</th><th>Valid Bit</th><th>In TLB?</th></tr></thead>
            <tbody>
              ${pageTable
                .map(
                  r => `<tr>
                    <td class="mono">${r.page}</td>
                    <td class="mono">${r.frame !== null ? r.frame : '—'}</td>
                    <td><span class="badge ${r.valid ? 'badge-success' : 'badge-danger'}">${r.valid ? '1 (Valid)' : '0 (Invalid)'}</span></td>
                    <td class="mono">${tlb.some(t => t.page === r.page) ? 'YES' : 'NO'}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    ${renderVerifyBar('m4-paging')}
  `;
  bindVerifyBar('m4-paging');

  const run = () => {
    const errEl = document.getElementById('m4-pg-err');
    errEl.innerHTML = '';
    try {
      const ps = Number(document.getElementById('m4-pg-size').value);
      const la = Number(document.getElementById('m4-pg-la').value);
      const res = translatePaging(la, ps, pageTable, tlb);
      markAttempted('m4-paging');

      document.getElementById('m4-pg-out').innerHTML = res.pageFault
        ? `<div class="callout callout-warning"><strong>PAGE FAULT:</strong> Page ${res.pageNumber}, Offset ${res.offset} — ${escapeHTML(res.error)}</div>`
        : `<div class="callout callout-info">
            <strong>Page ${res.pageNumber} | Offset ${res.offset}</strong> → Frame ${res.frameNumber}
            (${res.tlbHit ? 'TLB HIT' : 'Page Table Lookup'}) →
            <strong>Physical Address = ${res.frameNumber} × ${res.pageSize} + ${res.offset} = ${res.physicalAddress}</strong>
          </div>`;
    } catch (err) {
      errEl.innerHTML = `<div class="form-error">${escapeHTML(err.message)}</div>`;
    }
  };

  document.getElementById('m4-pg-run').onclick = run;
  run();
}

function renderSegmentationTab(el) {
  const segTable = [
    { segment: 0, base: 1400, limit: 1000 },
    { segment: 1, base: 6300, limit: 400 },
    { segment: 2, base: 4300, limit: 400 },
    { segment: 3, base: 3200, limit: 1100 }
  ];

  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">Segment & Offset</h3>
        <div class="form-group">
          <label class="form-label" for="m4-seg-id">Segment Number</label>
          <select id="m4-seg-id" class="form-select">
            <option value="0">Segment 0 (Base 1400, Limit 1000)</option>
            <option value="1">Segment 1 (Base 6300, Limit 400)</option>
            <option value="2">Segment 2 (Base 4300, Limit 400)</option>
            <option value="3">Segment 3 (Base 3200, Limit 1100)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="m4-seg-off">Offset</label>
          <input type="number" id="m4-seg-off" class="form-input" min="0" value="250" />
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="m4-seg-run">Translate</button>
      </div>

      <div class="card">
        <h3 class="card-title">Segment Table & Bounds Check</h3>
        <div id="m4-seg-out" style="margin-bottom:14px;"></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Segment</th><th>Base</th><th>Limit</th></tr></thead>
            <tbody>
              ${segTable.map(s => `<tr><td class="mono">${s.segment}</td><td class="mono">${s.base}</td><td class="mono">${s.limit}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    ${renderVerifyBar('m4-segmentation')}
  `;
  bindVerifyBar('m4-segmentation');

  const run = () => {
    const seg = Number(document.getElementById('m4-seg-id').value);
    const off = Number(document.getElementById('m4-seg-off').value);
    const res = translateSegmentation(seg, off, segTable);
    markAttempted('m4-segmentation');
    document.getElementById('m4-seg-out').innerHTML = res.valid
      ? `<div class="callout callout-info"><strong>VALID:</strong> Physical Address = ${res.base} + ${res.offset} = <strong>${res.physicalAddress}</strong></div>`
      : `<div class="callout callout-warning"><strong>TRAP:</strong> ${escapeHTML(res.error)}</div>`;
  };

  document.getElementById('m4-seg-run').onclick = run;
  run();
}

function renderReplacementTab(el, updateExplanation) {
  const settings = getSettings();
  const ALGO_IDS = {
    fifo: 'm4-fifo',
    optimal: 'm4-optimal',
    lru: 'm4-lru',
    'second-chance': 'm4-second-chance',
    lfu: 'm4-lfu',
    mfu: 'm4-mfu'
  };

  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">Page Replacement Configuration</h3>
        <div class="form-group">
          <label class="form-label" for="m4-pr-algo">Algorithm</label>
          <select id="m4-pr-algo" class="form-select">
            <option value="fifo">FIFO (First-In, First-Out)</option>
            <option value="optimal">Optimal (OPT)</option>
            <option value="lru">LRU (Least Recently Used)</option>
            <option value="second-chance">Second Chance (Clock)</option>
            <option value="lfu">LFU (Least Frequently Used)</option>
            <option value="mfu">MFU (Most Frequently Used)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="m4-pr-frames">Frame Count (1–10)</label>
          <input type="number" id="m4-pr-frames" class="form-input" min="1" max="10" value="${settings.defaultFrames || 3}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="m4-pr-refs">Reference String (space or comma separated)</label>
          <input id="m4-pr-refs" class="form-input" value="7 0 1 2 0 3 0 4 2 3 0 3 2" />
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" id="m4-pr-run">Simulate</button>
          <button type="button" class="btn btn-secondary btn-sm" id="m4-pr-belady">Belady's Anomaly Preset</button>
        </div>
        <div id="m4-pr-err"></div>
      </div>

      <div class="card">
        <h3 class="card-title">Frame Allocation Trace</h3>
        ${renderPlaybackBarHTML('m4-pr', 'Ref')}
        <div class="grid-4" id="m4-pr-metrics" style="margin-bottom:14px;"></div>
        <div id="m4-pr-matrix"></div>
      </div>
    </div>
    <div id="m4-pr-verify"></div>
  `;

  const run = () => {
    destroyModule4();
    const errEl = document.getElementById('m4-pr-err');
    errEl.innerHTML = '';
    try {
      const algo = document.getElementById('m4-pr-algo').value;
      const frames = Number(document.getElementById('m4-pr-frames').value);
      const refs = document.getElementById('m4-pr-refs').value;
      const res = runPageReplacement(refs, frames, algo);

      const practicalId = ALGO_IDS[algo];
      if (updateExplanation) updateExplanation(practicalId);
      markAttempted(practicalId);
      setAIContext({
        inputs: { frames, referenceString: refs },
        output: { faults: res.faults, hits: res.hits, faultRate: res.faultRate, hitRate: res.hitRate }
      });

      document.getElementById('m4-pr-metrics').innerHTML = `
        <div class="metric-card"><div class="metric-label">Total Refs</div><div class="metric-value">${res.refs.length}</div></div>
        <div class="metric-card"><div class="metric-label">Page Faults</div><div class="metric-value">${res.faults}</div></div>
        <div class="metric-card"><div class="metric-label">Page Hits</div><div class="metric-value">${res.hits}</div></div>
        <div class="metric-card"><div class="metric-label">Fault Rate</div><div class="metric-value">${res.faultRate}%</div></div>
      `;

      const matrixEl = document.getElementById('m4-pr-matrix');
      let syncBar = null;
      activeController = createPlaybackController({
        totalSteps: res.steps.length,
        onStep: step => {
          const limit = step === 0 ? res.steps.length : step;
          matrixEl.innerHTML = renderPageFrameMatrixHTML(res, limit);
        },
        onStateChange: st => syncBar && syncBar(st)
      });
      syncBar = bindPlaybackBar('m4-pr', activeController, 'Ref');
      matrixEl.innerHTML = renderPageFrameMatrixHTML(res, res.steps.length);

      document.getElementById('m4-pr-verify').innerHTML = renderVerifyBar(practicalId);
      bindVerifyBar(practicalId);
    } catch (err) {
      errEl.innerHTML = `<div class="form-error">${escapeHTML(err.message)}</div>`;
    }
  };

  document.getElementById('m4-pr-run').onclick = run;
  document.getElementById('m4-pr-algo').onchange = run;
  document.getElementById('m4-pr-belady').onclick = () => {
    document.getElementById('m4-pr-algo').value = 'fifo';
    document.getElementById('m4-pr-refs').value = '1 2 3 4 1 2 5 1 2 3 4 5';
    document.getElementById('m4-pr-frames').value = 4;
    run();
  };
  run();
}

function renderFrameAllocTab(el) {
  el.innerHTML = `
    <div class="split-lab">
      <div class="card">
        <h3 class="card-title">Frame Allocation Parameters</h3>
        <div class="form-group">
          <label class="form-label" for="m4-fa-total">Total Available Frames</label>
          <input type="number" id="m4-fa-total" class="form-input" min="3" value="64" />
        </div>
        <div class="form-group">
          <label class="form-label" for="m4-fa-strat">Strategy</label>
          <select id="m4-fa-strat" class="form-select">
            <option value="proportional">Proportional Allocation</option>
            <option value="equal">Equal Allocation</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="m4-fa-sizes">Process Sizes (pages, comma-separated)</label>
          <input id="m4-fa-sizes" class="form-input" value="10, 127, 45" />
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="m4-fa-run">Compute Allocation</button>
      </div>

      <div class="card">
        <h3 class="card-title">Frame Distribution</h3>
        <div class="table-wrap" id="m4-fa-out"></div>
      </div>
    </div>
    ${renderVerifyBar('m4-frame-alloc')}
  `;
  bindVerifyBar('m4-frame-alloc');

  const run = () => {
    const total = Number(document.getElementById('m4-fa-total').value);
    const strat = document.getElementById('m4-fa-strat').value;
    const procs = document
      .getElementById('m4-fa-sizes')
      .value.split(',')
      .map((s, i) => ({ pid: `P${i + 1}`, size: Number(s.trim()) }));
    const res = allocateFrames(total, procs, strat);
    markAttempted('m4-frame-alloc');

    document.getElementById('m4-fa-out').innerHTML = `
      <table class="data-table">
        <thead><tr><th>Process</th><th>Size (Pages)</th><th>Allocated Frames</th><th>Formula</th></tr></thead>
        <tbody>
          ${res
            .map(
              r => `<tr>
                <td class="mono"><strong>${r.pid}</strong></td>
                <td class="mono">${r.size}</td>
                <td class="mono"><strong>${r.frames}</strong></td>
                <td class="mono">${escapeHTML(r.formula)}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  };

  document.getElementById('m4-fa-run').onclick = run;
  run();
}
