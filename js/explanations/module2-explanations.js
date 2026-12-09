/**
 * NEXUS OS — Module 02 Explanations (All 8 CPU Scheduling Algorithms)
 * Practicals: m2-fcfs, m2-sjf, m2-srtf, m2-priority-np, m2-priority-p, m2-rr, m2-mlq, m2-mlfq
 */

export const MODULE2_EXPLANATIONS = {
  'm2-fcfs': {
    title: 'FCFS (First-Come, First-Served) Scheduling',
    what: '<strong>First-Come, First-Served (FCFS)</strong> is the simplest non-preemptive CPU scheduling algorithm. Processes are assigned the CPU strictly in the order they arrive in the ready queue—just like a grocery store checkout line.',
    objective: 'Construct a Gantt chart from Arrival Times and Burst Times, handle CPU idle gaps, compute CT, TAT, WT, and RT, and recognize the Convoy Effect.',
    terminology: [
      '<strong>Arrival Time (AT):</strong> Time when a process enters the ready queue.',
      '<strong>Burst Time (BT):</strong> Total CPU time required by the process.',
      '<strong>Completion Time (CT):</strong> Time when the process finishes execution.',
      '<strong>Turnaround Time (TAT):</strong> Total time spent in the system (<code>CT − AT</code>).',
      '<strong>Waiting Time (WT):</strong> Time spent waiting in the ready queue (<code>TAT − BT</code>).',
      '<strong>Response Time (RT):</strong> Time from arrival until first CPU execution (<code>First Start − AT</code>).'
    ],
    workingPrinciple: [
      'Sort all processes by Arrival Time (ties broken by input order).',
      'Maintain a clock <code>time = 0</code>. If <code>time &lt; nextProcess.AT</code>, the CPU stays <code>IDLE</code> until <code>nextProcess.AT</code>.',
      'Run the selected process without interruption for its entire Burst Time (<code>time += BT</code>).',
      'Record <code>CT = time</code>, then compute <code>TAT</code>, <code>WT</code>, and <code>RT</code> for each process.'
    ],
    formulas: [
      'Turnaround Time (TAT) = Completion Time (CT) - Arrival Time (AT)',
      'Waiting Time (WT) = Turnaround Time (TAT) - Burst Time (BT)',
      'Response Time (RT) = First CPU Start Time - Arrival Time (AT)',
      'CPU Utilization (%) = (Total Busy Time / Total Time) × 100'
    ],
    example: {
      intro: 'Consider 3 processes: P1(AT=0, BT=6), P2(AT=1, BT=4), P3(AT=2, BT=2):',
      table: {
        headers: ['PID', 'AT', 'BT', 'CT', 'TAT (CT-AT)', 'WT (TAT-BT)', 'RT'],
        rows: [
          ['P1', '0', '6', '6', '6', '0', '0'],
          ['P2', '1', '4', '10', '9', '5', '5'],
          ['P3', '2', '2', '12', '10', '8', '8']
        ]
      },
      steps: [
        'Gantt Chart: <code>[0–6: P1] → [6–10: P2] → [10–12: P3]</code>.',
        'Avg TAT = <code>(6 + 9 + 10) / 3 = 8.33</code>.',
        'Avg WT = <code>(0 + 5 + 8) / 3 = 4.33</code>.'
      ],
      conclusion: 'Because P1 has BT=6, short processes P2 and P3 must wait behind it (Convoy Effect).'
    },
    outputGuide: [
      '<strong>Gantt Chart:</strong> Visual timeline of CPU allocation; grey <code>IDLE</code> blocks appear if no process has arrived yet.',
      '<strong>Avg Waiting Time:</strong> Primary metric showing queueing delay.'
    ],
    commonMistakes: [
      'Forgetting to subtract <code>AT</code> when computing <code>TAT = CT − AT</code>.',
      'Skipping <code>IDLE</code> blocks when the first process arrives at <code>AT &gt; 0</code> or after a gap.'
    ],
    takeaways: [
      'FCFS is starvation-free and easy to implement with a FIFO queue.',
      'Suffers from the <strong>Convoy Effect</strong> when a long CPU-bound process blocks short processes.'
    ],
    complexity: {
      time: 'O(n log n)',
      space: 'O(n)',
      note: 'Dominated by sorting processes by Arrival Time.'
    }
  },

  'm2-sjf': {
    title: 'SJF (Shortest Job First — Non-Preemptive)',
    what: '<strong>Shortest Job First (SJF)</strong> selects the ready process with the smallest Burst Time next. Once a process starts running, it holds the CPU until completion (non-preemptive).',
    objective: 'Minimize average waiting time among non-preemptive schedulers by prioritizing short jobs that have already arrived.',
    terminology: [
      '<strong>Ready Pool:</strong> Processes with <code>AT ≤ current_time</code> that have not yet finished.',
      '<strong>Non-Preemptive:</strong> A running process cannot be interrupted even if a shorter job arrives later.'
    ],
    workingPrinciple: [
      'At <code>current_time</code>, find all unfinished processes with <code>AT ≤ current_time</code>.',
      'If none are ready, advance <code>current_time</code> to the earliest next Arrival Time (<code>IDLE</code>).',
      'Pick the ready process with the minimum <code>BT</code> (tie-break by <code>AT</code>).',
      'Run it to completion: <code>current_time += BT</code>, record <code>CT</code>, and repeat until all finish.'
    ],
    formulas: [
      'TAT = CT - AT',
      'WT = TAT - BT',
      'RT = Start Time - AT (equals WT for non-preemptive SJF)'
    ],
    example: {
      intro: 'Processes: P1(AT=0, BT=6), P2(AT=1, BT=4), P3(AT=2, BT=2):',
      table: {
        headers: ['PID', 'AT', 'BT', 'CT', 'TAT', 'WT'],
        rows: [
          ['P1', '0', '6', '6', '6', '0'],
          ['P2', '1', '4', '12', '11', '7'],
          ['P3', '2', '2', '8', '6', '4']
        ]
      },
      steps: [
        'At t=0, only P1 has arrived → P1 runs [0–6].',
        'At t=6, both P2(BT=4) and P3(BT=2) are ready. P3 is shorter → P3 runs [6–8].',
        'At t=8, P2 runs [8–12].'
      ],
      conclusion: 'Avg WT drops to <code>(0 + 7 + 4) / 3 = 3.67</code> (better than FCFS 4.33).'
    },
    outputGuide: [
      'Notice that at <code>t=0</code>, P1 still runs first even if shorter jobs arrive at <code>t=1</code>, because SJF is non-preemptive.'
    ],
    commonMistakes: [
      'Picking a shorter process that has <strong>not arrived yet</strong> (e.g., picking P3 at t=0 when P3 arrives at t=2).'
    ],
    takeaways: [
      'SJF is provably optimal for minimizing average waiting time among non-preemptive algorithms.',
      'Can cause <strong>starvation</strong> of long jobs if short jobs keep arriving.'
    ],
    complexity: {
      time: 'O(n²)',
      space: 'O(n)',
      note: 'O(n log n) with a min-heap keyed by Burst Time.'
    }
  },

  'm2-srtf': {
    title: 'SRTF (Shortest Remaining Time First)',
    what: '<strong>Shortest Remaining Time First (SRTF)</strong> is the preemptive version of SJF. At every time unit (or arrival event), the scheduler checks if a newly arrived process has a smaller <em>remaining</em> burst time than the currently running process; if so, it preempts immediately.',
    objective: 'Trace preemptive context switches on the Gantt chart and compute CT, TAT, WT, and RT when processes are split across multiple segments.',
    terminology: [
      '<strong>Remaining Time:</strong> Burst time left for a process at time <code>t</code>.',
      '<strong>Preemption:</strong> Suspending the running process and returning it to the ready pool when a shorter job arrives.'
    ],
    workingPrinciple: [
      'At each time step <code>t</code>, consider all arrived processes with <code>remaining &gt; 0</code>.',
      'Select the process with the smallest <code>remaining</code> time.',
      'Execute it for 1 unit (<code>t → t + 1</code>), decrementing its remaining time.',
      'Record <code>First Start</code> the first time a process runs (for RT) and <code>CT</code> when <code>remaining == 0</code>.'
    ],
    formulas: [
      'TAT = CT - AT',
      'WT = TAT - Original BT',
      'RT = First Start Time - AT (can be 0 even if WT > 0 due to later preemption!)'
    ],
    example: {
      intro: 'Processes: P1(AT=0, BT=6), P2(AT=1, BT=4), P3(AT=2, BT=2):',
      steps: [
        't=0–1: P1 runs (remaining becomes 5).',
        't=1: P2 arrives (BT=4 &lt; 5) → preempts P1! P2 runs [1–2] (rem=3).',
        't=2: P3 arrives (BT=2 &lt; 3) → preempts P2! P3 runs [2–4] and finishes (CT=4).',
        't=4: Remaining are P2(3) and P1(5) → P2 runs [4–7] (CT=7), then P1 runs [7–12] (CT=12).'
      ],
      conclusion: 'Avg WT = <code>((12-0-6) + (7-1-4) + (4-2-2)) / 3 = (6 + 2 + 0) / 3 = 2.67</code>.'
    },
    outputGuide: [
      'A process appearing in multiple Gantt blocks was preempted and resumed later.',
      '<strong>Response Time (RT)</strong> can differ from <strong>Waiting Time (WT)</strong> in preemptive algorithms.'
    ],
    commonMistakes: [
      'Using the <em>last</em> start time instead of the <em>first</em> start time for Response Time.',
      'Subtracting remaining time instead of original Burst Time in <code>WT = TAT − BT</code>.'
    ],
    takeaways: [
      'SRTF achieves the theoretical minimum average waiting time across all scheduling algorithms.',
      'High context-switch overhead and potential starvation of long processes.'
    ],
    complexity: {
      time: 'O(T · n) or O(n log n)',
      space: 'O(n)',
      note: 'Event-driven implementation runs in O(n log n) with a min-heap.'
    }
  },

  'm2-priority-np': {
    title: 'Non-Preemptive Priority Scheduling',
    what: 'Each process is assigned a numeric <strong>Priority</strong>. Whenever the CPU is free, the scheduler selects the ready process with the highest priority and runs it to completion without interruption.',
    objective: 'Schedule processes by priority order while respecting arrival times and priority convention (lower-number-higher vs higher-number-higher).',
    terminology: [
      '<strong>Priority Number:</strong> Integer rank; in UNIX/OS textbooks, lower numbers (e.g., 1) typically mean higher priority.',
      '<strong>Starvation (Indefinite Blocking):</strong> Low-priority processes waiting indefinitely while higher-priority jobs arrive.'
    ],
    workingPrinciple: [
      'At <code>current_time</code>, gather all unfinished processes with <code>AT ≤ current_time</code>.',
      'Select the process with the highest priority (tie-break by Arrival Time).',
      'Execute it completely, update <code>current_time += BT</code>, and repeat.'
    ],
    formulas: [
      'TAT = CT - AT',
      'WT = TAT - BT'
    ],
    example: {
      intro: 'Using Lower = Higher Priority: P1(AT=0, BT=4, Prio=2), P2(AT=1, BT=3, Prio=1):',
      steps: [
        'At t=0, only P1 is ready → P1 runs [0–4] (CT=4, WT=0).',
        'At t=4, P2 runs [4–7] (CT=7, TAT=6, WT=3).'
      ],
      conclusion: 'Even though P2 has higher priority (1), it waits until P1 finishes at t=4 because scheduling is non-preemptive.'
    },
    outputGuide: [
      'Verify the <strong>Priority Convention</strong> dropdown matches your problem statement (Lower = Higher vs Higher = Higher).'
    ],
    commonMistakes: [
      'Mixing up whether <code>1</code> is higher or lower priority than <code>5</code>.'
    ],
    takeaways: [
      '<strong>Aging</strong> (gradually increasing the priority of waiting processes) solves starvation.'
    ],
    complexity: {
      time: 'O(n²)',
      space: 'O(n)',
      note: 'O(n log n) using a priority heap.'
    }
  },

  'm2-priority-p': {
    title: 'Preemptive Priority Scheduling',
    what: 'In <strong>Preemptive Priority Scheduling</strong>, if a new process arrives with a strictly higher priority than the currently running process, the CPU immediately preempts the running process and switches to the newcomer.',
    objective: 'Understand how real-time and interactive OS kernels give immediate CPU access to high-priority tasks.',
    terminology: [
      '<strong>Preemptive Dispatch:</strong> Re-evaluating the highest-priority ready process whenever a new arrival occurs.'
    ],
    workingPrinciple: [
      'At each time unit <code>t</code>, inspect all arrived processes with <code>remaining &gt; 0</code>.',
      'Run the highest-priority process for 1 unit.',
      'If a higher-priority process arrives at <code>t + 1</code>, it immediately takes the CPU.'
    ],
    formulas: [
      'TAT = CT - AT',
      'WT = TAT - Original BT',
      'RT = First Start Time - AT'
    ],
    example: {
      intro: 'Lower = Higher Priority: P1(AT=0, BT=4, Prio=2), P2(AT=1, BT=3, Prio=1):',
      steps: [
        't=0–1: P1 runs (remaining=3).',
        't=1: P2 arrives with Priority 1 &gt; Priority 2 → preempts P1! P2 runs [1–4] (CT=4, WT=0).',
        't=4–7: P1 resumes and finishes (CT=7, TAT=7, WT=3).'
      ],
      conclusion: 'P2 achieves 0 waiting time and 0 response time.'
    },
    outputGuide: [
      'Look for split Gantt segments whenever a higher-priority process arrives mid-burst.'
    ],
    commonMistakes: [
      'Preempting on <em>equal</em> priority—ties keep the currently running process to avoid unnecessary context switches.'
    ],
    takeaways: [
      'Essential for real-time tasks, but requires <strong>aging</strong> to prevent starvation of background jobs.'
    ],
    complexity: {
      time: 'O(T · n)',
      space: 'O(n)',
      note: 'Event-driven priority queue reduces this to O(n log n).'
    }
  },

  'm2-rr': {
    title: 'Round Robin (RR) Scheduling',
    what: '<strong>Round Robin (RR)</strong> is designed for time-sharing systems. Every ready process receives a small fixed time slice called a <strong>Time Quantum (q)</strong> in circular FIFO order. If it does not finish within <code>q</code>, it is preempted and placed at the back of the ready queue.',
    objective: 'Simulate circular ready-queue rotation, understand how Time Quantum <code>q</code> affects response time vs context-switch overhead, and compute CT, TAT, WT, and RT.',
    terminology: [
      '<strong>Time Quantum (q):</strong> Maximum contiguous CPU time allocated per turn.',
      '<strong>Ready Queue:</strong> FIFO circular queue holding waiting processes.'
    ],
    workingPrinciple: [
      'Enqueue processes as they arrive (<code>AT ≤ time</code>).',
      'Dequeue the front process <code>P</code> and run it for <code>min(q, remaining(P))</code>.',
      'Advance <code>time</code>; enqueue any new processes that arrived during this interval <em>before</em> re-enqueueing <code>P</code>.',
      'If <code>remaining(P) &gt; 0</code>, push <code>P</code> to the back of the queue; otherwise record <code>CT(P) = time</code>.'
    ],
    formulas: [
      'Run Slice = min(q, Remaining Burst Time)',
      'TAT = CT - AT',
      'WT = TAT - BT'
    ],
    example: {
      intro: 'Processes P1(AT=0, BT=5), P2(AT=1, BT=3), P3(AT=2, BT=1) with <code>q = 2</code>:',
      steps: [
        't=0–2: P1 runs 2 (rem=3). P2(t=1) &amp; P3(t=2) arrive → Queue: [P2, P3, P1].',
        't=2–4: P2 runs 2 (rem=1) → Queue: [P3, P1, P2].',
        't=4–5: P3 runs 1 and finishes (CT=5).',
        't=5–7: P1 runs 2 (rem=1) → Queue: [P2, P1].',
        't=7–8: P2 finishes (CT=8). t=8–9: P1 finishes (CT=9).'
      ],
      conclusion: 'Every process gets quick initial response time without starvation.'
    },
    outputGuide: [
      'If <code>q</code> is very large, RR behaves like <strong>FCFS</strong>. If <code>q</code> is too small, context-switch overhead dominates.'
    ],
    commonMistakes: [
      'Re-enqueueing the preempted process <em>before</em> newly arrived processes at the exact same timestamp.'
    ],
    takeaways: [
      'Round Robin guarantees bounded response time and zero starvation.',
      'Rule of thumb: 80% of CPU bursts should be shorter than <code>q</code>.'
    ],
    complexity: {
      time: 'O(n + total_slices)',
      space: 'O(n)',
      note: 'Uses a simple FIFO queue.'
    }
  },

  'm2-mlq': {
    title: 'Multilevel Queue (MLQ) Scheduling',
    what: '<strong>Multilevel Queue (MLQ)</strong> partitions the ready queue into distinct priority queues based on process type: <strong>Q0 (System/Interactive)</strong>, <strong>Q1 (Batch)</strong>, and <strong>Q2 (Background)</strong>. Each queue has its own scheduling algorithm, and higher queues have strict priority over lower queues.',
    objective: 'Understand how real OS kernels separate interactive, batch, and background workloads into dedicated queues.',
    terminology: [
      '<strong>Q0 (Queue 0):</strong> Highest-priority queue using Round Robin (<code>q</code>).',
      '<strong>Q1 (Queue 1):</strong> Medium-priority queue using SJF.',
      '<strong>Q2 (Queue 2):</strong> Lowest-priority queue using FCFS.',
      '<strong>Fixed Queue Assignment:</strong> Processes stay permanently in their assigned queue.'
    ],
    workingPrinciple: [
      'At each time unit, check Q0 first; if non-empty, schedule via Round Robin.',
      'Only when Q0 is empty, check Q1 (SJF).',
      'Only when both Q0 and Q1 are empty, check Q2 (FCFS).',
      'If a Q0 process arrives while Q1 or Q2 is running, Q0 immediately preempts it.'
    ],
    formulas: [
      'TAT = CT - AT',
      'WT = TAT - BT'
    ],
    example: {
      intro: 'P1(AT=0, BT=4, Q=2), P2(AT=1, BT=3, Q=0) with Q0 quantum = 3:',
      steps: [
        't=0–1: Q0 &amp; Q1 empty → P1 (Q2) runs 1 unit.',
        't=1: P2 arrives in Q0 → preempts P1! P2 runs [1–4] and finishes (CT=4).',
        't=4–7: Q0 &amp; Q1 empty again → P1 resumes and finishes (CT=7).'
      ],
      conclusion: 'Interactive Q0 jobs receive immediate service over background Q2 jobs.'
    },
    outputGuide: [
      'Gantt segments display a <code>Q0</code>, <code>Q1</code>, or <code>Q2</code> tag showing which queue dispatched the process.'
    ],
    commonMistakes: [
      'Forgetting that a lower-queue process is preempted immediately when a higher-queue process arrives.'
    ],
    takeaways: [
      'Low scheduling overhead, but lower queues can starve if higher queues stay busy.'
    ],
    complexity: {
      time: 'O(T · n)',
      space: 'O(n)',
      note: 'Each queue maintains its own ready list.'
    }
  },

  'm2-mlfq': {
    title: 'Multilevel Feedback Queue (MLFQ)',
    what: '<strong>Multilevel Feedback Queue (MLFQ)</strong> improves on MLQ by allowing processes to <strong>move between queues</strong> based on their observed CPU behavior. New processes start in the highest queue (Q0). If a process uses up its full time quantum without finishing, it is demoted to a lower queue.',
    objective: 'See how MLFQ automatically favors short/interactive bursts in Q0 while sinking long CPU-bound jobs to Q2 without knowing Burst Times in advance.',
    terminology: [
      '<strong>Demotion:</strong> Moving a process from Q0 → Q1 or Q1 → Q2 after exhausting its quantum.',
      '<strong>Q0 / Q1 / Q2:</strong> Q0 uses RR (<code>q0</code>), Q1 uses RR (<code>q1</code>), Q2 uses FCFS.'
    ],
    workingPrinciple: [
      'Every newly arrived process enters <strong>Q0</strong>.',
      'The scheduler always picks from the highest non-empty queue (Q0 &gt; Q1 &gt; Q2).',
      'If a process in Q0 runs for <code>q0</code> units without finishing, it is demoted to the tail of Q1.',
      'If a process in Q1 runs for <code>q1</code> units without finishing, it is demoted to the tail of Q2 (FCFS).'
    ],
    formulas: [
      'Demotion Rule: if sliceUsed == q_k and remaining > 0 → move to Queue(k + 1)'
    ],
    example: {
      intro: 'P1(AT=0, BT=12) with <code>q0 = 3, q1 = 6</code>:',
      steps: [
        't=0–3: P1 runs in Q0 for 3 units (rem=9) → demoted to Q1.',
        't=3–9: P1 runs in Q1 for 6 units (rem=3) → demoted to Q2.',
        't=9–12: P1 runs in Q2 (FCFS) for remaining 3 units and finishes (CT=12).'
      ],
      conclusion: 'Short jobs finish inside Q0, while long CPU-bound jobs gracefully sink to Q2.'
    },
    outputGuide: [
      'Watch the <code>Q0 → Q1 → Q2</code> labels on a single process’s Gantt blocks as it gets demoted.'
    ],
    commonMistakes: [
      'Resetting the quantum counter incorrectly when a process is preempted mid-quantum by a Q0 arrival.'
    ],
    takeaways: [
      'MLFQ is the foundation of most real-world general-purpose OS schedulers (Windows, macOS, BSD).'
    ],
    complexity: {
      time: 'O(T · n)',
      space: 'O(n)',
      note: 'Maintains 3 FIFO ready queues.'
    }
  }
};
