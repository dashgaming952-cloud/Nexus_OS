/**
 * NEXUS OS — Deadlock & RAG SVG Simulation Renderers
 */

import { escapeHTML } from '../navigation.js';

export function renderRAGSVG(processes, resources, edges, cycle = null) {
  const width = 540;
  const height = 280;
  const pSpacing = width / (processes.length + 1);
  const rSpacing = width / (resources.length + 1);

  const pos = new Map();
  processes.forEach((p, i) => {
    pos.set(p, { x: pSpacing * (i + 1), y: 65, type: 'P' });
  });
  resources.forEach((r, i) => {
    pos.set(r.id, { x: rSpacing * (i + 1), y: 210, type: 'R', instances: r.instances });
  });

  const cyclePairs = new Set();
  if (cycle && cycle.length > 1) {
    for (let i = 0; i < cycle.length - 1; i++) {
      cyclePairs.add(`${cycle[i]}->${cycle[i + 1]}`);
    }
  }

  const edgeLines = edges
    .map(e => {
      const from = pos.get(e.from);
      const to = pos.get(e.to);
      if (!from || !to) return '';
      const isCycle = cyclePairs.has(`${e.from}->${e.to}`);
      const color = isCycle ? '#B91C1C' : '#52525B';

      // Shorten line to stop at node border
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.hypot(dx, dy) || 1;
      const padStart = 24;
      const padEnd = 26;
      const x1 = from.x + (dx / dist) * padStart;
      const y1 = from.y + (dy / dist) * padStart;
      const x2 = to.x - (dx / dist) * padEnd;
      const y2 = to.y - (dy / dist) * padEnd;

      return `
        <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
              stroke="${color}" stroke-width="${isCycle ? 2.5 : 1.5}"
              marker-end="url(#${isCycle ? 'arrow-red' : 'arrow-dark'})" />
      `;
    })
    .join('');

  const pNodes = processes
    .map(p => {
      const { x, y } = pos.get(p);
      const inCycle = cycle && cycle.includes(p);
      return `
        <circle cx="${x}" cy="${y}" r="22" fill="${inCycle ? '#FEF2F2' : '#FFFFFF'}"
                stroke="${inCycle ? '#B91C1C' : '#18181B'}" stroke-width="2" />
        <text x="${x}" y="${y + 4}" text-anchor="middle" font-family="monospace" font-size="12" font-weight="bold" fill="#18181B">${escapeHTML(p)}</text>
      `;
    })
    .join('');

  const rNodes = resources
    .map(r => {
      const { x, y } = pos.get(r.id);
      const inCycle = cycle && cycle.includes(r.id);
      const dots = Array.from({ length: Math.min(4, r.instances) }, (_, k) => {
        const dx = (k - (Math.min(4, r.instances) - 1) / 2) * 9;
        return `<circle cx="${x + dx}" cy="${y + 10}" r="2.5" fill="#18181B" />`;
      }).join('');
      return `
        <rect x="${x - 22}" y="${y - 22}" width="44" height="44" rx="4"
              fill="${inCycle ? '#FEF2F2' : '#F4F4F5'}"
              stroke="${inCycle ? '#B91C1C' : '#18181B'}" stroke-width="2" />
        <text x="${x}" y="${y - 2}" text-anchor="middle" font-family="monospace" font-size="11" font-weight="bold" fill="#18181B">${escapeHTML(r.id)}</text>
        ${dots}
      `;
    })
    .join('');

  return `
    <div class="svg-chart-wrap" style="text-align:center;">
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-label="Resource Allocation Graph">
        <defs>
          <marker id="arrow-dark" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L6,3 z" fill="#52525B" />
          </marker>
          <marker id="arrow-red" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L6,3 z" fill="#B91C1C" />
          </marker>
        </defs>
        ${edgeLines}
        ${pNodes}
        ${rNodes}
      </svg>
    </div>
  `;
}
