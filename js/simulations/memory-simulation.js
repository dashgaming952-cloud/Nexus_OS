/**
 * NEXUS OS — Memory & Page Replacement Simulation Renderers
 */

import { escapeHTML } from '../navigation.js';

export function renderMemoryBlocksHTML(blocksState) {
  const total = blocksState.reduce((s, b) => s + b.originalSize, 0) || 1;
  const segs = blocksState
    .map(b => {
      const pct = Math.max(8, (b.originalSize / total) * 100);
      if (b.allocatedTo.length === 0) {
        return `
          <div class="memory-segment free" style="flex: ${pct} 0 auto;">
            <span>${escapeHTML(b.id)} (FREE)</span>
            <span>${b.originalSize} KB</span>
          </div>
        `;
      }
      const proc = b.allocatedTo[0];
      const usedPct = (proc.size / b.originalSize) * pct;
      const fragPct = ((b.originalSize - proc.size) / b.originalSize) * pct;
      return `
        <div class="memory-segment allocated" style="flex: ${usedPct} 0 auto;">
          <span>${escapeHTML(proc.pid)} (${escapeHTML(b.id)})</span>
          <span>${proc.size} KB</span>
        </div>
        ${
          b.remaining > 0
            ? `<div class="memory-segment internal-frag" style="flex: ${fragPct} 0 auto;" title="Internal Fragmentation">
                <span>Frag</span>
                <span>${b.remaining} KB</span>
              </div>`
            : ''
        }
      `;
    })
    .join('');

  return `<div class="memory-bar">${segs}</div>`;
}

export function renderPageFrameMatrixHTML(result, activeLimit = result.steps.length) {
  if (!result || !result.steps.length) return '';
  const cols = result.steps
    .map((st, idx) => {
      const dimmed = idx >= activeLimit;
      const isCurrent = idx === activeLimit - 1;
      const cells = st.frames
        .map((f, fIdx) => {
          const refBitTag = st.refBits && f !== null ? `<sup style="font-size:0.62rem;opacity:0.7;">r=${st.refBits[fIdx]}</sup>` : '';
          return `<div class="frame-cell">${f !== null ? `${f}${refBitTag}` : '—'}</div>`;
        })
        .join('');
      return `
        <div class="frame-col ${dimmed ? 'dimmed' : ''} ${isCurrent ? 'current' : ''}">
          <div class="frame-ref">${st.page}</div>
          ${cells}
          <div class="frame-status ${st.hit ? 'hit' : 'fault'}">${st.hit ? 'HIT' : 'FAULT'}</div>
        </div>
      `;
    })
    .join('');

  return `<div class="frame-matrix">${cols}</div>`;
}
