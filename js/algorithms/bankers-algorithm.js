/**
 * NEXUS OS — Banker's Algorithm, Deadlock Detection & Resource Allocation Graph
 */

export function computeNeed(allocation, max) {
  return allocation.map((row, i) =>
    row.map((val, j) => {
      const needVal = max[i][j] - val;
      if (needVal < 0) {
        throw new Error(`Allocation exceeds Max at P${i}, R${j}.`);
      }
      return needVal;
    })
  );
}

export function runBankersSafety(allocation, max, available) {
  const n = allocation.length;
  const m = available.length;
  if (n === 0 || m === 0) throw new Error('Matrices cannot be empty.');
  const need = computeNeed(allocation, max);
  const work = [...available];
  const finish = Array(n).fill(false);
  const sequence = [];
  const steps = [];

  let progress = true;
  while (sequence.length < n && progress) {
    progress = false;
    for (let i = 0; i < n; i++) {
      if (finish[i]) continue;
      const canRun = need[i].every((req, j) => req <= work[j]);
      if (canRun) {
        const workBefore = [...work];
        for (let j = 0; j < m; j++) {
          work[j] += allocation[i][j];
        }
        finish[i] = true;
        sequence.push(`P${i}`);
        progress = true;
        steps.push({
          process: `P${i}`,
          workBefore,
          needRow: [...need[i]],
          allocRow: [...allocation[i]],
          workAfter: [...work],
          finishSnapshot: [...finish],
          note: `P${i} Need [${need[i].join(', ')}] <= Work [${workBefore.join(', ')}]. Granted; Work becomes [${work.join(', ')}].`
        });
      }
    }
  }

  return {
    safe: sequence.length === n,
    sequence,
    need,
    steps
  };
}

export function requestResources(allocation, max, available, processIdx, request) {
  const n = allocation.length;
  const m = available.length;
  if (processIdx < 0 || processIdx >= n) {
    throw new Error('Invalid process index.');
  }
  const need = computeNeed(allocation, max);
  for (let j = 0; j < m; j++) {
    if (request[j] < 0) throw new Error('Request values must be >= 0.');
    if (request[j] > need[processIdx][j]) {
      return {
        granted: false,
        reason: `Request exceeds P${processIdx}'s declared Need at R${j} (${request[j]} > ${need[processIdx][j]}).`
      };
    }
    if (request[j] > available[j]) {
      return {
        granted: false,
        reason: `P${processIdx} must wait: Request exceeds Available at R${j} (${request[j]} > ${available[j]}).`
      };
    }
  }

  const newAvail = available.map((v, j) => v - request[j]);
  const newAlloc = allocation.map((row, i) =>
    i === processIdx ? row.map((v, j) => v + request[j]) : [...row]
  );

  const safety = runBankersSafety(newAlloc, max, newAvail);
  if (!safety.safe) {
    return {
      granted: false,
      reason: 'Request denied: granting it would lead to an UNSAFE state.',
      safetyResult: safety
    };
  }

  return {
    granted: true,
    reason: `Request granted! System remains SAFE with sequence <${safety.sequence.join(' -> ')}>.`,
    safetyResult: safety,
    newAllocation: newAlloc,
    newAvailable: newAvail,
    newNeed: safety.need
  };
}

export function detectDeadlock(allocation, request, available) {
  const n = allocation.length;
  const m = available.length;
  const work = [...available];
  const finish = allocation.map(row => row.every(v => v === 0));
  const sequence = [];
  const steps = [];

  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n; i++) {
      if (finish[i]) continue;
      const canSatisfy = request[i].every((req, j) => req <= work[j]);
      if (canSatisfy) {
        const workBefore = [...work];
        for (let j = 0; j < m; j++) {
          work[j] += allocation[i][j];
        }
        finish[i] = true;
        sequence.push(`P${i}`);
        changed = true;
        steps.push({
          process: `P${i}`,
          workBefore,
          workAfter: [...work],
          note: `P${i} Request [${request[i].join(', ')}] <= Work [${workBefore.join(', ')}]. P${i} completes and releases [${allocation[i].join(', ')}].`
        });
      }
    }
  }

  const deadlockedProcesses = [];
  for (let i = 0; i < n; i++) {
    if (!finish[i]) deadlockedProcesses.push(`P${i}`);
  }

  return {
    deadlocked: deadlockedProcesses.length > 0,
    deadlockedProcesses,
    safeSequence: sequence,
    steps
  };
}

/**
 * Resource Allocation Graph (RAG) cycle detection
 * edges: [{ from: 'P0'|'R0', to: 'R0'|'P0' }]
 */
export function analyzeRAG(processes, resources, edges) {
  const adj = new Map();
  processes.forEach(p => adj.set(p, []));
  resources.forEach(r => adj.set(r.id, []));

  for (const e of edges) {
    if (adj.has(e.from)) adj.get(e.from).push(e.to);
  }

  const visited = new Set();
  const stack = new Set();
  const path = [];
  let cycleFound = null;

  function dfs(node) {
    visited.add(node);
    stack.add(node);
    path.push(node);

    for (const next of adj.get(node) || []) {
      if (!visited.has(next)) {
        if (dfs(next)) return true;
      } else if (stack.has(next)) {
        const idx = path.indexOf(next);
        cycleFound = [...path.slice(idx), next];
        return true;
      }
    }

    stack.delete(node);
    path.pop();
    return false;
  }

  for (const node of adj.keys()) {
    if (!visited.has(node)) {
      if (dfs(node)) break;
    }
  }

  const allSingleInstance = resources.every(r => r.instances === 1);
  let status = 'NO_DEADLOCK';
  let explanation = 'No cycle detected in the Resource Allocation Graph. The system is deadlock-free.';

  if (cycleFound) {
    if (allSingleInstance) {
      status = 'DEADLOCK';
      explanation = `Cycle detected (${cycleFound.join(' -> ')}) with single-instance resources: DEADLOCK is guaranteed.`;
    } else {
      status = 'POTENTIAL_DEADLOCK';
      explanation = `Cycle detected (${cycleFound.join(' -> ')}) with multi-instance resources: Deadlock is POSSIBLE (requires Banker's/Detection matrix check).`;
    }
  }

  return { hasCycle: Boolean(cycleFound), cycle: cycleFound, status, explanation };
}
