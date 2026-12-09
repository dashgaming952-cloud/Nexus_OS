/**
 * NEXUS OS — Module 03 Explanations (Synchronization & Deadlocks)
 * Practicals: m3-peterson, m3-semaphores, m3-producer-consumer, m3-readers-writers,
 * m3-dining-philosophers, m3-rag, m3-bankers, m3-deadlock-recovery
 */

export const MODULE3_EXPLANATIONS = {
  'm3-peterson': {
    title: "Peterson's 2-Process Mutual Exclusion Solution",
    what: "When two processes share data, simultaneous writes cause race conditions. <strong>Peterson's Solution</strong> is a classic software-only algorithm that guarantees <strong>Mutual Exclusion</strong>, <strong>Progress</strong>, and <strong>Bounded Waiting</strong> for two processes (P0 and P1) using just two shared variables: <code>flag[2]</code> and <code>turn</code>.",
    objective: "Verify how <code>flag[i]</code> (intent) and <code>turn</code> (politeness/tie-breaker) coordinate entry into the Critical Section without hardware lock instructions.",
    terminology: [
      '<strong>Critical Section (CS):</strong> Code segment accessing shared variables where at most one process may execute at a time.',
      '<strong>flag[i]:</strong> Boolean indicating whether process <code>Pi</code> wants to enter its Critical Section.',
      '<strong>turn:</strong> Integer (0 or 1) indicating whose turn it is to enter if both want in simultaneously.'
    ],
    workingPrinciple: [
      'To enter CS, <code>Pi</code> sets <code>flag[i] = true</code> (announces intent).',
      '<code>Pi</code> politely sets <code>turn = j</code> (yields priority to the other process <code>Pj</code>).',
      '<code>Pi</code> busy-waits while <code>(flag[j] == true && turn == j)</code>.',
      'If <code>Pj</code> is not interested (<code>flag[j] == false</code>) or yielded (<code>turn == i</code>), <code>Pi</code> enters CS.',
      'On exit, <code>Pi</code> sets <code>flag[i] = false</code>, unblocking <code>Pj</code> if waiting.'
    ],
    formulas: [
      'Entry Condition for Pi: while (flag[j] && turn == j) ; // busy wait',
      'Exit Action for Pi: flag[i] = false;'
    ],
    example: {
      intro: 'Contention: P0 tries to enter, then P1 tries to enter before P0 exits:',
      steps: [
        'P0 sets <code>flag[0] = true</code>, <code>turn = 1</code>. Since <code>flag[1] == false</code>, P0 enters CS.',
        'P1 sets <code>flag[1] = true</code>, <code>turn = 0</code>. Since <code>flag[0] == true && turn == 0</code>, P1 busy-waits.',
        'P0 exits CS and sets <code>flag[0] = false</code>.',
        'P1 sees <code>flag[0] == false</code> and immediately enters CS.'
      ],
      conclusion: 'Mutual Exclusion is always preserved: at most one process is in <code>CRITICAL</code> at any step.'
    },
    outputGuide: [
      '<strong>Mutual Exclusion Badge:</strong> Shows <code>PRESERVED</code> as long as ≤ 1 process is in <code>CRITICAL</code>.'
    ],
    commonMistakes: [
      'Setting <code>turn = i</code> instead of <code>turn = j</code>—that breaks mutual exclusion!',
      'Assuming Peterson’s works on modern out-of-order CPUs without memory barriers.'
    ],
    takeaways: [
      'Peterson’s satisfies all 3 CS requirements: Mutual Exclusion, Progress, Bounded Waiting.'
    ],
    complexity: {
      time: 'O(1) entry/exit (excluding busy wait)',
      space: 'O(1)'
    }
  },

  'm3-semaphores': {
    title: 'Binary & Counting Semaphores',
    what: 'A <strong>Semaphore</strong> is an integer synchronization variable <code>S</code> accessed only through two atomic operations: <code>wait(S)</code> (also called <code>P</code>) and <code>signal(S)</code> (also called <code>V</code>). Unlike busy waiting, blocked processes sleep in a waiting queue.',
    objective: 'Distinguish Binary Semaphores (mutexes, values 0 or 1) from Counting Semaphores (managing N identical resources) and trace negative semaphore counts.',
    terminology: [
      '<strong>wait(S):</strong> Decrements <code>S</code>; if <code>S &lt; 0</code>, the calling process is placed in the blocked queue.',
      '<strong>signal(S):</strong> Increments <code>S</code>; if <code>S ≤ 0</code>, wakes up one blocked process from the queue.',
      '<strong>Binary Semaphore:</strong> Value restricted to 0 and 1 (mutual exclusion).',
      '<strong>Counting Semaphore:</strong> Initialized to <code>N</code> (number of available resource instances).'
    ],
    workingPrinciple: [
      'Initialize <code>S = N</code> (e.g., <code>S = 2</code> for 2 printers).',
      'Each <code>wait(S)</code> executes <code>S--</code>. If <code>S &lt; 0</code>, the caller blocks; |S| equals the number of waiting processes.',
      'Each <code>signal(S)</code> executes <code>S++</code>. If <code>S ≤ 0</code>, one blocked process is moved to Ready.'
    ],
    formulas: [
      'wait(S): S = S - 1; if (S < 0) block(process);',
      'signal(S): S = S + 1; if (S <= 0) wakeup(next_blocked);'
    ],
    example: {
      intro: 'Counting semaphore initialized to <code>S = 2</code>:',
      steps: [
        '<code>wait(P1)</code> → S = 1 (P1 acquires).',
        '<code>wait(P2)</code> → S = 0 (P2 acquires).',
        '<code>wait(P3)</code> → S = -1 &lt; 0 (P3 BLOCKED; 1 process waiting).',
        '<code>signal(P1)</code> → S = 0 ≤ 0 (P3 woken up!).'
      ],
      conclusion: 'A negative semaphore value directly tells you how many processes are waiting.'
    },
    outputGuide: [
      '<strong>Semaphore S:</strong> Current integer value (negative means waiting processes exist).',
      '<strong>Blocked Queue:</strong> FIFO list of sleeping processes.'
    ],
    commonMistakes: [
      'Forgetting that <code>signal(S)</code> wakes a process when <code>S ≤ 0</code> (after incrementing), not <code>S &lt; 0</code>.'
    ],
    takeaways: [
      'Semaphores eliminate busy-waiting CPU waste by blocking processes in kernel queues.'
    ],
    complexity: {
      time: 'O(1) per wait/signal',
      space: 'O(n) for blocked queue'
    }
  },

  'm3-producer-consumer': {
    title: 'Producer-Consumer (Bounded Buffer) Problem',
    what: 'Producers generate data items into a fixed-size shared buffer while Consumers remove them. Without synchronization, a producer could overflow a full buffer, a consumer could underflow an empty buffer, or simultaneous edits could corrupt buffer pointers.',
    objective: 'Coordinate three semaphores—<code>mutex</code>, <code>empty</code>, and <code>full</code>—to safely manage a bounded buffer of size <code>N</code>.',
    terminology: [
      '<strong>mutex (init = 1):</strong> Binary semaphore protecting exclusive access to the buffer.',
      '<strong>empty (init = N):</strong> Counting semaphore tracking available empty slots.',
      '<strong>full (init = 0):</strong> Counting semaphore tracking filled slots ready to consume.'
    ],
    workingPrinciple: [
      'Producer executes: <code>wait(empty)</code> → <code>wait(mutex)</code> → insert item → <code>signal(mutex)</code> → <code>signal(full)</code>.',
      'Consumer executes: <code>wait(full)</code> → <code>wait(mutex)</code> → remove item → <code>signal(mutex)</code> → <code>signal(empty)</code>.',
      'If <code>empty == 0</code>, Producer blocks; if <code>full == 0</code>, Consumer blocks.'
    ],
    formulas: [
      'Invariant: empty + full = Buffer Capacity (N)'
    ],
    example: {
      intro: 'With Buffer Capacity <code>N = 2</code>:',
      steps: [
        'Initial: <code>empty=2, full=0, mutex=1</code>.',
        '<code>PRODUCE</code> → Item-1 added (<code>empty=1, full=1</code>).',
        '<code>PRODUCE</code> → Item-2 added (<code>empty=0, full=2</code>).',
        '<code>PRODUCE</code> → Blocked! Buffer is full (<code>empty == 0</code>).',
        '<code>CONSUME</code> → Item-1 removed (<code>empty=1, full=1</code>).'
      ],
      conclusion: '<code>empty + full</code> always equals 2.'
    },
    outputGuide: [
      '<strong>Buffer Slots:</strong> Visualizes occupied vs empty slots in real time.'
    ],
    commonMistakes: [
      'Reversing <code>wait(empty)</code> and <code>wait(mutex)</code>! Calling <code>wait(mutex)</code> first while the buffer is full causes <strong>deadlock</strong>.'
    ],
    takeaways: [
      'Always acquire resource-counting semaphores (<code>empty</code>/<code>full</code>) <em>before</em> <code>mutex</code>.'
    ],
    complexity: {
      time: 'O(1) per produce/consume',
      space: 'O(N) buffer slots'
    }
  },

  'm3-readers-writers': {
    title: 'Readers-Writers Problem',
    what: 'A shared database or file can be safely read by multiple <strong>Readers</strong> simultaneously, but a <strong>Writer</strong> requires exclusive access (no other readers or writers).',
    objective: 'Trace how <code>readCount</code>, <code>mutex</code>, and <code>rw_mutex</code> allow concurrent reads while enforcing exclusive writes.',
    terminology: [
      '<strong>readCount (init = 0):</strong> Number of readers currently reading.',
      '<strong>rw_mutex (init = 1):</strong> Exclusive lock shared by writers and the first/last reader.',
      '<strong>mutex (init = 1):</strong> Protects updates to <code>readCount</code>.'
    ],
    workingPrinciple: [
      'First reader (<code>readCount == 1</code>) acquires <code>rw_mutex</code>, blocking any writers.',
      'Subsequent readers increment <code>readCount</code> and enter immediately without waiting for <code>rw_mutex</code>.',
      'Last reader (<code>readCount == 0</code>) releases <code>rw_mutex</code>, allowing a waiting writer to proceed.',
      'Writers simply call <code>wait(rw_mutex)</code> → write → <code>signal(rw_mutex)</code>.'
    ],
    formulas: [
      'First Reader: if (++readCount == 1) wait(rw_mutex);',
      'Last Reader: if (--readCount == 0) signal(rw_mutex);'
    ],
    example: {
      intro: 'R1 and R2 arrive before W1:',
      steps: [
        '<code>R1 starts</code>: readCount=1, acquires <code>rw_mutex=0</code>.',
        '<code>R2 starts</code>: readCount=2, reads concurrently with R1.',
        '<code>W1 tries to write</code>: blocked because <code>rw_mutex == 0</code>.',
        '<code>R1 &amp; R2 finish</code>: readCount drops to 0 → releases <code>rw_mutex=1</code> → W1 writes.'
      ],
      conclusion: 'Multiple readers run in parallel; writers get strict mutual exclusion.'
    },
    outputGuide: [
      'Watch <code>rw_mutex</code> drop to 0 when the first reader enters and return to 1 only when the last reader leaves.'
    ],
    commonMistakes: [
      'Forgetting that First Readers-Writers can <strong>starve writers</strong> if readers arrive continuously.'
    ],
    takeaways: [
      'Reader-writer locks maximize throughput for read-heavy workloads.'
    ],
    complexity: {
      time: 'O(1) per lock/unlock',
      space: 'O(1)'
    }
  },

  'm3-dining-philosophers': {
    title: 'Dining Philosophers Problem',
    what: 'Five philosophers sit around a circular table with 5 forks (one between each pair). To eat, a philosopher needs both their left and right forks. If everyone grabs their left fork simultaneously, nobody can ever grab their right fork—a classic <strong>Deadlock</strong>.',
    objective: 'Compare the Naive left-first strategy (deadlock) against the Asymmetric deadlock-free strategy.',
    terminology: [
      '<strong>Deadlock:</strong> Circular wait where every philosopher holds 1 fork and waits forever for the 2nd.',
      '<strong>Asymmetric Solution:</strong> Even-indexed philosophers pick Left then Right; Odd-indexed pick Right then Left.'
    ],
    workingPrinciple: [
      'In the <strong>Naive</strong> strategy, P0..P4 each pick up fork <code>i</code> and wait forever for fork <code>(i+1)%5</code>.',
      'In the <strong>Asymmetric</strong> strategy, breaking symmetry breaks the circular-wait Coffman condition, guaranteeing at least one philosopher can always acquire two forks and eat.'
    ],
    example: {
      intro: 'Compare Naive vs Asymmetric:',
      steps: [
        'Naive: P0 holds F0, P1 holds F1, ..., P4 holds F4 → all 5 HUNGRY forever (Deadlock!).',
        'Asymmetric: P0 wants (F0, F1), P1 wants (F2, F1) → they compete for F1 first, so one gets both forks and finishes.'
      ],
      conclusion: 'Breaking circular wait eliminates deadlock.'
    },
    outputGuide: [
      '<strong>Circular Table SVG:</strong> Philosophers turn Teal when <code>EATING</code>, Amber when <code>HUNGRY</code>, and Grey when <code>THINKING</code>.'
    ],
    commonMistakes: [
      'Thinking deadlock-free automatically means starvation-free (a neighbor pair could still starve a philosopher without fairness).'
    ],
    takeaways: [
      'Four Coffman conditions for deadlock: Mutual Exclusion, Hold &amp; Wait, No Preemption, Circular Wait. Breaking any one prevents deadlock.'
    ],
    complexity: {
      time: 'O(1) per step',
      space: 'O(N) for N philosophers/forks'
    }
  },

  'm3-rag': {
    title: 'Resource Allocation Graph (RAG)',
    what: 'A <strong>Resource Allocation Graph (RAG)</strong> is a directed bipartite graph modeling which processes hold or request which resources. It provides an immediate visual and algorithmic test for deadlock.',
    objective: 'Distinguish Request edges (<code>P → R</code>) from Assignment edges (<code>R → P</code>) and interpret cycles for single-instance vs multi-instance resources.',
    terminology: [
      '<strong>Request Edge (P<sub>i</sub> → R<sub>j</sub>):</strong> Process P<sub>i</sub> is waiting for an instance of R<sub>j</sub>.',
      '<strong>Assignment Edge (R<sub>j</sub> → P<sub>i</sub>):</strong> An instance of R<sub>j</sub> is currently allocated to P<sub>i</sub>.',
      '<strong>Cycle:</strong> A closed directed path (e.g., <code>P0 → R0 → P1 → R1 → P0</code>).'
    ],
    workingPrinciple: [
      'Run Depth-First Search (DFS) on the directed graph to detect any cycle.',
      'If <strong>no cycle</strong> exists → the system is guaranteed <strong>deadlock-free</strong>.',
      'If a <strong>cycle exists</strong> and every resource has <strong>1 instance</strong> → <strong>DEADLOCK</strong> is guaranteed.',
      'If a <strong>cycle exists</strong> with <strong>multi-instance</strong> resources → deadlock is <em>possible</em>, not guaranteed.'
    ],
    example: {
      intro: 'Edges: <code>P0 → R0</code>, <code>R0 → P1</code>, <code>P1 → R1</code>, <code>R1 → P0</code> (1 instance each):',
      steps: [
        'DFS from P0 visits R0 → P1 → R1 → P0 (back-edge detected!).',
        'Both R0 and R1 have 1 instance each.'
      ],
      conclusion: 'Cycle + single instances = Guaranteed Deadlock.'
    },
    outputGuide: [
      'Edges participating in a cycle are highlighted in <strong>red</strong> in the SVG diagram.'
    ],
    commonMistakes: [
      'Claiming a cycle <em>always</em> means deadlock—if a resource in the cycle has 2+ instances, another process outside the cycle might release one.'
    ],
    takeaways: [
      'No cycle = No deadlock. Cycle + single-instance = Deadlock.'
    ],
    complexity: {
      time: 'O(V + E)',
      space: 'O(V)'
    }
  },

  'm3-bankers': {
    title: "Banker's Algorithm (Deadlock Avoidance)",
    what: "Named after a cautious banker who never lends money in a way that leaves them unable to satisfy all customers, <strong>Banker's Algorithm</strong> tests whether granting a resource request keeps the system in a <strong>Safe State</strong>—meaning there is at least one execution order where every process can finish.",
    objective: 'Compute the <code>Need</code> matrix, run the Safety Algorithm to find a Safe Sequence, and evaluate dynamic Resource Requests.',
    terminology: [
      '<strong>Available[j]:</strong> Number of free instances of resource <code>Rj</code>.',
      '<strong>Max[i][j]:</strong> Maximum demand of process <code>Pi</code> for <code>Rj</code>.',
      '<strong>Allocation[i][j]:</strong> Instances of <code>Rj</code> currently held by <code>Pi</code>.',
      '<strong>Need[i][j]:</strong> Remaining resources <code>Pi</code> may still request (<code>Max − Allocation</code>).'
    ],
    workingPrinciple: [
      'Compute <code>Need[i][j] = Max[i][j] − Allocation[i][j]</code> for all <code>i, j</code>.',
      'Initialize <code>Work = Available</code> and <code>Finish[i] = false</code>.',
      'Find an unfinished process <code>Pi</code> with <code>Need[i] ≤ Work</code> (element-wise).',
      'Simulate <code>Pi</code> finishing: <code>Work = Work + Allocation[i]</code>, <code>Finish[i] = true</code>, append <code>Pi</code> to Safe Sequence.',
      'Repeat until all processes finish (<strong>SAFE</strong>) or no eligible process exists (<strong>UNSAFE</strong>).'
    ],
    formulas: [
      'Need[i][j] = Max[i][j] - Allocation[i][j]',
      'Safety Condition: Need[i][j] <= Work[j] for all resources j',
      'Resource Release: Work[j] = Work[j] + Allocation[i][j]'
    ],
    example: {
      intro: '5 processes (P0–P4), 3 resources (A,B,C), <code>Available = [3, 3, 2]</code>:',
      table: {
        headers: ['Proc', 'Allocation', 'Max', 'Need (Max-Alloc)'],
        rows: [
          ['P0', '0 1 0', '7 5 3', '7 4 3'],
          ['P1', '2 0 0', '3 2 2', '1 2 2'],
          ['P2', '3 0 2', '9 0 2', '6 0 0'],
          ['P3', '2 1 1', '2 2 2', '0 1 1'],
          ['P4', '0 0 2', '4 3 3', '4 3 1']
        ]
      },
      steps: [
        '<code>Work = [3,3,2]</code>. P1 Need <code>[1,2,2] ≤ [3,3,2]</code> → P1 runs! <code>Work = [3,3,2]+[2,0,0] = [5,3,2]</code>.',
        'P3 Need <code>[0,1,1] ≤ [5,3,2]</code> → P3 runs! <code>Work = [7,4,3]</code>.',
        'P4 Need <code>[4,3,1] ≤ [7,4,3]</code> → P4 runs! <code>Work = [7,4,5]</code>.',
        'P0 Need <code>[7,4,3] ≤ [7,4,5]</code> → P0 runs! <code>Work = [7,5,5]</code>.',
        'P2 Need <code>[6,0,0] ≤ [7,5,5]</code> → P2 runs!'
      ],
      conclusion: 'System is SAFE with sequence <code>&lt;P1 → P3 → P4 → P0 → P2&gt;</code>.'
    },
    outputGuide: [
      '<strong>SAFE vs UNSAFE:</strong> Unsafe does not mean immediate deadlock—it means the OS can no longer <em>guarantee</em> avoiding deadlock if processes request their Max.'
    ],
    commonMistakes: [
      'Adding <code>Need</code> instead of <code>Allocation</code> back to <code>Work</code> when a process finishes.',
      'Forgetting to check <code>Request ≤ Need</code> before checking <code>Request ≤ Available</code>.'
    ],
    takeaways: [
      'Every Safe State is deadlock-free; Unsafe States risk deadlock.'
    ],
    complexity: {
      time: 'O(m · n²)',
      space: 'O(n · m)',
      note: 'For n processes and m resource types.'
    }
  },

  'm3-deadlock-recovery': {
    title: 'Deadlock Detection & Recovery',
    what: 'Instead of preventing or avoiding deadlock, an OS can allow deadlocks to occur, periodically run a <strong>Deadlock Detection</strong> algorithm on current <code>Allocation</code> and <code>Request</code> matrices, and then <strong>Recover</strong> by terminating a victim process or preempting resources.',
    objective: 'Identify exact deadlocked processes and observe how terminating a single victim releases resources to unblock the rest.',
    terminology: [
      '<strong>Request[i][j]:</strong> Current actual requests (not future Max) of process <code>Pi</code>.',
      '<strong>Deadlocked Set:</strong> Processes with <code>Finish[i] == false</code> after the detection loop terminates.'
    ],
    workingPrinciple: [
      'Initialize <code>Work = Available</code>. Set <code>Finish[i] = true</code> if <code>Allocation[i] == 0</code>, else <code>false</code>.',
      'Find an unfinished process <code>Pi</code> with <code>Request[i] ≤ Work</code>.',
      'Assume <code>Pi</code> completes: <code>Work += Allocation[i]</code>, <code>Finish[i] = true</code>.',
      'Any process still having <code>Finish[i] == false</code> is deadlocked.',
      'Recovery: Terminate a deadlocked victim, add its <code>Allocation</code> to <code>Available</code>, and re-run.'
    ],
    formulas: [
      'Detection Condition: Request[i][j] <= Work[j] for all j'
    ],
    example: {
      intro: 'With <code>Available = [0, 0, 0]</code> and <code>P2 Request = [0, 0, 1]</code>:',
      steps: [
        'Only P0 has <code>Request = [0,0,0] ≤ [0,0,0]</code> → P0 finishes, <code>Work = [0,1,0]</code>.',
        'P1, P2, P3, P4 all need A or C &gt; 0 → none can proceed!',
        'Deadlocked processes: <code>P1, P2, P3, P4</code>.',
        'Terminate victim <code>P1</code> (releases <code>[2,0,0]</code>) → P3, P2, P4 can now finish!'
      ],
      conclusion: 'Terminating one victim breaks the deadlock for the remaining processes.'
    },
    outputGuide: [
      'Click <strong>Detect Deadlock</strong> to inspect the deadlocked set, then <strong>Recover (Terminate Victim)</strong> to reclaim resources.'
    ],
    commonMistakes: [
      'Confusing <code>Request</code> (current pending request) in Deadlock Detection with <code>Need</code> (maximum possible future need) in Banker’s Algorithm.'
    ],
    takeaways: [
      'Victim selection considers process priority, CPU time invested, and resources held.'
    ],
    complexity: {
      time: 'O(m · n²)',
      space: 'O(n · m)'
    }
  }
};
