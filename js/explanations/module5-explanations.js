/**
 * NEXUS OS — Module 05 Explanations (File Systems & Disk Scheduling)
 * Covers all 11 practicals.
 */

export const MODULE5_EXPLANATIONS = {
  'm5-file-ops': {
    title: 'File Operations & Open-File Table',
    what: 'An OS abstracts raw disk sectors into named <strong>Files</strong>. To avoid searching the directory on every read/write, the kernel maintains an <strong>Open-File Table</strong> containing each open file’s metadata (FCB) and current <strong>File Pointer</strong>.',
    objective: 'Trace how <code>create</code>, <code>open</code>, <code>write</code>, <code>seek</code>, <code>close</code>, and <code>delete</code> update the Open-File Table and File Control Block (FCB).',
    terminology: [
      '<strong>FCB (File Control Block):</strong> Metadata structure storing file name, size, permissions, and disk block pointers.',
      '<strong>Open-File Table:</strong> Kernel table of currently opened files with per-open read/write pointers.',
      '<strong>File Pointer:</strong> Byte offset indicating where the next <code>read()</code> or <code>write()</code> occurs.'
    ],
    workingPrinciple: [
      '<code>create()</code> allocates a new FCB in the directory.',
      '<code>open()</code> loads the FCB into the Open-File Table and sets state to <code>OPEN</code>.',
      '<code>write()</code> appends/overwrites bytes at the current File Pointer and advances both size and pointer.',
      '<code>seek(pos)</code> repositions the File Pointer without I/O.',
      '<code>close()</code> removes the entry from the Open-File Table; <code>delete()</code> frees the FCB and blocks.'
    ],
    example: {
      intro: 'Creating and writing to <code>notes.txt</code>:',
      steps: [
        '<code>create("notes.txt")</code> → FCB added (size=0, CLOSED).',
        '<code>open("notes.txt")</code> → State becomes OPEN, pointer=0.',
        '<code>write(+32B)</code> → size=32, pointer=32.',
        '<code>seek(0)</code> → pointer resets to 0.',
        '<code>close()</code> → State returns to CLOSED.'
      ],
      conclusion: 'A file must be <code>OPEN</code> before <code>write()</code> or <code>seek()</code> can succeed.'
    },
    outputGuide: [
      'Watch the <strong>State</strong> badge and <strong>File Pointer</strong> column update after each syscall button.'
    ],
    commonMistakes: [
      'Trying to <code>write()</code> to a closed file without calling <code>open()</code> first.'
    ],
    takeaways: [
      'The Open-File Table avoids repeated directory path lookups during sequential I/O.'
    ]
  },

  'm5-dir-struct': {
    title: 'Directory Structures',
    what: 'A <strong>Directory</strong> maps human-readable file names to their File Control Blocks (FCBs/inodes). As storage grew, OSes evolved from flat single-level directories to hierarchical trees and acyclic graphs.',
    objective: 'Compare Single-Level, Two-Level, Tree-Structured, and Acyclic-Graph directories on naming, isolation, and file sharing.',
    terminology: [
      '<strong>MFD / UFD:</strong> Master File Directory / User File Directory (used in Two-Level directories).',
      '<strong>Absolute vs Relative Path:</strong> Full path from root <code>/</code> vs path from current working directory.',
      '<strong>Hard / Symbolic Link:</strong> Allows multiple directory paths to reference the same file in an Acyclic-Graph directory.'
    ],
    workingPrinciple: [
      '<strong>Single-Level:</strong> All files live in one root folder; names must be globally unique.',
      '<strong>Two-Level:</strong> Each user gets their own folder under root; isolates user namespaces.',
      '<strong>Tree-Structured:</strong> Arbitrary nested subdirectories; enables clean grouping.',
      '<strong>Acyclic-Graph:</strong> Extends trees with shared links so multiple teams can share one inode without duplication.'
    ],
    example: {
      intro: 'Comparing path resolution:',
      steps: [
        'Single-Level: <code>/report.pdf</code> (Alice and Bob cannot both have <code>report.pdf</code>).',
        'Two-Level: <code>/user_alice/report.pdf</code> vs <code>/user_bob/report.pdf</code> (collision solved).',
        'Acyclic-Graph: <code>/team_a/shared_lib.so</code> and <code>/team_b/lib_link.so</code> point to the same Inode #408.'
      ],
      conclusion: 'Modern OSes (Linux, macOS, Windows) use Tree + Acyclic-Graph links.'
    },
    outputGuide: ['Switch the dropdown to inspect each directory layout, advantages, and limitations.'],
    commonMistakes: ['Allowing unrestricted cycles in directory graphs, which breaks recursive traversal and reference counting.'],
    takeaways: ['Acyclic graphs enable sharing while preventing infinite traversal loops.']
  },

  'm5-contiguous-alloc': {
    title: 'Contiguous File Allocation',
    what: '<strong>Contiguous Allocation</strong> requires every file to occupy a single uninterrupted sequence of disk blocks on the disk, specified simply by <code>(Start Block, Length)</code>.',
    objective: 'Understand why contiguous allocation gives ultra-fast sequential and random access, but suffers from external fragmentation.',
    terminology: [
      '<strong>Start Block:</strong> First disk block index of the file.',
      '<strong>Length:</strong> Total number of consecutive blocks occupied.'
    ],
    workingPrinciple: [
      'Search for a contiguous run of <code>Length</code> free blocks.',
      'Mark blocks <code>[Start .. Start + Length − 1]</code> as occupied.',
      'Store only <code>(Start, Length)</code> in the directory.'
    ],
    formulas: ['Block i of file = Start + i (O(1) direct access)'],
    example: {
      intro: '<code>kernel.bin</code> (Start=0, Length=4) occupies blocks <code>0, 1, 2, 3</code>.',
      steps: ['To read byte in block 2 of the file: disk block = <code>0 + 2 = 2</code>.'],
      conclusion: 'Zero seek overhead between blocks, but growing a file requires finding a larger contiguous hole.'
    },
    outputGuide: ['Teal blocks in the grid show consecutive runs for each file.'],
    commonMistakes: ['Assuming files can easily grow in-place when the next block is already taken by another file.'],
    takeaways: ['Best for read-only/write-once media (CDs/DVDs) or pre-allocated swap files.'],
    complexity: { time: 'O(1) random & sequential access', space: 'O(1) directory metadata' }
  },

  'm5-linked-alloc': {
    title: 'Linked File Allocation',
    what: '<strong>Linked Allocation</strong> eliminates external fragmentation by allowing a file’s blocks to be scattered anywhere on the disk. Each block stores a pointer to the <strong>next</strong> block (with <code>-1 / EOF</code> marking the end).',
    objective: 'Trace linked block chains and understand why random access is slow without a File Allocation Table (FAT).',
    terminology: [
      '<strong>Next Pointer:</strong> Block index stored inside each block pointing to the next block in the file.',
      '<strong>EOF (-1):</strong> End-of-file sentinel in the final block.'
    ],
    workingPrinciple: [
      'Any <code>Length</code> free blocks can be allocated regardless of position.',
      'Chain them together: <code>b[0] → b[1] → ... → b[k-1] → EOF</code>.',
      'Directory stores <code>(Start, End)</code>.'
    ],
    example: {
      intro: 'A 3-block file scattered across blocks 4, 9, 15:',
      steps: ['Directory points to 4 → block 4 points to 9 → block 9 points to 15 → block 15 has EOF (-1).'],
      conclusion: 'Zero external fragmentation, but reaching block <em>k</em> requires traversing <em>k</em> pointers.'
    },
    outputGuide: ['Each block in the grid shows <code>→next</code> or <code>→EOF</code>.'],
    commonMistakes: ['Thinking Linked Allocation supports O(1) random seek—without caching pointers in a FAT, random access is O(n).'],
    takeaways: ['FAT (File Allocation Table) speeds up linked allocation by keeping all next-pointers in RAM.'],
    complexity: { time: 'O(1) sequential, O(n) random access', space: '1 pointer per block' }
  },

  'm5-indexed-alloc': {
    title: 'Indexed File Allocation',
    what: '<strong>Indexed Allocation</strong> solves both external fragmentation and slow random access by dedicating one <strong>Index Block</strong> per file that holds an array of pointers to all of that file’s data blocks.',
    objective: 'See how an Index Block enables O(1) direct access to any block of a scattered file (the foundation of UNIX inodes).',
    terminology: [
      '<strong>Index Block (IDX):</strong> Special metadata block containing the list of data block numbers.',
      '<strong>Data Blocks:</strong> Blocks holding actual file contents.'
    ],
    workingPrinciple: [
      'Allocate 1 free Index Block + <code>Length</code> free Data Blocks.',
      'Store all data block indices inside the Index Block.',
      'Directory stores only the <code>Index Block #</code>.'
    ],
    formulas: ['Total blocks used = 1 (Index Block) + Length (Data Blocks)'],
    example: {
      intro: 'A 3-block file:',
      steps: [
        'Block #0 becomes the amber <strong>IDX</strong> block.',
        'Data blocks #1, #2, #3 are recorded inside Block #0: <code>[1, 2, 3]</code>.'
      ],
      conclusion: 'Random access to block <code>i</code> simply reads <code>IndexBlock[i]</code>.'
    },
    outputGuide: ['Amber cells labeled <code>IDX</code> are Index Blocks; teal cells are Data Blocks.'],
    commonMistakes: ['Forgetting to count the extra Index Block when checking if enough free blocks exist.'],
    takeaways: ['UNIX/Linux inodes use multi-level indexed allocation (direct, single/double/triple indirect pointers).'],
    complexity: { time: 'O(1) direct & sequential access', space: 'O(1) index block overhead per file' }
  },

  'm5-disk-fcfs': {
    title: 'FCFS (First-Come, First-Served) Disk Scheduling',
    what: 'A disk drive serves I/O requests by moving its mechanical read/write <strong>Disk Head</strong> across numbered concentric tracks called <strong>Cylinders</strong> (e.g., 0 to 199). <strong>FCFS</strong> serves requests strictly in the order they arrive in the queue.',
    objective: 'Calculate total head movement (seek distance) for FCFS and see why random arrival order causes excessive back-and-forth swings.',
    terminology: [
      '<strong>Cylinder (Track):</strong> Concentric circle on the disk platter (0 = outermost, 199 = innermost).',
      '<strong>Head Movement (Seek Distance):</strong> <code>|next_cylinder − current_cylinder|</code>.'
    ],
    workingPrinciple: [
      'Start at <code>head</code>.',
      'Visit each cylinder in the exact order listed in the request queue.',
      'Sum <code>|sequence[i] − sequence[i-1]|</code> for all moves.'
    ],
    formulas: [
      'Total Seek = sum(|C_i - C_{i-1}|)',
      'Average Seek = Total Seek / Number of Requests'
    ],
    example: {
      intro: 'Head = <code>53</code>, Queue = <code>98, 183, 37, 122, 14, 124, 65, 67</code>:',
      steps: [
        '|98−53| + |183−98| + |37−183| + |122−37| + |14−122| + |124−14| + |65−124| + |67−65|',
        '= 45 + 85 + 146 + 85 + 108 + 110 + 59 + 2 = <strong>640 cylinders</strong>.'
      ],
      conclusion: 'Total Seek = 640 cylinders (Avg = 80).'
    },
    outputGuide: ['The SVG chart plots each head movement vertically from top (start) to bottom (end).'],
    commonMistakes: ['Using signed differences instead of absolute values <code>|to − from|</code>.'],
    takeaways: ['FCFS is completely fair (no starvation) but yields the highest seek distances.'],
    complexity: { time: 'O(n)', space: 'O(n)' }
  },

  'm5-disk-sstf': {
    title: 'SSTF (Shortest Seek Time First) Disk Scheduling',
    what: '<strong>SSTF</strong> is a greedy disk scheduler: from the current head position, it always moves next to the pending request with the <strong>minimum seek distance</strong>.',
    objective: 'Minimize seek distance relative to FCFS while understanding that SSTF can starve far-away cylinders.',
    terminology: [
      '<strong>Greedy Selection:</strong> Picking <code>argmin |r − currentHead|</code> among remaining requests.'
    ],
    workingPrinciple: [
      'Start at <code>head</code>.',
      'Repeatedly pick the closest unserved cylinder to <code>current</code>, move there, and add <code>|next − current|</code>.'
    ],
    formulas: ['Next Cylinder = argmin_{r in pending} |r - current|'],
    example: {
      intro: 'Head = <code>53</code>, Queue = <code>98, 183, 37, 122, 14, 124, 65, 67</code>:',
      steps: [
        'Closest to 53 is 65 (dist 12) → 67 (2) → 37 (30) → 14 (23) → 98 (84) → 122 (24) → 124 (2) → 183 (59).',
        'Total Seek = 12 + 2 + 30 + 23 + 84 + 24 + 2 + 59 = <strong>236 cylinders</strong>.'
      ],
      conclusion: 'Cuts seek distance from 640 (FCFS) down to 236!'
    },
    outputGuide: ['Compare 236 cylinders against FCFS’s 640 in the Algorithm Playground.'],
    commonMistakes: ['Sorting the entire array once instead of re-evaluating distance from the <em>current</em> head at each step.'],
    takeaways: ['Much faster than FCFS, but requests near the edges can starve if middle requests keep arriving.'],
    complexity: { time: 'O(n²)', space: 'O(n)' }
  },

  'm5-disk-scan': {
    title: 'SCAN (Elevator) Disk Scheduling',
    what: 'Like an elevator, <strong>SCAN</strong> moves the disk arm in one direction (toward <code>maxCylinder</code> or <code>0</code>), serving every request along the way until it reaches the <strong>disk boundary</strong>, and then reverses direction to serve requests on the return sweep.',
    objective: 'Determine the exact SCAN sweep order, include the boundary cylinder (<code>0</code> or <code>199</code>), and compute total head movement.',
    terminology: [
      '<strong>Direction:</strong> Initial sweep direction (Upward toward <code>diskSize − 1</code> or Downward toward <code>0</code>).',
      '<strong>Boundary Touch:</strong> SCAN travels all the way to <code>199</code> (or <code>0</code>) before reversing if requests exist on the other side.'
    ],
    workingPrinciple: [
      'Split requests into <code>left (&lt; head)</code> and <code>right (≥ head)</code>.',
      'If moving <strong>Up</strong>: serve <code>right</code> in ascending order, go to <code>maxCyl (199)</code>, then serve <code>left</code> in descending order.',
      'If moving <strong>Down</strong>: serve <code>left</code> in descending order, go to <code>0</code>, then serve <code>right</code> in ascending order.'
    ],
    formulas: [
      'Upward SCAN Total Seek (if both sides non-empty) = (maxCyl - head) + (maxCyl - minLeft)'
    ],
    example: {
      intro: 'Head = <code>53</code>, Disk <code>0..199</code>, Direction = <code>Up</code>, Queue = <code>98, 183, 37, 122, 14, 124, 65, 67</code>:',
      steps: [
        'Sweep Up: <code>53 → 65 → 67 → 98 → 122 → 124 → 183 → 199</code> (boundary!).',
        'Reverse Down: <code>199 → 37 → 14</code>.',
        'Total Seek = <code>(199 − 53) + (199 − 14) = 146 + 185 = 331 cylinders</code>.'
      ],
      conclusion: 'Total Seek = 331 cylinders, with zero starvation.'
    },
    outputGuide: ['Notice the SVG line hits cylinder <code>199</code> before turning around.'],
    commonMistakes: ['Forgetting to include the boundary cylinder (<code>199</code> or <code>0</code>) in the sequence—that’s LOOK, not SCAN!'],
    takeaways: ['SCAN prevents starvation and provides uniform wait times.'],
    complexity: { time: 'O(n log n)', space: 'O(n)' }
  },

  'm5-disk-cscan': {
    title: 'C-SCAN (Circular SCAN) Disk Scheduling',
    what: '<strong>C-SCAN</strong> treats the disk cylinders as a circular ring. The head sweeps in one direction to the boundary, then immediately jumps back to the opposite boundary (<code>199 → 0</code>) without serving requests on the return trip, and sweeps forward again.',
    objective: 'Understand why C-SCAN provides more uniform waiting times than SCAN by always serving requests in one direction.',
    terminology: [
      '<strong>Circular Return:</strong> Jump from <code>maxCyl</code> to <code>0</code> (or <code>0</code> to <code>maxCyl</code>) before resuming.'
    ],
    workingPrinciple: [
      'Moving <strong>Up</strong>: serve <code>right</code> ascending → hit <code>maxCyl</code> → jump to <code>0</code> → serve <code>left</code> ascending.'
    ],
    formulas: ['Upward C-SCAN Seek = (maxCyl - head) + maxCyl + maxLeft'],
    example: {
      intro: 'Head = <code>53</code>, Disk <code>0..199</code>, Upward, Queue = <code>98, 183, 37, 122, 14, 124, 65, 67</code>:',
      steps: [
        'Sweep Up: <code>53 → 65 → 67 → 98 → 122 → 124 → 183 → 199</code>.',
        'Jump to <code>0</code>, then sweep Up: <code>0 → 14 → 37</code>.',
        'Total Seek = <code>146 + 199 + 37 = 382 cylinders</code>.'
      ],
      conclusion: 'Total Seek = 382 cylinders.'
    },
    outputGuide: ['Look for the long diagonal return from <code>199</code> back to <code>0</code> in the SVG chart.'],
    commonMistakes: ['Serving <code>37</code> before <code>14</code> on the second pass—C-SCAN always sweeps in the same direction (ascending when Up).'],
    takeaways: ['C-SCAN eliminates the bias where middle cylinders get served twice as often as edge cylinders.'],
    complexity: { time: 'O(n log n)', space: 'O(n)' }
  },

  'm5-disk-look': {
    title: 'LOOK Disk Scheduling',
    what: '<strong>LOOK</strong> is an optimized version of SCAN: instead of traveling all the way to the empty disk boundary (<code>0</code> or <code>199</code>), the arm "looks" ahead and reverses immediately at the <strong>last pending request</strong> in the current direction.',
    objective: 'Eliminate wasted boundary travel compared to SCAN and compute exact LOOK seek distance.',
    terminology: [
      '<strong>Look-Ahead Reversal:</strong> Reversing at the farthest request rather than the physical disk edge.'
    ],
    workingPrinciple: [
      'Moving <strong>Up</strong>: serve <code>right</code> ascending (stopping at <code>max(right)</code>), then reverse and serve <code>left</code> descending.'
    ],
    formulas: ['Upward LOOK Seek = (maxRight - head) + (maxRight - minLeft)'],
    example: {
      intro: 'Head = <code>53</code>, Upward, Queue = <code>98, 183, 37, 122, 14, 124, 65, 67</code>:',
      steps: [
        'Sweep Up: <code>53 → 65 → 67 → 98 → 122 → 124 → 183</code> (stops at 183, does NOT go to 199!).',
        'Reverse Down: <code>183 → 37 → 14</code>.',
        'Total Seek = <code>(183 − 53) + (183 − 14) = 130 + 169 = 299 cylinders</code>.'
      ],
      conclusion: 'Saves 32 cylinders compared to SCAN (299 vs 331).'
    },
    outputGuide: ['Notice the SVG turns around directly at <code>183</code> instead of <code>199</code>.'],
    commonMistakes: ['Adding <code>199</code> or <code>0</code> to the LOOK sequence when they weren’t requested.'],
    takeaways: ['LOOK strictly dominates SCAN in total seek distance.'],
    complexity: { time: 'O(n log n)', space: 'O(n)' }
  },

  'm5-disk-clook': {
    title: 'C-LOOK (Circular LOOK) Disk Scheduling',
    what: '<strong>C-LOOK</strong> is the optimized version of C-SCAN: the arm sweeps up to the <strong>highest requested cylinder</strong>, jumps directly to the <strong>lowest requested cylinder</strong> (skipping <code>199</code> and <code>0</code>), and sweeps upward again.',
    objective: 'Combine C-SCAN’s uniform wait time with LOOK’s avoidance of unnecessary boundary seeks.',
    terminology: [
      '<strong>Circular Request Jump:</strong> Jumping from <code>max(right)</code> directly to <code>min(left)</code>.'
    ],
    workingPrinciple: [
      'Moving <strong>Up</strong>: serve <code>right</code> ascending → jump directly to <code>min(left)</code> → serve <code>left</code> ascending.'
    ],
    formulas: ['Upward C-LOOK Seek = (maxRight - head) + (maxRight - minLeft) + (maxLeft - minLeft)'],
    example: {
      intro: 'Head = <code>53</code>, Upward, Queue = <code>98, 183, 37, 122, 14, 124, 65, 67</code>:',
      steps: [
        'Sweep Up: <code>53 → 65 → 67 → 98 → 122 → 124 → 183</code>.',
        'Jump directly from <code>183</code> to <code>14</code>, then sweep Up: <code>14 → 37</code>.',
        'Total Seek = <code>130 + 169 + 23 = 322 cylinders</code>.'
      ],
      conclusion: 'Saves 60 cylinders compared to C-SCAN (322 vs 382).'
    },
    outputGuide: ['The return jump connects <code>183 → 14</code> directly without touching 199 or 0.'],
    commonMistakes: ['Serving <code>37</code> before <code>14</code> after jumping back.'],
    takeaways: ['C-LOOK is widely preferred in real disk schedulers for combining fairness and low seek overhead.'],
    complexity: { time: 'O(n log n)', space: 'O(n)' }
  }
};
