/**
 * NEXUS OS — Memory Management & Virtual Memory Algorithms
 * First Fit, Best Fit, Worst Fit, Paging, Segmentation, Frame Allocation.
 */

export function allocateMemory(rawBlocks, rawProcesses, strategy = 'first-fit') {
  const blocks = rawBlocks.map((size, idx) => {
    const s = Number(size);
    if (!Number.isFinite(s) || s <= 0) throw new Error(`Block ${idx} size must be > 0.`);
    return { id: `B${idx + 1}`, originalSize: s, remaining: s, allocatedTo: [] };
  });

  const processes = rawProcesses.map((p, idx) => {
    const size = Number(p.size);
    if (!Number.isFinite(size) || size <= 0) throw new Error(`Process P${idx + 1} size must be > 0.`);
    return { pid: String(p.pid || `P${idx + 1}`), size };
  });

  const allocations = [];
  const unallocated = [];
  const steps = [];

  for (const proc of processes) {
    let chosenIdx = -1;

    if (strategy === 'first-fit') {
      chosenIdx = blocks.findIndex(b => b.allocatedTo.length === 0 && b.originalSize >= proc.size);
    } else if (strategy === 'best-fit') {
      let bestWaste = Infinity;
      blocks.forEach((b, i) => {
        if (b.allocatedTo.length === 0 && b.originalSize >= proc.size) {
          const waste = b.originalSize - proc.size;
          if (waste < bestWaste) {
            bestWaste = waste;
            chosenIdx = i;
          }
        }
      });
    } else if (strategy === 'worst-fit') {
      let worstWaste = -1;
      blocks.forEach((b, i) => {
        if (b.allocatedTo.length === 0 && b.originalSize >= proc.size) {
          const waste = b.originalSize - proc.size;
          if (waste > worstWaste) {
            worstWaste = waste;
            chosenIdx = i;
          }
        }
      });
    } else {
      throw new Error(`Unknown allocation strategy: ${strategy}`);
    }

    if (chosenIdx !== -1) {
      const b = blocks[chosenIdx];
      b.allocatedTo.push({ pid: proc.pid, size: proc.size });
      const internalFrag = b.originalSize - proc.size;
      b.remaining = internalFrag;
      allocations.push({
        pid: proc.pid,
        size: proc.size,
        blockId: b.id,
        blockSize: b.originalSize,
        internalFrag
      });
      steps.push({
        pid: proc.pid,
        size: proc.size,
        allocated: true,
        blockId: b.id,
        internalFrag,
        note: `${proc.pid} (${proc.size} KB) allocated to ${b.id} (${b.originalSize} KB). Internal frag: ${internalFrag} KB.`
      });
    } else {
      unallocated.push(proc);
      steps.push({
        pid: proc.pid,
        size: proc.size,
        allocated: false,
        blockId: null,
        internalFrag: 0,
        note: `${proc.pid} (${proc.size} KB) could not be allocated (no suitable free partition).`
      });
    }
  }

  const totalInternalFrag = allocations.reduce((s, a) => s + a.internalFrag, 0);
  const totalFreeBlocks = blocks.filter(b => b.allocatedTo.length === 0).reduce((s, b) => s + b.originalSize, 0);
  const totalUnallocatedReq = unallocated.reduce((s, p) => s + p.size, 0);
  const externalFrag = unallocated.length > 0 ? totalFreeBlocks : 0;

  return {
    strategy,
    blocksState: blocks,
    allocations,
    unallocated,
    totalInternalFrag,
    totalFreeBlocks,
    externalFrag,
    totalUnallocatedReq,
    steps
  };
}

export function translatePaging(logicalAddress, pageSize, pageTable, tlb = []) {
  const la = Number(logicalAddress);
  const ps = Number(pageSize);
  if (!Number.isFinite(la) || la < 0) throw new Error('Logical address must be >= 0.');
  if (!Number.isFinite(ps) || ps <= 0) throw new Error('Page size must be > 0.');

  const pageNumber = Math.floor(la / ps);
  const offset = la % ps;

  const tlbEntry = tlb.find(e => Number(e.page) === pageNumber);
  if (tlbEntry) {
    const frameNumber = Number(tlbEntry.frame);
    return {
      logicalAddress: la,
      pageSize: ps,
      pageNumber,
      offset,
      frameNumber,
      physicalAddress: frameNumber * ps + offset,
      tlbHit: true,
      pageFault: false
    };
  }

  const entry = pageTable.find(e => Number(e.page) === pageNumber);
  if (!entry || entry.valid === false || entry.frame === null || entry.frame === undefined) {
    return {
      logicalAddress: la,
      pageSize: ps,
      pageNumber,
      offset,
      frameNumber: null,
      physicalAddress: null,
      tlbHit: false,
      pageFault: true,
      error: `Page Fault: Page ${pageNumber} is not present in physical memory.`
    };
  }

  const frameNumber = Number(entry.frame);
  return {
    logicalAddress: la,
    pageSize: ps,
    pageNumber,
    offset,
    frameNumber,
    physicalAddress: frameNumber * ps + offset,
    tlbHit: false,
    pageFault: false
  };
}

export function translateSegmentation(segmentId, offset, segmentTable) {
  const seg = Number(segmentId);
  const off = Number(offset);
  if (!Number.isFinite(seg) || seg < 0) throw new Error('Segment number must be >= 0.');
  if (!Number.isFinite(off) || off < 0) throw new Error('Offset must be >= 0.');

  const entry = segmentTable.find(s => Number(s.segment) === seg);
  if (!entry) {
    return { valid: false, error: `Invalid segment number ${seg}.` };
  }
  const base = Number(entry.base);
  const limit = Number(entry.limit);

  if (off >= limit) {
    return {
      valid: false,
      segment: seg,
      offset: off,
      base,
      limit,
      error: `Segmentation Fault (Trap): Offset ${off} >= Limit ${limit} for Segment ${seg}.`
    };
  }

  return {
    valid: true,
    segment: seg,
    offset: off,
    base,
    limit,
    physicalAddress: base + off
  };
}

export function allocateFrames(totalFrames, processes, strategy = 'proportional') {
  const m = Number(totalFrames);
  if (!Number.isFinite(m) || m <= 0) throw new Error('Total frames must be > 0.');
  if (!Array.isArray(processes) || processes.length === 0) throw new Error('At least one process is required.');

  const n = processes.length;
  if (strategy === 'equal') {
    const base = Math.floor(m / n);
    let rem = m % n;
    return processes.map(p => {
      const extra = rem > 0 ? 1 : 0;
      if (rem > 0) rem--;
      return {
        pid: p.pid,
        size: Number(p.size),
        frames: base + extra,
        formula: `floor(${m} / ${n})${extra ? ' + 1 remainder' : ''}`
      };
    });
  }

  // Proportional allocation: a_i = floor((s_i / S) * m)
  const totalSize = processes.reduce((s, p) => s + Math.max(1, Number(p.size)), 0);
  const allocs = processes.map(p => {
    const sz = Math.max(1, Number(p.size));
    const exact = (sz / totalSize) * m;
    return {
      pid: p.pid,
      size: sz,
      frames: Math.floor(exact),
      fraction: exact - Math.floor(exact),
      formula: `(${sz} / ${totalSize}) * ${m} = ${exact.toFixed(2)}`
    };
  });

  let assigned = allocs.reduce((s, a) => s + a.frames, 0);
  const byRemainder = [...allocs].sort((a, b) => b.fraction - a.fraction);
  let idx = 0;
  while (assigned < m && idx < byRemainder.length) {
    byRemainder[idx].frames += 1;
    assigned++;
    idx++;
  }

  return allocs;
}
