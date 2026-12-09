/**
 * NEXUS OS — Disk Scheduling & File Allocation Simulation Renderers
 */

import { escapeHTML } from '../navigation.js';

export function renderDiskSeekSVG(result, activeLimit = result.sequence.length) {
  const { sequence, diskSize } = result;
  const maxCyl = diskSize - 1;
  const width = 680;
  const padX = 40;
  const padY = 36;
  const rowH = 28;
  const height = Math.max(180, padY * 2 + (sequence.length - 1) * rowH);
  const plotW = width - padX * 2;

  const xOf = cyl => padX + (cyl / maxCyl) * plotW;
  const yOf = idx => padY + idx * rowH;

  const shownSeq = sequence.slice(0, Math.max(1, activeLimit));

  const polylinePts = shownSeq.map((cyl, idx) => `${xOf(cyl).toFixed(1)},${yOf(idx).toFixed(1)}`).join(' ');

  const points = shownSeq
    .map((cyl, idx) => {
      const x = xOf(cyl);
      const y = yOf(idx);
      return `
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${idx === 0 ? '#18181B' : '#0F766E'}" />
        <text x="${(x + 8).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-family="monospace" font-size="10.5" fill="#18181B">${cyl}</text>
      `;
    })
    .join('');

  return `
    <div class="svg-chart-wrap">
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-label="Disk Head Movement Chart">
        <line x1="${padX}" y1="20" x2="${width - padX}" y2="20" stroke="#D4D4D8" stroke-width="1.5" />
        <text x="${padX}" y="14" font-family="monospace" font-size="10" fill="#71717A">0</text>
        <text x="${width - padX}" y="14" text-anchor="end" font-family="monospace" font-size="10" fill="#71717A">${maxCyl}</text>
        <polyline points="${polylinePts}" fill="none" stroke="#0F766E" stroke-width="2" />
        ${points}
      </svg>
    </div>
  `;
}

export function renderDiskBlocksGridHTML(blocks) {
  const cells = blocks
    .map((b, idx) => {
      if (!b) {
        return `<div class="disk-block"><div style="opacity:0.6">#${idx}</div><div>FREE</div></div>`;
      }
      const cls = b.type === 'index' ? 'index-block' : 'used';
      const extra = b.next !== undefined ? `→${b.next === -1 ? 'EOF' : b.next}` : b.type === 'index' ? 'IDX' : '';
      return `
        <div class="disk-block ${cls}" title="Block ${idx}: ${escapeHTML(b.file)}">
          <div>#${idx}</div>
          <div>${escapeHTML(b.file)}</div>
          ${extra ? `<div style="font-size:0.65rem;">${extra}</div>` : ''}
        </div>
      `;
    })
    .join('');

  return `<div class="disk-grid">${cells}</div>`;
}
