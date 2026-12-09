/**
 * NEXUS OS — Curriculum Catalog & Progress Tracker
 * Single source of truth for all 5 modules and their practical exercises.
 */

import { loadState, saveState } from './storage.js';

export const MODULES_CATALOG = [
  {
    id: 'module-1',
    number: '01',
    title: 'OS Fundamentals & Processes',
    shortTitle: 'OS & Processes',
    description: 'System calls, user/kernel mode transitions, Process Control Blocks (PCB), state diagrams, and fork() process trees.',
    practicals: [
      { id: 'm1-syscalls', title: 'System Calls & Mode Switch', route: 'module-1', tab: 'syscalls', difficulty: 'Core' },
      { id: 'm1-pcb', title: 'PCB & Process State Transitions', route: 'module-1', tab: 'pcb', difficulty: 'Core' },
      { id: 'm1-fork', title: 'Context Switch & fork() Process Tree', route: 'module-1', tab: 'fork', difficulty: 'Core' }
    ]
  },
  {
    id: 'module-2',
    number: '02',
    title: 'CPU Scheduling',
    shortTitle: 'CPU Scheduling',
    description: 'Preemptive and non-preemptive scheduling algorithms with live Gantt charts, turnaround/waiting/response metrics.',
    practicals: [
      { id: 'm2-fcfs', title: 'FCFS Scheduling', route: 'module-2', tab: 'fcfs', difficulty: 'Core' },
      { id: 'm2-sjf', title: 'SJF (Non-Preemptive)', route: 'module-2', tab: 'sjf', difficulty: 'Core' },
      { id: 'm2-srtf', title: 'SRTF (Preemptive SJF)', route: 'module-2', tab: 'srtf', difficulty: 'Intermediate' },
      { id: 'm2-priority-np', title: 'Non-Preemptive Priority', route: 'module-2', tab: 'priority-np', difficulty: 'Core' },
      { id: 'm2-priority-p', title: 'Preemptive Priority', route: 'module-2', tab: 'priority-p', difficulty: 'Intermediate' },
      { id: 'm2-rr', title: 'Round Robin (RR)', route: 'module-2', tab: 'rr', difficulty: 'Core' },
      { id: 'm2-mlq', title: 'Multilevel Queue (MLQ)', route: 'module-2', tab: 'mlq', difficulty: 'Advanced' },
      { id: 'm2-mlfq', title: 'Multilevel Feedback Queue (MLFQ)', route: 'module-2', tab: 'mlfq', difficulty: 'Advanced' }
    ]
  },
  {
    id: 'module-3',
    number: '03',
    title: 'Synchronization & Deadlocks',
    shortTitle: 'Sync & Deadlocks',
    description: 'Critical-section solutions, semaphores, classical sync problems, Resource Allocation Graphs, Banker’s Algorithm, and recovery.',
    practicals: [
      { id: 'm3-peterson', title: "Peterson's Solution", route: 'module-3', tab: 'peterson', difficulty: 'Core' },
      { id: 'm3-semaphores', title: 'Binary & Counting Semaphores', route: 'module-3', tab: 'semaphores', difficulty: 'Core' },
      { id: 'm3-producer-consumer', title: 'Producer-Consumer Problem', route: 'module-3', tab: 'producer-consumer', difficulty: 'Intermediate' },
      { id: 'm3-readers-writers', title: 'Readers-Writers Problem', route: 'module-3', tab: 'readers-writers', difficulty: 'Intermediate' },
      { id: 'm3-dining-philosophers', title: 'Dining Philosophers Problem', route: 'module-3', tab: 'dining-philosophers', difficulty: 'Intermediate' },
      { id: 'm3-rag', title: 'Resource Allocation Graph (RAG)', route: 'module-3', tab: 'rag', difficulty: 'Intermediate' },
      { id: 'm3-bankers', title: "Banker's Algorithm", route: 'module-3', tab: 'bankers', difficulty: 'Advanced' },
      { id: 'm3-deadlock-recovery', title: 'Deadlock Detection & Recovery', route: 'module-3', tab: 'deadlock-recovery', difficulty: 'Advanced' }
    ]
  },
  {
    id: 'module-4',
    number: '04',
    title: 'Memory Management & Virtual Memory',
    shortTitle: 'Memory & Paging',
    description: 'Contiguous allocation strategies, paging/segmentation translation, page replacement algorithms, and frame allocation.',
    practicals: [
      { id: 'm4-first-fit', title: 'First Fit Allocation', route: 'module-4', tab: 'contiguous', difficulty: 'Core' },
      { id: 'm4-best-fit', title: 'Best Fit Allocation', route: 'module-4', tab: 'contiguous', difficulty: 'Core' },
      { id: 'm4-worst-fit', title: 'Worst Fit Allocation', route: 'module-4', tab: 'contiguous', difficulty: 'Core' },
      { id: 'm4-paging', title: 'Paging Address Translation', route: 'module-4', tab: 'paging', difficulty: 'Core' },
      { id: 'm4-segmentation', title: 'Segmentation Address Translation', route: 'module-4', tab: 'segmentation', difficulty: 'Core' },
      { id: 'm4-fifo', title: 'FIFO Page Replacement', route: 'module-4', tab: 'replacement', difficulty: 'Core' },
      { id: 'm4-optimal', title: 'Optimal Page Replacement', route: 'module-4', tab: 'replacement', difficulty: 'Intermediate' },
      { id: 'm4-lru', title: 'LRU Page Replacement', route: 'module-4', tab: 'replacement', difficulty: 'Intermediate' },
      { id: 'm4-second-chance', title: 'Second Chance (Clock)', route: 'module-4', tab: 'replacement', difficulty: 'Intermediate' },
      { id: 'm4-lfu', title: 'LFU Page Replacement', route: 'module-4', tab: 'replacement', difficulty: 'Advanced' },
      { id: 'm4-mfu', title: 'MFU Page Replacement', route: 'module-4', tab: 'replacement', difficulty: 'Advanced' },
      { id: 'm4-frame-alloc', title: 'Frame Allocation', route: 'module-4', tab: 'frame-alloc', difficulty: 'Intermediate' }
    ]
  },
  {
    id: 'module-5',
    number: '05',
    title: 'File Systems & Disk Scheduling',
    shortTitle: 'Files & Disk I/O',
    description: 'File operations, directory hierarchies, file allocation methods, and disk arm seek scheduling algorithms.',
    practicals: [
      { id: 'm5-file-ops', title: 'File Operations & Open File Table', route: 'module-5', tab: 'file-ops', difficulty: 'Core' },
      { id: 'm5-dir-struct', title: 'Directory Structures', route: 'module-5', tab: 'dir-struct', difficulty: 'Core' },
      { id: 'm5-contiguous-alloc', title: 'Contiguous File Allocation', route: 'module-5', tab: 'file-alloc', difficulty: 'Core' },
      { id: 'm5-linked-alloc', title: 'Linked File Allocation', route: 'module-5', tab: 'file-alloc', difficulty: 'Core' },
      { id: 'm5-indexed-alloc', title: 'Indexed File Allocation', route: 'module-5', tab: 'file-alloc', difficulty: 'Intermediate' },
      { id: 'm5-disk-fcfs', title: 'FCFS Disk Scheduling', route: 'module-5', tab: 'disk-sched', difficulty: 'Core' },
      { id: 'm5-disk-sstf', title: 'SSTF Disk Scheduling', route: 'module-5', tab: 'disk-sched', difficulty: 'Core' },
      { id: 'm5-disk-scan', title: 'SCAN Disk Scheduling', route: 'module-5', tab: 'disk-sched', difficulty: 'Intermediate' },
      { id: 'm5-disk-cscan', title: 'C-SCAN Disk Scheduling', route: 'module-5', tab: 'disk-sched', difficulty: 'Intermediate' },
      { id: 'm5-disk-look', title: 'LOOK Disk Scheduling', route: 'module-5', tab: 'disk-sched', difficulty: 'Intermediate' },
      { id: 'm5-disk-clook', title: 'C-LOOK Disk Scheduling', route: 'module-5', tab: 'disk-sched', difficulty: 'Intermediate' }
    ]
  }
];

export function getAllPracticals() {
  return MODULES_CATALOG.flatMap(m =>
    m.practicals.map(p => ({ ...p, moduleId: m.id, moduleTitle: m.title, moduleNumber: m.number }))
  );
}

export function findPractical(practicalId) {
  return getAllPracticals().find(p => p.id === practicalId) || null;
}

function recordActivity(state, practicalId, action) {
  const p = findPractical(practicalId);
  const entry = {
    id: practicalId,
    label: p ? p.title : practicalId,
    moduleId: p ? p.moduleId : 'general',
    action,
    timestamp: new Date().toISOString()
  };
  state.activities = [entry, ...state.activities].slice(0, 40);
}

export function markAttempted(practicalId) {
  const state = loadState();
  if (!state.attempted.includes(practicalId)) {
    state.attempted.push(practicalId);
  }
  recordActivity(state, practicalId, 'attempted');
  saveState(state);
  window.dispatchEvent(new CustomEvent('nexus:progress-updated'));
}

export function markCompleted(practicalId) {
  const state = loadState();
  if (!state.attempted.includes(practicalId)) {
    state.attempted.push(practicalId);
  }
  if (!state.completed.includes(practicalId)) {
    state.completed.push(practicalId);
    recordActivity(state, practicalId, 'completed');
  }
  saveState(state);
  window.dispatchEvent(new CustomEvent('nexus:progress-updated'));
}

export function getPracticalStatus(practicalId) {
  const state = loadState();
  if (state.completed.includes(practicalId)) return 'completed';
  if (state.attempted.includes(practicalId)) return 'attempted';
  return 'pending';
}

export function getModuleProgress(moduleId) {
  const mod = MODULES_CATALOG.find(m => m.id === moduleId);
  if (!mod) return { total: 0, completed: 0, attempted: 0, percent: 0 };
  const state = loadState();
  const total = mod.practicals.length;
  const completed = mod.practicals.filter(p => state.completed.includes(p.id)).length;
  const attempted = mod.practicals.filter(p => state.attempted.includes(p.id)).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, attempted, percent };
}

export function getOverallProgress() {
  const all = getAllPracticals();
  const state = loadState();
  const total = all.length;
  const completed = all.filter(p => state.completed.includes(p.id)).length;
  const attempted = all.filter(p => state.attempted.includes(p.id)).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, attempted, percent };
}
