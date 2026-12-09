/**
 * NEXUS OS — Page Replacement Algorithms
 * FIFO, Optimal, LRU, Second Chance (Clock), LFU, MFU
 */

export function parseReferenceString(input) {
  if (Array.isArray(input)) {
    return input.map(Number).filter(n => Number.isFinite(n) && n >= 0);
  }
  const tokens = String(input)
    .trim()
    .split(/[\s,;]+/)
    .filter(Boolean);
  if (tokens.length === 0) throw new Error('Reference string cannot be empty.');
  const nums = tokens.map(t => {
    const n = Number(t);
    if (!Number.isInteger(n) || n < 0) {
      throw new Error(`Invalid page number "${t}": must be a non-negative integer.`);
    }
    return n;
  });
  return nums;
}

export function runPageReplacement(refInput, frameCountInput, algorithm = 'fifo') {
  const refs = parseReferenceString(refInput);
  const frameCount = Number(frameCountInput);
  if (!Number.isInteger(frameCount) || frameCount < 1 || frameCount > 12) {
    throw new Error('Frame count must be an integer between 1 and 12.');
  }

  const frames = [];
  const refBits = []; // for second-chance
  let clockHand = 0;
  const loadTime = new Map();
  const lastUsed = new Map();
  const freq = new Map();
  const steps = [];
  let faults = 0;
  let hits = 0;

  for (let i = 0; i < refs.length; i++) {
    const page = refs[i];
    const existingIdx = frames.indexOf(page);
    let hit = false;
    let victim = null;

    if (existingIdx !== -1) {
      hit = true;
      hits++;
      lastUsed.set(page, i);
      freq.set(page, (freq.get(page) || 0) + 1);
      if (algorithm === 'second-chance') {
        refBits[existingIdx] = 1;
      }
    } else {
      faults++;
      if (frames.length < frameCount) {
        frames.push(page);
        refBits.push(1);
        loadTime.set(page, i);
        lastUsed.set(page, i);
        freq.set(page, (freq.get(page) || 0) + 1);
      } else {
        let replaceIdx = 0;

        if (algorithm === 'fifo') {
          let oldestTime = Infinity;
          frames.forEach((p, idx) => {
            if (loadTime.get(p) < oldestTime) {
              oldestTime = loadTime.get(p);
              replaceIdx = idx;
            }
          });
        } else if (algorithm === 'lru') {
          let lruTime = Infinity;
          frames.forEach((p, idx) => {
            if (lastUsed.get(p) < lruTime) {
              lruTime = lastUsed.get(p);
              replaceIdx = idx;
            }
          });
        } else if (algorithm === 'optimal') {
          let farthest = -1;
          frames.forEach((p, idx) => {
            const nextUse = refs.indexOf(p, i + 1);
            if (nextUse === -1) {
              if (farthest !== Infinity) {
                farthest = Infinity;
                replaceIdx = idx;
              }
            } else if (nextUse > farthest && farthest !== Infinity) {
              farthest = nextUse;
              replaceIdx = idx;
            }
          });
        } else if (algorithm === 'second-chance') {
          while (true) {
            if (refBits[clockHand] === 0) {
              replaceIdx = clockHand;
              clockHand = (clockHand + 1) % frameCount;
              break;
            }
            refBits[clockHand] = 0;
            clockHand = (clockHand + 1) % frameCount;
          }
        } else if (algorithm === 'lfu') {
          let minFreq = Infinity;
          let oldestLoad = Infinity;
          frames.forEach((p, idx) => {
            const f = freq.get(p) || 0;
            const lt = loadTime.get(p);
            if (f < minFreq || (f === minFreq && lt < oldestLoad)) {
              minFreq = f;
              oldestLoad = lt;
              replaceIdx = idx;
            }
          });
        } else if (algorithm === 'mfu') {
          let maxFreq = -1;
          let oldestLoad = Infinity;
          frames.forEach((p, idx) => {
            const f = freq.get(p) || 0;
            const lt = loadTime.get(p);
            if (f > maxFreq || (f === maxFreq && lt < oldestLoad)) {
              maxFreq = f;
              oldestLoad = lt;
              replaceIdx = idx;
            }
          });
        } else {
          throw new Error(`Unknown page replacement algorithm: ${algorithm}`);
        }

        victim = frames[replaceIdx];
        frames[replaceIdx] = page;
        refBits[replaceIdx] = 1;
        loadTime.set(page, i);
        lastUsed.set(page, i);
        freq.set(page, (freq.get(page) || 0) + 1);
      }
    }

    const paddedFrames = Array.from({ length: frameCount }, (_, idx) =>
      idx < frames.length ? frames[idx] : null
    );

    steps.push({
      stepIndex: i,
      page,
      frames: paddedFrames,
      refBits: algorithm === 'second-chance' ? [...refBits] : null,
      clockHand: algorithm === 'second-chance' ? clockHand : null,
      hit,
      victim
    });
  }

  const total = refs.length;
  return {
    algorithm,
    frameCount,
    refs,
    steps,
    faults,
    hits,
    faultRate: +((faults / total) * 100).toFixed(2),
    hitRate: +((hits / total) * 100).toFixed(2)
  };
}
