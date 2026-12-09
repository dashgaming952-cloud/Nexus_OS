/**
 * NEXUS OS — Synchronization Simulation Renderers
 */

import { escapeHTML } from '../navigation.js';

export function renderPetersonStepHTML(step) {
  if (!step) return '';
  return `
    <div class="grid-2" style="margin-bottom: 14px;">
      <div class="card" style="padding: 14px;">
        <div class="metric-label">Shared Variables</div>
        <div class="pcb-grid" style="margin-top: 8px;">
          <div class="pcb-field">
            <div class="pcb-field-label">flag[0] (P0 wants CS)</div>
            <div class="pcb-field-val">${step.flag[0]}</div>
          </div>
          <div class="pcb-field">
            <div class="pcb-field-label">flag[1] (P1 wants CS)</div>
            <div class="pcb-field-val">${step.flag[1]}</div>
          </div>
          <div class="pcb-field">
            <div class="pcb-field-label">turn</div>
            <div class="pcb-field-val">P${step.turn} (${step.turn})</div>
          </div>
          <div class="pcb-field">
            <div class="pcb-field-label">Mutual Exclusion</div>
            <div class="pcb-field-val" style="color: ${step.mutualExclusionOk ? 'var(--accent-green)' : 'var(--accent-red)'};">
              ${step.mutualExclusionOk ? 'PRESERVED' : 'VIOLATED'}
            </div>
          </div>
        </div>
      </div>
      <div class="card" style="padding: 14px;">
        <div class="metric-label">Process States</div>
        <div class="state-diagram" style="margin-top: 8px;">
          <div class="state-node ${step.state[0] === 'CRITICAL' ? 'active' : ''}">P0: ${escapeHTML(step.state[0])}</div>
          <div class="state-node ${step.state[1] === 'CRITICAL' ? 'active' : ''}">P1: ${escapeHTML(step.state[1])}</div>
        </div>
      </div>
    </div>
    <div class="callout ${step.conflict ? 'callout-warning' : 'callout-info'}">
      <strong>[${escapeHTML(step.actor)} — ${escapeHTML(step.action)}]</strong> ${escapeHTML(step.note)}
    </div>
  `;
}

export function renderProducerConsumerStepHTML(step) {
  if (!step) return '';
  const slots = Array.from({ length: step.capacity }, (_, idx) => {
    const val = step.buffer[idx];
    return `
      <div class="buffer-slot ${val ? 'filled' : ''}">
        <span style="font-size:0.65rem;opacity:0.7;">#${idx}</span>
        <span>${val ? escapeHTML(val) : 'EMPTY'}</span>
      </div>
    `;
  }).join('');

  return `
    <div class="grid-3" style="margin-bottom: 14px;">
      <div class="metric-card">
        <div class="metric-label">mutex</div>
        <div class="metric-value">${step.mutex}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">empty</div>
        <div class="metric-value">${step.empty}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">full</div>
        <div class="metric-value">${step.full}</div>
      </div>
    </div>
    <div class="form-label">Bounded Buffer (${step.buffer.length} / ${step.capacity} occupied)</div>
    <div class="buffer-slots" style="margin-bottom: 14px;">${slots}</div>
    <div class="callout ${step.status === 'BLOCKED' ? 'callout-warning' : 'callout-info'}">
      <strong>[${escapeHTML(step.action)}]</strong> ${escapeHTML(step.note)}
    </div>
  `;
}

export function renderDiningPhilosophersSVG(step) {
  if (!step) return '';
  const cx = 180;
  const cy = 150;
  const rPhil = 105;
  const rFork = 65;

  const philColor = st => {
    if (st === 'EATING') return '#0F766E';
    if (st === 'HUNGRY') return '#B45309';
    return '#3F3F46';
  };

  let nodes = '';
  for (let i = 0; i < 5; i++) {
    const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const px = cx + rPhil * Math.cos(angle);
    const py = cy + rPhil * Math.sin(angle);

    const forkAngle = angle + Math.PI / 5;
    const fx = cx + rFork * Math.cos(forkAngle);
    const fy = cy + rFork * Math.sin(forkAngle);
    const forkOwner = step.forks[i];

    nodes += `
      <circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="10"
              fill="${forkOwner !== null ? '#B45309' : '#E4E4E7'}"
              stroke="#18181B" stroke-width="1" />
      <text x="${fx.toFixed(1)}" y="${(fy + 3).toFixed(1)}" text-anchor="middle"
            font-size="9" font-family="monospace" fill="${forkOwner !== null ? '#FFFFFF' : '#18181B'}">
        F${i}
      </text>
      <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="24"
              fill="${philColor(step.states[i])}" stroke="#18181B" stroke-width="1.5" />
      <text x="${px.toFixed(1)}" y="${(py - 2).toFixed(1)}" text-anchor="middle"
            font-size="11" font-weight="bold" font-family="monospace" fill="#FFFFFF">P${i}</text>
      <text x="${px.toFixed(1)}" y="${(py + 10).toFixed(1)}" text-anchor="middle"
            font-size="7.5" font-family="monospace" fill="#FFFFFF">${step.states[i]}</text>
    `;
  }

  return `
    <div class="svg-chart-wrap" style="text-align:center;">
      <svg width="360" height="300" viewBox="0 0 360 300" aria-label="Dining Philosophers Table">
        <circle cx="${cx}" cy="${cy}" r="42" fill="var(--bg-subtle)" stroke="var(--border-strong)" stroke-width="1.5" />
        <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--text-muted)">TABLE</text>
        ${nodes}
      </svg>
    </div>
    <div class="callout ${step.deadlocked ? 'callout-warning' : 'callout-info'}" style="margin-top: 12px;">
      ${escapeHTML(step.note)}
    </div>
  `;
}
