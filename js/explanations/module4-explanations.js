/**
 * NEXUS OS — Module 04 Explanations (Memory Management & Virtual Memory)
 * Covers all 12 practicals.
 */

export const MODULE4_EXPLANATIONS = {
  'm4-first-fit': {
    title: 'First Fit Memory Allocation',
    what: '<strong>First Fit</strong> scans memory partitions from the beginning and places an incoming process into the <strong>first</strong> free partition that is large enough (<code>blockSize ≥ processSize</code>).',
    objective: 'Understand fast contiguous allocation and calculate both Internal and External Fragmentation.',
    terminology: [
      '<strong>Internal Fragmentation:</strong> Unused space <em>inside</em> an allocated fixed partition (<code>Block Size − Process Size</code>).',
      '<strong>External Fragmentation:</strong> Total free memory in unallocated partitions that cannot satisfy a waiting process because it is non-contiguous.'
    ],
    workingPrinciple: [
      'For each process in order, scan partitions from index 0.',
      'Allocate to the first free partition where <code>partition.size ≥ process.size</code>.',
      'If none fits, the process remains unallocated.'
    ],
    formulas: [
      'Internal Fragmentation = Block Size - Process Size',
      'External Fragmentation = Sum of free blocks (when >= 1 process is unallocated)'
    ],
    example: {
      intro: 'Blocks: <code>[100, 500, 200, 300, 600]</code> KB; Processes: <code>[212, 417, 112, 426]</code> KB:',
      steps: [
        'P1 (212) → Block 2 (500 KB), Internal Frag = 288 KB.',
        'P2 (417) → Block 5 (600 KB), Internal Frag = 183 KB.',
        'P3 (112) → Block 3 (200 KB), Internal Frag = 88 KB.',
        'P4 (426) → Cannot fit in remaining 100 KB or 300 KB → Unallocated!'
      ],
      conclusion: 'Total Internal Frag = 559 KB; External Frag = 400 KB.'
    },
    outputGuide: [
      'Amber segments in the memory bar represent wasted Internal Fragmentation.'
    ],
    commonMistakes: [
      'Counting free blocks as External Fragmentation when <em>all</em> processes were successfully allocated.'
    ],
    takeaways: [
      'First Fit is very fast in practice and often performs nearly as well as Best Fit.'
    ],
    complexity: { time: 'O(p · b)', space: 'O(b)' }
  },

  'm4-best-fit': {
    title: 'Best Fit Memory Allocation',
    what: '<strong>Best Fit</strong> searches all free partitions and chooses the <strong>smallest</strong> partition that is still large enough for the process, minimizing leftover space in that partition.',
    objective: 'Compare Best Fit against First Fit on the same partition set and observe how it preserves large blocks for big processes.',
    terminology: [
      '<strong>Best Fit Criterion:</strong> Minimize <code>(blockSize − processSize)</code> subject to <code>blockSize ≥ processSize</code>.'
    ],
    workingPrinciple: [
      'Scan every free partition for each process.',
      'Track the partition with minimum non-negative leftover <code>blockSize − processSize</code>.',
      'Allocate the process to that partition.'
    ],
    formulas: ['Waste = min(Block_i - ProcessSize) for all free Block_i >= ProcessSize'],
    example: {
      intro: 'Blocks: <code>[100, 500, 200, 300, 600]</code>; Processes: <code>[212, 417, 112, 426]</code>:',
      steps: [
        'P1 (212) → 300 KB block (waste 88).',
        'P2 (417) → 500 KB block (waste 83).',
        'P3 (112) → 200 KB block (waste 88).',
        'P4 (426) → 600 KB block (waste 174).'
      ],
      conclusion: 'All 4 processes fit! External Fragmentation = 0 KB.'
    },
    outputGuide: ['Compare the "Allocated" metric card across First Fit, Best Fit, and Worst Fit.'],
    commonMistakes: ['Assuming Best Fit always beats First Fit—it can leave behind tiny unusable slivers in dynamic partitioning.'],
    takeaways: ['Best Fit maximizes utilization of large blocks by placing small processes into small blocks.'],
    complexity: { time: 'O(p · b)', space: 'O(b)' }
  },

  'm4-worst-fit': {
    title: 'Worst Fit Memory Allocation',
    what: '<strong>Worst Fit</strong> allocates each process to the <strong>largest</strong> available free partition. The idea is that the remaining leftover chunk will still be large enough to be useful.',
    objective: 'Observe why Worst Fit often exhausts large partitions early, causing large later requests to fail.',
    terminology: [
      '<strong>Worst Fit Criterion:</strong> Maximize <code>(blockSize − processSize)</code> among free partitions.'
    ],
    workingPrinciple: [
      'Scan all free partitions.',
      'Pick the largest free partition that satisfies <code>blockSize ≥ processSize</code>.'
    ],
    formulas: ['Selected Block = max(Block_i) where Block_i >= ProcessSize'],
    example: {
      intro: 'Blocks: <code>[100, 500, 200, 300, 600]</code>; Processes: <code>[212, 417, 112, 426]</code>:',
      steps: [
        'P1 (212) takes the largest block 600 KB.',
        'P2 (417) takes 500 KB.',
        'P3 (112) takes 300 KB.',
        'P4 (426) fails (only 100 KB and 200 KB remain).'
      ],
      conclusion: '3 of 4 processes allocated; P4 fails.'
    },
    outputGuide: ['Notice how P1 immediately consumed the 600 KB block needed later by P4.'],
    commonMistakes: ['Confusing Worst Fit with Best Fit when scanning partitions.'],
    takeaways: ['Worst Fit generally has the poorest memory utilization among the three strategies.'],
    complexity: { time: 'O(p · b)', space: 'O(b)' }
  },

  'm4-paging': {
    title: 'Paging Address Translation',
    what: '<strong>Paging</strong> eliminates external fragmentation by dividing logical memory into fixed-size <strong>Pages</strong> and physical RAM into equal-sized <strong>Frames</strong>. The MMU translates a Logical Address into a Physical Address using a <strong>Page Table</strong> (and a fast <strong>TLB</strong> cache).',
    objective: 'Decompose a Logical Address into Page Number (<code>p</code>) and Offset (<code>d</code>), look up Frame Number (<code>f</code>), and compute the Physical Address.',
    terminology: [
      '<strong>Page Size (PS):</strong> Fixed size of each page and frame (e.g., 1024 bytes).',
      '<strong>Page Number (p):</strong> <code>floor(Logical Address / Page Size)</code>.',
      '<strong>Offset (d):</strong> Byte position within the page (<code>Logical Address mod Page Size</code>).',
      '<strong>TLB (Translation Lookaside Buffer):</strong> High-speed hardware cache for recent page→frame mappings.',
      '<strong>Page Fault:</strong> Trap raised when a page’s valid bit is <code>0</code> (not in RAM).'
    ],
    workingPrinciple: [
      'Compute <code>p = floor(LA / PS)</code> and <code>d = LA % PS</code>.',
      'Check TLB for <code>p</code>; on miss, look up <code>PageTable[p]</code>.',
      'If Valid Bit is <code>0</code>, raise a Page Fault.',
      'Otherwise compute <code>Physical Address = f × PS + d</code>.'
    ],
    formulas: [
      'Page Number (p) = floor(Logical Address / Page Size)',
      'Offset (d) = Logical Address % Page Size',
      'Physical Address = (Frame Number × Page Size) + Offset'
    ],
    example: {
      intro: 'Logical Address = <code>2500</code>, Page Size = <code>1024</code>, Page 2 → Frame 7:',
      steps: [
        '<code>p = floor(2500 / 1024) = 2</code>.',
        '<code>d = 2500 % 1024 = 452</code>.',
        'Lookup Page 2 in Page Table → Frame <code>f = 7</code> (Valid = 1).',
        '<code>Physical Address = 7 × 1024 + 452 = 7168 + 452 = 7620</code>.'
      ],
      conclusion: 'Physical Address is <code>7620</code>.'
    },
    outputGuide: ['Watch for TLB Hit vs Page Table Lookup vs Page Fault (try Logical Address 3200 for Page 3).'],
    commonMistakes: ['Multiplying Frame Number by Page Number instead of Page Size.'],
    takeaways: ['Offset <code>d</code> never changes during address translation—only <code>p</code> is replaced by <code>f</code>.'],
    complexity: { time: 'O(1) hardware lookup', space: 'O(num_pages) for page table' }
  },

  'm4-segmentation': {
    title: 'Segmentation Address Translation',
    what: '<strong>Segmentation</strong> divides a program into logical variable-sized units (Code, Stack, Heap, Data). A logical address is a pair <code>(Segment #, Offset)</code>, and the hardware checks that <code>Offset &lt; Limit</code> before adding the segment’s <code>Base</code> address.',
    objective: 'Perform bounds-checked Segment:Offset translation and understand what triggers a Segmentation Fault.',
    terminology: [
      '<strong>Base:</strong> Starting physical address of the segment in RAM.',
      '<strong>Limit:</strong> Length (size) of the segment in bytes.',
      '<strong>Segmentation Fault:</strong> Hardware trap when <code>Offset ≥ Limit</code> (out-of-bounds access).'
    ],
    workingPrinciple: [
      'Look up <code>(Base, Limit)</code> in the Segment Table for <code>Segment #</code>.',
      'Verify <code>0 ≤ Offset &lt; Limit</code>.',
      'If valid, <code>Physical Address = Base + Offset</code>; else trap with Segmentation Fault.'
    ],
    formulas: [
      'Bounds Check: Offset < Limit',
      'Physical Address = Base + Offset'
    ],
    example: {
      intro: 'Segment 0 has <code>Base = 1400, Limit = 1000</code>:',
      steps: [
        'Address <code>(0, 250)</code>: <code>250 &lt; 1000</code> (Valid) → <code>1400 + 250 = 1650</code>.',
        'Address <code>(0, 1000)</code>: <code>1000 ≥ 1000</code> → <strong>Segmentation Fault!</strong>'
      ],
      conclusion: 'Valid offsets for Limit 1000 are <code>0..999</code>.'
    },
    outputGuide: ['Try entering an offset ≥ Limit to observe the hardware trap.'],
    commonMistakes: ['Allowing <code>Offset == Limit</code>—valid byte offsets are 0-indexed up to <code>Limit − 1</code>.'],
    takeaways: ['Segmentation supports modular protection and sharing, while paging simplifies physical allocation.'],
    complexity: { time: 'O(1)', space: 'O(num_segments)' }
  },

  'm4-fifo': {
    title: 'FIFO (First-In, First-Out) Page Replacement',
    what: 'When a <strong>Page Fault</strong> occurs and all physical frames are full, the OS must evict a page. <strong>FIFO</strong> always evicts the page that has been in memory the <strong>longest</strong> (oldest load time).',
    objective: 'Trace frame states, count Page Faults and Hits, and observe <strong>Belady’s Anomaly</strong> (where adding more frames can actually increase page faults in FIFO).',
    terminology: [
      '<strong>Page Hit:</strong> Referenced page is already in a frame (0 disk I/O).',
      '<strong>Page Fault:</strong> Referenced page is missing; must be loaded from disk.',
      '<strong>Belady’s Anomaly:</strong> Phenomenon in FIFO where increasing frames increases faults.'
    ],
    workingPrinciple: [
      'If the page is in frames → <strong>HIT</strong>.',
      'If not in frames → <strong>FAULT</strong>: fill an empty frame if available; otherwise evict the oldest loaded page.'
    ],
    formulas: [
      'Fault Rate (%) = (Page Faults / Total References) × 100',
      'Hit Rate (%) = (Page Hits / Total References) × 100'
    ],
    example: {
      intro: 'Reference string <code>7 0 1 2 0 3 0 4 2 3 0 3 2</code> with <code>3 frames</code>:',
      steps: [
        '7, 0, 1 → 3 faults, frames = [7, 0, 1].',
        '2 → Fault, evicts 7 (oldest) → [2, 0, 1].',
        '0 → Hit! [2, 0, 1].',
        '3 → Fault, evicts 0 → [2, 3, 1].',
        'Continuing through all 13 refs yields <strong>10 faults, 3 hits</strong>.'
      ],
      conclusion: 'Fault Rate = 76.92%.'
    },
    outputGuide: ['Click <strong>Belady’s Anomaly Preset</strong> and compare 3 frames (9 faults) vs 4 frames (10 faults)!'],
    commonMistakes: ['Updating a page’s arrival time on a Hit—FIFO only tracks when the page was <em>loaded</em>, not last used.'],
    takeaways: ['FIFO is simple but suffers from Belady’s Anomaly and ignores page popularity.'],
    complexity: { time: 'O(n · f)', space: 'O(f)' }
  },

  'm4-optimal': {
    title: 'Optimal (OPT) Page Replacement',
    what: '<strong>Optimal (OPT / Belady’s)</strong> evicts the page that will <strong>not be used for the longest time in the future</strong>. It achieves the lowest possible page-fault rate for any reference string.',
    objective: 'Use Optimal as the theoretical benchmark to evaluate how close practical algorithms (LRU, Clock) get to perfection.',
    terminology: [
      '<strong>Future Distance:</strong> Index of the next occurrence of a page in the remaining reference string (∞ if never used again).'
    ],
    workingPrinciple: [
      'On a Page Fault with full frames, look ahead in the reference string for each page currently in memory.',
      'Evict the page whose next use is farthest in the future (or never used again).'
    ],
    formulas: ['Victim = argmax_{p in frames} next_use_index(p)'],
    example: {
      intro: 'Reference string <code>7 0 1 2 0 3 0 4 2 3 0 3 2</code> with <code>3 frames</code>:',
      steps: [
        '7, 0, 1 → frames [7, 0, 1] (3 faults).',
        '2 → Look ahead: 0 is at idx 4, 1 never used again, 7 never used again → evict 7 → [2, 0, 1].',
        'Continuing yields only <strong>7 faults, 6 hits</strong>.'
      ],
      conclusion: 'Optimal achieves 7 faults vs FIFO’s 10 faults.'
    },
    outputGuide: ['Compare Optimal’s fault count in the Algorithm Playground against LRU and FIFO.'],
    commonMistakes: ['Looking backward instead of forward in the reference string.'],
    takeaways: ['OPT is impossible to implement in real OSes (requires future knowledge) and is used strictly as a benchmark.'],
    complexity: { time: 'O(n² · f)', space: 'O(f)' }
  },

  'm4-lru': {
    title: 'LRU (Least Recently Used) Page Replacement',
    what: '<strong>LRU</strong> approximates Optimal by looking into the recent past: it evicts the page that has gone the <strong>longest time without being referenced</strong>, leveraging temporal locality.',
    objective: 'Track recency timestamps on both Hits and Faults and construct the complete LRU frame table.',
    terminology: [
      '<strong>Temporal Locality:</strong> Recently accessed memory pages are likely to be accessed again soon.',
      '<strong>Last Used Timestamp:</strong> Updated on <em>every</em> Hit and Fault.'
    ],
    workingPrinciple: [
      'On a <strong>Hit</strong>: update the page’s <code>lastUsed = currentStep</code>.',
      'On a <strong>Fault</strong> with full frames: evict the page in frames with the smallest <code>lastUsed</code>.'
    ],
    formulas: ['Victim = argmin_{p in frames} lastUsed(p)'],
    example: {
      intro: 'Reference string <code>7 0 1 2 0 3 0 4 2 3 0 3 2</code> with <code>3 frames</code>:',
      steps: [
        '7, 0, 1 → [7, 0, 1] (3 faults).',
        '2 → Fault: 7 was used at t=0, 0 at t=1, 1 at t=2 → evict 7 → [2, 0, 1].',
        '0 → Hit! 0’s lastUsed updates to t=4.',
        '3 → Fault: 1(t=2) is oldest → evict 1 → [2, 0, 3].',
        'Total: <strong>9 faults, 4 hits</strong>.'
      ],
      conclusion: 'LRU outperforms FIFO (9 vs 10 faults) and never suffers from Belady’s Anomaly.'
    },
    outputGuide: ['Every Hit refreshes the page’s recency, protecting active pages from eviction.'],
    commonMistakes: ['Forgetting to update recency on a Page Hit (which accidentally turns LRU into FIFO!).'],
    takeaways: ['LRU is a stack algorithm (free of Belady’s Anomaly) and the gold-standard practical heuristic.'],
    complexity: { time: 'O(n · f) or O(n) with hash+DLL', space: 'O(f)' }
  },

  'm4-second-chance': {
    title: 'Second Chance (Clock) Page Replacement',
    what: '<strong>Second Chance (Clock)</strong> is an efficient hardware-friendly approximation of LRU. Pages are arranged in a circular buffer with a <strong>Reference Bit (r)</strong> and a <strong>Clock Hand</strong>.',
    objective: 'Trace how the Clock Hand clears <code>r=1</code> to <code>r=0</code> (giving a "second chance") and evicts the first page found with <code>r=0</code>.',
    terminology: [
      '<strong>Reference Bit (r):</strong> Set to <code>1</code> by hardware whenever the page is referenced.',
      '<strong>Clock Hand:</strong> Circular pointer scanning frames for a victim.'
    ],
    workingPrinciple: [
      'On a <strong>Hit</strong>: set that page’s <code>r = 1</code>.',
      'On a <strong>Fault</strong>: inspect the frame at <code>clockHand</code>. If <code>r == 1</code>, clear <code>r = 0</code> and advance hand. If <code>r == 0</code>, evict it, load new page with <code>r = 1</code>, and advance hand.'
    ],
    formulas: ['If refBit[hand] == 1 → refBit[hand] = 0; hand = (hand + 1) % F'],
    example: {
      intro: 'Frames hold <code>[7(r=1), 0(r=1), 1(r=1)]</code>, hand at 0, next ref is <code>2</code>:',
      steps: [
        'Hand checks 7 (r=1) → clears to r=0, advances.',
        'Checks 0 (r=1) → clears to r=0, advances.',
        'Checks 1 (r=1) → clears to r=0, advances.',
        'Returns to 7 (now r=0!) → evicts 7, loads 2 with r=1.'
      ],
      conclusion: 'Only 1 bit per frame is needed instead of full timestamps.'
    },
    outputGuide: ['Each frame cell displays its current <code>r=0</code> or <code>r=1</code> superscript bit.'],
    commonMistakes: ['Forgetting to set <code>r = 1</code> when a Page Hit occurs.'],
    takeaways: ['Real OS kernels (Linux, BSD) use Clock variants because they need minimal hardware support.'],
    complexity: { time: 'O(n · f) worst case, O(1) amortized', space: 'O(f)' }
  },

  'm4-lfu': {
    title: 'LFU (Least Frequently Used) Page Replacement',
    what: '<strong>LFU</strong> evicts the page in memory with the <strong>lowest reference frequency count</strong>. Ties are broken using FIFO (oldest loaded page).',
    objective: 'Understand frequency-based eviction and why stale pages with high early counts can linger.',
    terminology: [
      '<strong>Frequency Counter:</strong> Total number of times a page has been referenced.'
    ],
    workingPrinciple: [
      'Increment <code>freq[page]</code> on every reference (Hit or Fault).',
      'On a Fault with full frames, evict the frame with minimum <code>freq</code> (tie-break by earliest load time).'
    ],
    formulas: ['Victim = argmin_{p in frames} freq(p)'],
    example: {
      intro: 'Frames contain A(freq=5), B(freq=1), C(freq=3) when D arrives:',
      steps: [
        'Minimum frequency is B(freq=1) → B is evicted and replaced by D.'
      ],
      conclusion: 'Frequently accessed pages stay resident.'
    },
    outputGuide: ['Compare LFU fault rates against LRU on workloads with hot pages.'],
    commonMistakes: ['Forgetting a tie-breaker rule when two pages have the exact same frequency.'],
    takeaways: ['LFU can suffer from frequency pollution if a page was heavily used early and never needed again.'],
    complexity: { time: 'O(n · f)', space: 'O(f + unique_pages)' }
  },

  'm4-mfu': {
    title: 'MFU (Most Frequently Used) Page Replacement',
    what: '<strong>MFU</strong> evicts the page with the <strong>highest reference frequency count</strong>, based on the heuristic that a page with a small count was probably just brought in and has yet to be used.',
    objective: 'Contrast MFU with LFU and see why MFU rarely performs well in practice.',
    terminology: ['<strong>MFU Heuristic:</strong> Assumes high-frequency pages have already finished their useful work.'],
    workingPrinciple: [
      'Increment <code>freq[page]</code> on every reference.',
      'On a Fault with full frames, evict the frame with maximum <code>freq</code> (tie-break by oldest load time).'
    ],
    formulas: ['Victim = argmax_{p in frames} freq(p)'],
    example: {
      intro: 'Frames contain A(freq=5), B(freq=1), C(freq=3) when D arrives:',
      steps: ['Maximum frequency is A(freq=5) → A is evicted.'],
      conclusion: 'MFU often evicts hot pages, leading to higher fault rates.'
    },
    outputGuide: ['Compare MFU in the Page Replacement Benchmark tab to observe its fault rate vs LRU/OPT.'],
    commonMistakes: ['Confusing MFU with LFU.'],
    takeaways: ['MFU is mainly studied for contrast with LFU and is rarely used in production kernels.'],
    complexity: { time: 'O(n · f)', space: 'O(f + unique_pages)' }
  },

  'm4-frame-alloc': {
    title: 'Frame Allocation (Equal & Proportional)',
    what: 'When multiple processes run concurrently, the OS must decide how to divide the <code>m</code> available physical frames among <code>n</code> processes: <strong>Equal Allocation</strong> gives everyone the same share, while <strong>Proportional Allocation</strong> scales frames by process size.',
    objective: 'Compute per-process frame allocations using Equal and Proportional formulas.',
    terminology: [
      '<strong>m:</strong> Total available user frames.',
      '<strong>s<sub>i</sub>:</strong> Virtual size (in pages) of process <code>Pi</code>.',
      '<strong>S:</strong> Sum of sizes of all processes (<code>∑ s<sub>i</sub></code>).'
    ],
    workingPrinciple: [
      '<strong>Equal:</strong> Give each process <code>floor(m / n)</code> frames (distribute any remainder).',
      '<strong>Proportional:</strong> Give process <code>Pi</code> frames proportional to <code>s<sub>i</sub> / S</code>.'
    ],
    formulas: [
      'Equal: a_i = floor(m / n)',
      'Proportional: a_i = floor((s_i / S) * m), where S = sum(s_i)'
    ],
    example: {
      intro: '<code>m = 64</code> frames, <code>P1=10</code>, <code>P2=127</code>, <code>P3=45</code> (<code>S = 182</code>):',
      steps: [
        'Proportional P1: <code>(10 / 182) × 64 = 3.52</code> → 4 frames.',
        'Proportional P2: <code>(127 / 182) × 64 = 44.66</code> → 45 frames.',
        'Proportional P3: <code>(45 / 182) × 64 = 15.82</code> → 15 frames (4 + 45 + 15 = 64).'
      ],
      conclusion: 'Larger processes receive proportionally more frames to prevent thrashing.'
    },
    outputGuide: ['The table displays both the exact formula and the final integer frame count.'],
    commonMistakes: ['Leaving remainder frames unassigned so the sum is less than <code>m</code>.'],
    takeaways: ['Proportional allocation prevents wasting frames on tiny processes while starving large ones.'],
    complexity: { time: 'O(n)', space: 'O(n)' }
  }
};
