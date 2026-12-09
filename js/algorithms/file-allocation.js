/**
 * NEXUS OS — File Allocation & File System Operations
 * Contiguous, Linked, Indexed Allocation + Directory Tree & Open File Table.
 */

export function simulateContiguous(totalBlocks, files) {
  const blocks = Array(totalBlocks).fill(null);
  const directory = [];
  const errors = [];

  for (const file of files) {
    const start = Number(file.start);
    const length = Number(file.length);
    if (!Number.isInteger(start) || start < 0 || !Number.isInteger(length) || length <= 0) {
      errors.push(`Invalid start/length for ${file.name}.`);
      continue;
    }
    if (start + length > totalBlocks) {
      errors.push(`${file.name}: exceeds disk bounds (${start + length} > ${totalBlocks}).`);
      continue;
    }
    let free = true;
    for (let i = start; i < start + length; i++) {
      if (blocks[i] !== null) {
        free = false;
        break;
      }
    }
    if (!free) {
      errors.push(`${file.name}: contiguous range [${start}..${start + length - 1}] has occupied blocks.`);
      continue;
    }
    for (let i = start; i < start + length; i++) {
      blocks[i] = { file: file.name, type: 'data' };
    }
    directory.push({ name: file.name, start, length, blocks: Array.from({ length }, (_, k) => start + k) });
  }

  return { method: 'contiguous', totalBlocks, blocks, directory, errors };
}

export function simulateLinked(totalBlocks, files) {
  const blocks = Array(totalBlocks).fill(null);
  const directory = [];
  const errors = [];

  for (const file of files) {
    const length = Number(file.length);
    if (!Number.isInteger(length) || length <= 0) {
      errors.push(`Invalid block count for ${file.name}.`);
      continue;
    }
    const freeIndices = [];
    for (let i = 0; i < totalBlocks; i++) {
      if (blocks[i] === null) freeIndices.push(i);
    }
    if (freeIndices.length < length) {
      errors.push(`${file.name}: insufficient free blocks (need ${length}, have ${freeIndices.length}).`);
      continue;
    }

    // Deterministic spread or requested blocks if provided
    const chosen = Array.isArray(file.blocks) && file.blocks.length === length
      ? file.blocks
      : freeIndices.slice(0, length);

    if (chosen.some(idx => idx < 0 || idx >= totalBlocks || blocks[idx] !== null)) {
      errors.push(`${file.name}: one or more requested blocks are invalid or occupied.`);
      continue;
    }

    chosen.forEach((blk, idx) => {
      const next = idx < chosen.length - 1 ? chosen[idx + 1] : -1;
      blocks[blk] = { file: file.name, type: 'data', next };
    });

    directory.push({
      name: file.name,
      start: chosen[0],
      end: chosen[chosen.length - 1],
      length,
      chain: chosen
    });
  }

  return { method: 'linked', totalBlocks, blocks, directory, errors };
}

export function simulateIndexed(totalBlocks, files) {
  const blocks = Array(totalBlocks).fill(null);
  const directory = [];
  const errors = [];

  for (const file of files) {
    const length = Number(file.length);
    if (!Number.isInteger(length) || length <= 0) {
      errors.push(`Invalid block count for ${file.name}.`);
      continue;
    }
    const freeIndices = [];
    for (let i = 0; i < totalBlocks; i++) {
      if (blocks[i] === null) freeIndices.push(i);
    }
    // Need 1 index block + length data blocks
    if (freeIndices.length < length + 1) {
      errors.push(`${file.name}: need ${length + 1} free blocks (1 index + ${length} data).`);
      continue;
    }

    const indexBlock = freeIndices[0];
    const dataBlocks = freeIndices.slice(1, 1 + length);

    blocks[indexBlock] = { file: file.name, type: 'index', pointers: dataBlocks };
    dataBlocks.forEach(blk => {
      blocks[blk] = { file: file.name, type: 'data', indexBlock };
    });

    directory.push({
      name: file.name,
      indexBlock,
      dataBlocks,
      length
    });
  }

  return { method: 'indexed', totalBlocks, blocks, directory, errors };
}
