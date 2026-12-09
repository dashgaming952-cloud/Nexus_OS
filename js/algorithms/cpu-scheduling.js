/**
 * NEXUS OS — CPU Scheduling Algorithms
 * Pure ES6+ calculations separated from UI.
 * Supports: FCFS, SJF, SRTF, Priority (NP & P), Round Robin, MLQ, MLFQ.
 */

function validateProcesses(processes) {
  if (!Array.isArray(processes) || processes.length === 0) {
    throw new Error('At least one process is required.');
  }
  return processes.map((p, idx) => {
    const pid = String(p.pid || `P${idx + 1}`).trim();
    const at = Number(p.at);
    const bt = Number(p.bt);
    const priority = p.priority !== undefined ? Number(p.priority) : 1;
    const queue = p.queue !== undefined ? Number(p.queue) : 0;

    if (!Number.isFinite(at) || at < 0) {
      throw new Error(`Invalid arrival time for ${pid}: must be >= 0.`);
    }
    if (!Number.isFinite(bt) || bt <= 0) {
      throw new Error(`Invalid burst time for ${pid}: must be > 0.`);
    }
    if (!Number.isFinite(priority) || priority < 0) {
      throw new Error(`Invalid priority for ${pid}: must be >= 0.`);
    }
    return { pid, at, bt, priority, queue, originalIndex: idx };
  });
}

function mergeGanttSegments(segments) {
  if (segments.length === 0) return [];
  const merged = [{ ...segments[0] }];
  for (let i = 1; i < segments.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = segments[i];
    if (prev.pid === curr.pid && prev.end === curr.start && prev.queue === curr.queue) {
      prev.end = curr.end;
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

function finalizeMetrics(procs, ganttRaw, completionMap, firstStartMap) {
  const gantt = mergeGanttSegments(ganttRaw);
  const totalTime = gantt.length > 0 ? gantt[gantt.length - 1].end : 0;
  const idleTime = gantt.filter(g => g.pid === 'IDLE').reduce((acc, g) => acc + (g.end - g.start), 0);
  const busyTime = totalTime - idleTime;

  const results = procs.map(p => {
    const ct = completionMap.get(p.pid);
    const tat = ct - p.at;
    const wt = tat - p.bt;
    const rt = firstStartMap.get(p.pid) - p.at;
    return {
      pid: p.pid,
      at: p.at,
      bt: p.bt,
      priority: p.priority,
      queue: p.queue,
      ct,
      tat,
      wt,
      rt
    };
  });

  const n = results.length;
  const sumTat = results.reduce((s, r) => s + r.tat, 0);
  const sumWt = results.reduce((s, r) => s + r.wt, 0);
  const sumRt = results.reduce((s, r) => s + r.rt, 0);

  return {
    gantt,
    results,
    averages: {
      avgTat: +(sumTat / n).toFixed(2),
      avgWt: +(sumWt / n).toFixed(2),
      avgRt: +(sumRt / n).toFixed(2),
      cpuUtil: totalTime > 0 ? +((busyTime / totalTime) * 100).toFixed(2) : 0,
      throughput: totalTime > 0 ? +(n / totalTime).toFixed(3) : 0,
      totalTime
    }
  };
}

export function fcfs(rawProcesses) {
  const procs = validateProcesses(rawProcesses);
  const sorted = [...procs].sort((a, b) => a.at - b.at || a.originalIndex - b.originalIndex);
  const gantt = [];
  const ctMap = new Map();
  const rtMap = new Map();
  let time = 0;

  for (const p of sorted) {
    if (time < p.at) {
      gantt.push({ pid: 'IDLE', start: time, end: p.at });
      time = p.at;
    }
    rtMap.set(p.pid, time);
    gantt.push({ pid: p.pid, start: time, end: time + p.bt });
    time += p.bt;
    ctMap.set(p.pid, time);
  }

  return finalizeMetrics(procs, gantt, ctMap, rtMap);
}

export function sjf(rawProcesses) {
  const procs = validateProcesses(rawProcesses);
  const n = procs.length;
  const done = new Set();
  const gantt = [];
  const ctMap = new Map();
  const rtMap = new Map();
  let time = 0;

  while (done.size < n) {
    const ready = procs.filter(p => !done.has(p.pid) && p.at <= time);
    if (ready.length === 0) {
      const nextAt = Math.min(...procs.filter(p => !done.has(p.pid)).map(p => p.at));
      gantt.push({ pid: 'IDLE', start: time, end: nextAt });
      time = nextAt;
      continue;
    }
    ready.sort((a, b) => a.bt - b.bt || a.at - b.at || a.originalIndex - b.originalIndex);
    const p = ready[0];
    rtMap.set(p.pid, time);
    gantt.push({ pid: p.pid, start: time, end: time + p.bt });
    time += p.bt;
    ctMap.set(p.pid, time);
    done.add(p.pid);
  }

  return finalizeMetrics(procs, gantt, ctMap, rtMap);
}

export function srtf(rawProcesses) {
  const procs = validateProcesses(rawProcesses);
  const remaining = new Map(procs.map(p => [p.pid, p.bt]));
  const ctMap = new Map();
  const rtMap = new Map();
  const gantt = [];
  let time = 0;
  let completed = 0;

  while (completed < procs.length) {
    const ready = procs.filter(p => p.at <= time && remaining.get(p.pid) > 0);
    if (ready.length === 0) {
      const nextAt = Math.min(...procs.filter(p => remaining.get(p.pid) > 0).map(p => p.at));
      gantt.push({ pid: 'IDLE', start: time, end: nextAt });
      time = nextAt;
      continue;
    }
    ready.sort((a, b) => remaining.get(a.pid) - remaining.get(b.pid) || a.at - b.at || a.originalIndex - b.originalIndex);
    const p = ready[0];
    if (!rtMap.has(p.pid)) rtMap.set(p.pid, time);

    gantt.push({ pid: p.pid, start: time, end: time + 1 });
    time += 1;
    const rem = remaining.get(p.pid) - 1;
    remaining.set(p.pid, rem);
    if (rem === 0) {
      ctMap.set(p.pid, time);
      completed++;
    }
  }

  return finalizeMetrics(procs, gantt, ctMap, rtMap);
}

export function priorityNonPreemptive(rawProcesses, lowerIsHigher = true) {
  const procs = validateProcesses(rawProcesses);
  const done = new Set();
  const gantt = [];
  const ctMap = new Map();
  const rtMap = new Map();
  let time = 0;

  while (done.size < procs.length) {
    const ready = procs.filter(p => !done.has(p.pid) && p.at <= time);
    if (ready.length === 0) {
      const nextAt = Math.min(...procs.filter(p => !done.has(p.pid)).map(p => p.at));
      gantt.push({ pid: 'IDLE', start: time, end: nextAt });
      time = nextAt;
      continue;
    }
    ready.sort((a, b) => {
      const diff = lowerIsHigher ? a.priority - b.priority : b.priority - a.priority;
      return diff || a.at - b.at || a.originalIndex - b.originalIndex;
    });
    const p = ready[0];
    rtMap.set(p.pid, time);
    gantt.push({ pid: p.pid, start: time, end: time + p.bt });
    time += p.bt;
    ctMap.set(p.pid, time);
    done.add(p.pid);
  }

  return finalizeMetrics(procs, gantt, ctMap, rtMap);
}

export function priorityPreemptive(rawProcesses, lowerIsHigher = true) {
  const procs = validateProcesses(rawProcesses);
  const remaining = new Map(procs.map(p => [p.pid, p.bt]));
  const ctMap = new Map();
  const rtMap = new Map();
  const gantt = [];
  let time = 0;
  let completed = 0;

  while (completed < procs.length) {
    const ready = procs.filter(p => p.at <= time && remaining.get(p.pid) > 0);
    if (ready.length === 0) {
      const nextAt = Math.min(...procs.filter(p => remaining.get(p.pid) > 0).map(p => p.at));
      gantt.push({ pid: 'IDLE', start: time, end: nextAt });
      time = nextAt;
      continue;
    }
    ready.sort((a, b) => {
      const diff = lowerIsHigher ? a.priority - b.priority : b.priority - a.priority;
      return diff || a.at - b.at || a.originalIndex - b.originalIndex;
    });
    const p = ready[0];
    if (!rtMap.has(p.pid)) rtMap.set(p.pid, time);

    gantt.push({ pid: p.pid, start: time, end: time + 1 });
    time += 1;
    const rem = remaining.get(p.pid) - 1;
    remaining.set(p.pid, rem);
    if (rem === 0) {
      ctMap.set(p.pid, time);
      completed++;
    }
  }

  return finalizeMetrics(procs, gantt, ctMap, rtMap);
}

export function roundRobin(rawProcesses, quantum = 2) {
  const q = Number(quantum);
  if (!Number.isFinite(q) || q <= 0) {
    throw new Error('Time quantum must be a positive integer.');
  }
  const procs = validateProcesses(rawProcesses);
  const sorted = [...procs].sort((a, b) => a.at - b.at || a.originalIndex - b.originalIndex);
  const remaining = new Map(procs.map(p => [p.pid, p.bt]));
  const ctMap = new Map();
  const rtMap = new Map();
  const gantt = [];
  const queue = [];
  let idx = 0;
  let time = 0;

  while (queue.length > 0 || idx < sorted.length) {
    if (queue.length === 0) {
      if (time < sorted[idx].at) {
        gantt.push({ pid: 'IDLE', start: time, end: sorted[idx].at });
        time = sorted[idx].at;
      }
      while (idx < sorted.length && sorted[idx].at <= time) {
        queue.push(sorted[idx]);
        idx++;
      }
    }

    const p = queue.shift();
    if (!rtMap.has(p.pid)) rtMap.set(p.pid, time);
    const runFor = Math.min(q, remaining.get(p.pid));
    gantt.push({ pid: p.pid, start: time, end: time + runFor });
    time += runFor;
    remaining.set(p.pid, remaining.get(p.pid) - runFor);

    while (idx < sorted.length && sorted[idx].at <= time) {
      queue.push(sorted[idx]);
      idx++;
    }

    if (remaining.get(p.pid) > 0) {
      queue.push(p);
    } else {
      ctMap.set(p.pid, time);
    }
  }

  return finalizeMetrics(procs, gantt, ctMap, rtMap);
}

/**
 * Multilevel Queue (MLQ):
 * Q0 (System/Interactive): Round Robin (quantum = q0)
 * Q1 (Batch): SJF (preemptive across queues if Q0 arrives)
 * Q2 (Background): FCFS (preemptive across queues if Q0/Q1 arrives)
 */
export function multilevelQueue(rawProcesses, q0 = 3) {
  const quantum = Number(q0);
  if (!Number.isFinite(quantum) || quantum <= 0) {
    throw new Error('Q0 time quantum must be > 0.');
  }
  const procs = validateProcesses(rawProcesses).map(p => ({
    ...p,
    queue: Math.min(2, Math.max(0, Math.round(p.queue)))
  }));
  const remaining = new Map(procs.map(p => [p.pid, p.bt]));
  const ctMap = new Map();
  const rtMap = new Map();
  const gantt = [];

  const q0Ready = [];
  const arrived = new Set();
  let time = 0;
  let completed = 0;
  let q0SliceUsed = 0;
  let currentQ0Pid = null;

  const enqueueArrivals = t => {
    const newly = procs
      .filter(p => !arrived.has(p.pid) && p.at <= t)
      .sort((a, b) => a.at - b.at || a.originalIndex - b.originalIndex);
    for (const p of newly) {
      arrived.add(p.pid);
      if (p.queue === 0) q0Ready.push(p);
    }
  };

  while (completed < procs.length) {
    enqueueArrivals(time);

    if (q0Ready.length === 0 && !procs.some(p => arrived.has(p.pid) && remaining.get(p.pid) > 0)) {
      const nextAt = Math.min(...procs.filter(p => remaining.get(p.pid) > 0).map(p => p.at));
      gantt.push({ pid: 'IDLE', start: time, end: nextAt });
      time = nextAt;
      enqueueArrivals(time);
    }

    let chosen = null;
    if (q0Ready.length > 0) {
      chosen = q0Ready[0];
      if (currentQ0Pid !== chosen.pid) {
        currentQ0Pid = chosen.pid;
        q0SliceUsed = 0;
      }
    } else {
      currentQ0Pid = null;
      q0SliceUsed = 0;
      const q1Ready = procs.filter(p => arrived.has(p.pid) && p.queue === 1 && remaining.get(p.pid) > 0);
      if (q1Ready.length > 0) {
        q1Ready.sort((a, b) => a.bt - b.bt || a.at - b.at || a.originalIndex - b.originalIndex);
        chosen = q1Ready[0];
      } else {
        const q2Ready = procs.filter(p => arrived.has(p.pid) && p.queue === 2 && remaining.get(p.pid) > 0);
        if (q2Ready.length > 0) {
          q2Ready.sort((a, b) => a.at - b.at || a.originalIndex - b.originalIndex);
          chosen = q2Ready[0];
        }
      }
    }

    if (!rtMap.has(chosen.pid)) rtMap.set(chosen.pid, time);
    gantt.push({ pid: chosen.pid, start: time, end: time + 1, queue: chosen.queue });
    time += 1;
    const rem = remaining.get(chosen.pid) - 1;
    remaining.set(chosen.pid, rem);

    enqueueArrivals(time);

    if (rem === 0) {
      ctMap.set(chosen.pid, time);
      completed++;
      if (chosen.queue === 0) {
        q0Ready.shift();
        currentQ0Pid = null;
        q0SliceUsed = 0;
      }
    } else if (chosen.queue === 0) {
      q0SliceUsed++;
      if (q0SliceUsed >= quantum) {
        q0Ready.push(q0Ready.shift());
        currentQ0Pid = null;
        q0SliceUsed = 0;
      }
    }
  }

  return finalizeMetrics(procs, gantt, ctMap, rtMap);
}

/**
 * Multilevel Feedback Queue (MLFQ):
 * 3 Queues: Q0 (RR q0), Q1 (RR q1), Q2 (FCFS).
 * New arrivals enter Q0; if a process uses its full quantum without finishing, it is demoted.
 */
export function multilevelFeedbackQueue(rawProcesses, q0 = 3, q1 = 6) {
  const quant0 = Number(q0);
  const quant1 = Number(q1);
  if (!Number.isFinite(quant0) || quant0 <= 0 || !Number.isFinite(quant1) || quant1 <= 0) {
    throw new Error('MLFQ quantums must be positive integers.');
  }

  const procs = validateProcesses(rawProcesses);
  const remaining = new Map(procs.map(p => [p.pid, p.bt]));
  const ctMap = new Map();
  const rtMap = new Map();
  const gantt = [];

  const queues = [[], [], []];
  const arrived = new Set();
  let time = 0;
  let completed = 0;
  let activePid = null;
  let activeQueue = -1;
  let sliceUsed = 0;

  const enqueueArrivals = t => {
    const newly = procs
      .filter(p => !arrived.has(p.pid) && p.at <= t)
      .sort((a, b) => a.at - b.at || a.originalIndex - b.originalIndex);
    for (const p of newly) {
      arrived.add(p.pid);
      queues[0].push(p);
    }
  };

  while (completed < procs.length) {
    enqueueArrivals(time);
    if (queues[0].length === 0 && queues[1].length === 0 && queues[2].length === 0) {
      const nextAt = Math.min(...procs.filter(p => remaining.get(p.pid) > 0).map(p => p.at));
      gantt.push({ pid: 'IDLE', start: time, end: nextAt });
      time = nextAt;
      enqueueArrivals(time);
    }

    const qIdx = queues[0].length > 0 ? 0 : queues[1].length > 0 ? 1 : 2;
    const chosen = queues[qIdx][0];
    if (activePid !== chosen.pid || activeQueue !== qIdx) {
      activePid = chosen.pid;
      activeQueue = qIdx;
      sliceUsed = 0;
    }

    if (!rtMap.has(chosen.pid)) rtMap.set(chosen.pid, time);
    gantt.push({ pid: chosen.pid, start: time, end: time + 1, queue: qIdx });
    time += 1;
    sliceUsed += 1;
    const rem = remaining.get(chosen.pid) - 1;
    remaining.set(chosen.pid, rem);

    enqueueArrivals(time);

    if (rem === 0) {
      ctMap.set(chosen.pid, time);
      completed++;
      queues[qIdx].shift();
      activePid = null;
      sliceUsed = 0;
    } else if (qIdx === 0 && sliceUsed >= quant0) {
      queues[0].shift();
      queues[1].push(chosen);
      activePid = null;
      sliceUsed = 0;
    } else if (qIdx === 1 && sliceUsed >= quant1) {
      queues[1].shift();
      queues[2].push(chosen);
      activePid = null;
      sliceUsed = 0;
    }
  }

  return finalizeMetrics(procs, gantt, ctMap, rtMap);
}
