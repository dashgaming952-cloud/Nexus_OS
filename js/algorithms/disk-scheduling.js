/**
 * NEXUS OS — Disk Scheduling Algorithms
 * FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK
 */

export function parseDiskRequests(input, diskSize = 200) {
  const maxCyl = Number(diskSize) - 1;
  const tokens = Array.isArray(input)
    ? input
    : String(input).trim().split(/[\s,;]+/).filter(Boolean);

  if (tokens.length === 0) throw new Error('Disk request queue cannot be empty.');
  return tokens.map(t => {
    const n = Number(t);
    if (!Number.isInteger(n) || n < 0 || n > maxCyl) {
      throw new Error(`Invalid cylinder "${t}": must be an integer between 0 and ${maxCyl}.`);
    }
    return n;
  });
}

export function runDiskScheduling(reqInput, headInput, diskSizeInput = 200, algorithm = 'fcfs', direction = 'up') {
  const diskSize = Number(diskSizeInput);
  if (!Number.isInteger(diskSize) || diskSize < 10 || diskSize > 10000) {
    throw new Error('Disk size must be between 10 and 10000 cylinders.');
  }
  const maxCyl = diskSize - 1;
  const head = Number(headInput);
  if (!Number.isInteger(head) || head < 0 || head > maxCyl) {
    throw new Error(`Initial head position must be between 0 and ${maxCyl}.`);
  }

  const requests = parseDiskRequests(reqInput, diskSize);
  let order = [];

  if (algorithm === 'fcfs') {
    order = [...requests];
  } else if (algorithm === 'sstf') {
    const remaining = [...requests];
    let curr = head;
    while (remaining.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      remaining.forEach((r, idx) => {
        const d = Math.abs(r - curr);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      curr = remaining.splice(bestIdx, 1)[0];
      order.push(curr);
    }
  } else if (algorithm === 'scan' || algorithm === 'cscan' || algorithm === 'look' || algorithm === 'clook') {
    const left = requests.filter(r => r < head).sort((a, b) => a - b);
    const right = requests.filter(r => r >= head).sort((a, b) => a - b);

    if (algorithm === 'scan') {
      if (direction === 'up') {
        order = [...right];
        if (left.length > 0) {
          if (order[order.length - 1] !== maxCyl) order.push(maxCyl);
          order.push(...left.reverse());
        }
      } else {
        order = [...left.reverse()];
        if (right.length > 0) {
          if (order[order.length - 1] !== 0) order.push(0);
          order.push(...right);
        }
      }
    } else if (algorithm === 'cscan') {
      if (direction === 'up') {
        order = [...right];
        if (left.length > 0) {
          if (order[order.length - 1] !== maxCyl) order.push(maxCyl);
          order.push(0);
          order.push(...left);
        }
      } else {
        order = [...left.reverse()];
        if (right.length > 0) {
          if (order[order.length - 1] !== 0) order.push(0);
          order.push(maxCyl);
          order.push(...right.reverse());
        }
      }
    } else if (algorithm === 'look') {
      if (direction === 'up') {
        order = [...right, ...left.reverse()];
      } else {
        order = [...left.reverse(), ...right];
      }
    } else if (algorithm === 'clook') {
      if (direction === 'up') {
        order = [...right, ...left];
      } else {
        order = [...left.reverse(), ...right.reverse()];
      }
    }
  } else {
    throw new Error(`Unknown disk scheduling algorithm: ${algorithm}`);
  }

  const sequence = [head, ...order];
  const movements = [];
  let totalSeek = 0;

  for (let i = 1; i < sequence.length; i++) {
    const from = sequence[i - 1];
    const to = sequence[i];
    const distance = Math.abs(to - from);
    totalSeek += distance;
    movements.push({ step: i, from, to, distance });
  }

  return {
    algorithm,
    direction,
    diskSize,
    head,
    requests,
    sequence,
    movements,
    totalSeek,
    avgSeek: +(totalSeek / requests.length).toFixed(2)
  };
}
