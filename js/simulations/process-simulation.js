/**
 * NEXUS OS — Process & CPU Scheduling Simulation Engine
 * Provides reusable PlaybackController (Run, Pause, Resume, Step Forward, Reset)
 * and Gantt chart / metrics rendering helpers.
 */

import { getSettings } from '../storage.js';
import { escapeHTML } from '../navigation.js';

const PROCESS_COLORS = [
  { bg: '#0F766E', text: '#FFFFFF' },
  { bg: '#1D4ED8', text: '#FFFFFF' },
  { bg: '#B45309', text: '#FFFFFF' },
  { bg: '#4338CA', text: '#FFFFFF' },
  { bg: '#047857', text: '#FFFFFF' },
  { bg: '#9F1239', text: '#FFFFFF' },
  { bg: '#3F3F46', text: '#FFFFFF' },
  { bg: '#0369A1', text: '#FFFFFF' }
];

export function getProcessColor(pid) {
  if (pid === 'IDLE') return { bg: 'var(--bg-muted)', text: 'var(--text-muted)' };
  let hash = 0;
  for (let i = 0; i < pid.length; i++) {
    hash = (hash * 31 + pid.charCodeAt(i)) | 0;
  }
  return PROCESS_COLORS[Math.abs(hash) % PROCESS_COLORS.length];
}

export function createPlaybackController({ totalSteps, onStep, onStateChange }) {
  let currentStep = 0;
  let status = 'idle'; // 'idle' | 'playing' | 'paused' | 'finished'
  let timerId = null;

  const stopTimer = () => {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  };

  const notify = () => {
    if (onStep) onStep(currentStep, totalSteps);
    if (onStateChange) onStateChange({ currentStep, totalSteps, status });
  };

  const startLoop = () => {
    stopTimer();
    const speed = getSettings().speedMs || 600;
    timerId = setInterval(() => {
      if (currentStep >= totalSteps) {
        status = 'finished';
        stopTimer();
        notify();
        return;
      }
      currentStep++;
      if (currentStep >= totalSteps) {
        status = 'finished';
        stopTimer();
      }
      notify();
    }, speed);
  };

  return {
    run() {
      if (totalSteps <= 0) return;
      currentStep = 1;
      status = currentStep >= totalSteps ? 'finished' : 'playing';
      notify();
      if (status === 'playing') startLoop();
    },
    pause() {
      if (status !== 'playing') return;
      stopTimer();
      status = 'paused';
      notify();
    },
    resume() {
      if (status !== 'paused' || currentStep >= totalSteps) return;
      status = 'playing';
      notify();
      startLoop();
    },
    stepForward() {
      stopTimer();
      if (currentStep < totalSteps) {
        currentStep++;
        status = currentStep >= totalSteps ? 'finished' : 'paused';
        notify();
      }
    },
    reset() {
      stopTimer();
      currentStep = 0;
      status = 'idle';
      notify();
    },
    destroy() {
      stopTimer();
    },
    getState() {
      return { currentStep, totalSteps, status };
    }
  };
}

export function renderPlaybackBarHTML(prefix, stepLabel = 'Step') {
  return `
    <div class="playback-bar" data-playback="${prefix}">
      <div class="playback-buttons">
        <button type="button" class="btn btn-primary btn-sm" id="${prefix}-run">Run</button>
        <button type="button" class="btn btn-secondary btn-sm" id="${prefix}-pause" disabled>Pause</button>
        <button type="button" class="btn btn-secondary btn-sm" id="${prefix}-resume" disabled>Resume</button>
        <button type="button" class="btn btn-secondary btn-sm" id="${prefix}-step">Step Forward</button>
        <button type="button" class="btn btn-ghost btn-sm" id="${prefix}-reset">Reset</button>
      </div>
      <div class="playback-status">
        <span id="${prefix}-status-badge" class="badge">READY</span>
        <span id="${prefix}-step-counter">${stepLabel}: 0 / 0</span>
      </div>
    </div>
  `;
}

export function bindPlaybackBar(prefix, controller, stepLabel = 'Step') {
  const btnRun = document.getElementById(`${prefix}-run`);
  const btnPause = document.getElementById(`${prefix}-pause`);
  const btnResume = document.getElementById(`${prefix}-resume`);
  const btnStep = document.getElementById(`${prefix}-step`);
  const btnReset = document.getElementById(`${prefix}-reset`);
  const badge = document.getElementById(`${prefix}-status-badge`);
  const counter = document.getElementById(`${prefix}-step-counter`);

  const syncButtons = ({ currentStep, totalSteps, status }) => {
    if (btnRun) btnRun.disabled = status === 'playing';
    if (btnPause) btnPause.disabled = status !== 'playing';
    if (btnResume) btnResume.disabled = status !== 'paused';
    if (btnStep) btnStep.disabled = status === 'playing' || currentStep >= totalSteps;
    if (btnReset) btnReset.disabled = currentStep === 0 && status === 'idle';
    if (badge) badge.textContent = status.toUpperCase();
    if (counter) counter.textContent = `${stepLabel}: ${currentStep} / ${totalSteps}`;
  };

  if (btnRun) btnRun.onclick = () => controller.run();
  if (btnPause) btnPause.onclick = () => controller.pause();
  if (btnResume) btnResume.onclick = () => controller.resume();
  if (btnStep) btnStep.onclick = () => controller.stepForward();
  if (btnReset) btnReset.onclick = () => controller.reset();

  syncButtons(controller.getState());
  return syncButtons;
}

export function renderGanttChartHTML(gantt, activeLimit = gantt.length) {
  if (!gantt || gantt.length === 0) {
    return '<p class="card-subtitle">No Gantt segments to display.</p>';
  }
  const totalTime = gantt[gantt.length - 1].end || 1;

  const blocksHTML = gantt
    .map((seg, idx) => {
      const dur = seg.end - seg.start;
      const pct = Math.max(4, (dur / totalTime) * 100);
      const colors = getProcessColor(seg.pid);
      const isIdle = seg.pid === 'IDLE';
      const isDimmed = idx >= activeLimit;
      const isCurrent = idx === activeLimit - 1;
      const queueTag = seg.queue !== undefined ? ` <span style="font-size:0.65rem;opacity:0.8">Q${seg.queue}</span>` : '';
      return `
        <div class="gantt-block ${isIdle ? 'idle' : ''} ${isDimmed ? 'dimmed' : ''} ${isCurrent ? 'active-step' : ''}"
             style="flex: ${pct} 0 auto; background: ${colors.bg}; color: ${colors.text};"
             title="${escapeHTML(seg.pid)}: ${seg.start} to ${seg.end} (duration ${dur})">
          <span>${escapeHTML(seg.pid)}${queueTag}</span>
          <span style="font-size:0.68rem;opacity:0.85">${seg.start}–${seg.end}</span>
        </div>
      `;
    })
    .join('');

  return `
    <div class="gantt-container">
      <div class="gantt-track">${blocksHTML}</div>
    </div>
  `;
}
