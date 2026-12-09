/**
 * NEXUS OS — Module 01 Explanations
 * Practicals: m1-syscalls, m1-pcb, m1-fork
 */

export const MODULE1_EXPLANATIONS = {
  'm1-syscalls': {
    title: 'System Calls & User/Kernel Mode Switch',
    what: 'Applications run in restricted <strong>User Mode (Ring 3)</strong> so they cannot directly access hardware or corrupt kernel memory. When a program needs an OS service (reading a file, allocating memory, creating a process), it must issue a <strong>System Call</strong>, which triggers a controlled hardware trap into privileged <strong>Kernel Mode (Ring 0)</strong>.',
    objective: 'Understand why modern CPUs enforce dual-mode execution and trace the exact 5-stage lifecycle of a POSIX system call from user wrapper to kernel handler and back.',
    terminology: [
      '<strong>User Mode (Ring 3):</strong> Unprivileged CPU execution mode where direct hardware I/O and privileged instructions are forbidden.',
      '<strong>Kernel Mode (Ring 0):</strong> Privileged mode with full access to CPU control registers, page tables, and device drivers.',
      '<strong>Trap / SYSCALL:</strong> A synchronous software interrupt that transfers control to a predefined kernel entry point.',
      '<strong>System Call Number:</strong> An integer ID (e.g., <code>0 = read</code>, <code>1 = write</code>, <code>57 = fork</code> on x86-64 Linux) placed in a register (RAX) to index <code>sys_call_table</code>.'
    ],
    workingPrinciple: [
      'User code calls a C library wrapper (e.g., <code>read(fd, buf, count)</code>), which places arguments and the syscall number into CPU registers.',
      'The CPU executes the <code>SYSCALL</code> (or <code>INT 0x80</code>) instruction, saving the user instruction pointer (RIP) and switching the privilege bit to Kernel Mode.',
      'The kernel validates the syscall number and indexes <code>sys_call_table[num]</code> to locate the kernel handler (e.g., <code>sys_read</code>).',
      'The kernel validates user pointers, executes the privileged operation (such as VFS/driver I/O), and places the return value in RAX.',
      'The kernel restores user registers and executes <code>SYSRET</code>, returning execution to User Mode.'
    ],
    example: {
      intro: 'Tracing <code>write(1, "NEXUS", 5)</code> on x86-64 Linux:',
      steps: [
        'User wrapper sets <code>RAX = 1</code> (sys_write), <code>RDI = 1</code> (stdout), <code>RSI = ptr("NEXUS")</code>, <code>RDX = 5</code>.',
        'CPU executes <code>SYSCALL</code> → Privilege level changes from Ring 3 to Ring 0.',
        'Kernel dispatches <code>sys_call_table[1]</code> → <code>sys_write()</code>.',
        'TTY driver copies 5 bytes from user space and outputs <code>NEXUS</code>.',
        '<code>SYSRET</code> restores Ring 3; <code>write()</code> returns <code>5</code> (bytes written) in <code>RAX</code>.'
      ],
      conclusion: 'The application receives the byte count without ever touching hardware ports directly.'
    },
    outputGuide: [
      '<strong>Stage Pipeline:</strong> Highlights whether the CPU is currently in Ring 3 (User), transitioning via Trap, or executing in Ring 0 (Kernel).',
      '<strong>Stage Description:</strong> Shows the exact register/table action occurring at that step.'
    ],
    commonMistakes: [
      'Confusing a <strong>library function</strong> (like <code>printf</code>) with a <strong>system call</strong> (<code>write</code>)—<code>printf</code> formats text in user space and then invokes <code>write</code>.',
      'Assuming user programs can call kernel functions directly via normal <code>CALL</code> instructions; normal calls do not elevate privilege.'
    ],
    takeaways: [
      'Dual-mode protection isolates user bugs from crashing the OS kernel.',
      'System calls are more expensive than normal function calls because of register saving, privilege checks, and TLB/cache effects.'
    ]
  },

  'm1-pcb': {
    title: 'Process Control Block (PCB) & 5-State Transitions',
    what: 'A <strong>Process</strong> is a program in execution. To multiplex many processes onto a single CPU, the OS kernel maintains a data structure called the <strong>Process Control Block (PCB)</strong> for every process and tracks its lifecycle across 5 states: <code>NEW</code>, <code>READY</code>, <code>RUNNING</code>, <code>WAITING</code>, and <code>TERMINATED</code>.',
    objective: 'Learn what metadata the kernel stores inside a PCB and which OS scheduler or interrupt triggers each valid state transition.',
    terminology: [
      '<strong>PCB (Process Control Block):</strong> Kernel record (e.g., <code>task_struct</code> in Linux) holding PID, state, Program Counter, CPU registers, memory limits, and open file descriptors.',
      '<strong>NEW:</strong> Process is being created and initialized.',
      '<strong>READY:</strong> Process is loaded in memory and waiting in the ready queue for CPU assignment.',
      '<strong>RUNNING:</strong> Process instructions are currently executing on a CPU core.',
      '<strong>WAITING (Blocked):</strong> Process cannot proceed until an I/O operation or event completes.',
      '<strong>TERMINATED:</strong> Process has finished execution and awaits cleanup by its parent.'
    ],
    workingPrinciple: [
      'Long-term scheduler admits a <code>NEW</code> process into the <code>READY</code> queue.',
      'Short-term (CPU) scheduler dispatches a <code>READY</code> process to <code>RUNNING</code>.',
      'If its time quantum expires (timer interrupt), the process moves from <code>RUNNING</code> back to <code>READY</code>.',
      'If it requests I/O or waits for a lock, it moves from <code>RUNNING</code> to <code>WAITING</code>; once I/O finishes, an interrupt moves it to <code>READY</code>.',
      'When the process calls <code>exit()</code>, it transitions from <code>RUNNING</code> to <code>TERMINATED</code>.'
    ],
    example: {
      intro: 'Lifecycle of PID 1042 executing a disk read:',
      steps: [
        '<code>NEW → READY</code>: Kernel allocates PCB and admits PID 1042.',
        '<code>READY → RUNNING</code>: CPU scheduler dispatches PID 1042; PC = <code>0x00401000</code>.',
        '<code>RUNNING → WAITING</code>: Process calls <code>read()</code> on a disk file and blocks.',
        '<code>WAITING → READY</code>: Disk DMA interrupt signals data arrival.',
        '<code>READY → RUNNING → TERMINATED</code>: Process finishes and calls <code>exit(0)</code>.'
      ],
      conclusion: 'A process never jumps directly from WAITING to RUNNING—it must always re-enter READY first.'
    },
    outputGuide: [
      '<strong>5-State Diagram:</strong> Highlights the current state of PID 1042.',
      '<strong>Live PCB Grid:</strong> Shows Program Counter (PC) and CPU time advancing whenever the process runs.'
    ],
    commonMistakes: [
      'Drawing a direct arrow from <code>WAITING</code> to <code>RUNNING</code>; I/O completion only makes a process <code>READY</code>.',
      'Confusing a static <em>program</em> on disk with an active <em>process</em> in memory.'
    ],
    takeaways: [
      'Only one process per CPU core can be in <code>RUNNING</code> at any instant.',
      'The PCB is the kernel’s complete identity card for a process during context switches.'
    ]
  },

  'm1-fork': {
    title: 'Context Switch & fork() Process Tree',
    what: 'In UNIX/POSIX systems, new processes are created using the <code>fork()</code> system call. When a process calls <code>fork()</code>, the kernel creates an almost identical <strong>child process</strong> with its own PID and sets its Parent PID (PPID) to the caller. Both parent and child continue executing from the instruction immediately after <code>fork()</code>.',
    objective: 'Calculate how sequential <code>fork()</code> calls multiply processes exponentially (2<sup>n</sup>) and trace parent-child PID/PPID relationships.',
    terminology: [
      '<strong>PID (Process ID):</strong> Unique positive integer assigned to each process.',
      '<strong>PPID (Parent Process ID):</strong> PID of the process that invoked <code>fork()</code> to create this process.',
      '<strong>Context Switch:</strong> Saving the current process’s CPU registers and PC into its PCB and loading the next process’s PCB.',
      '<strong>Return Value of fork():</strong> Returns <code>0</code> to the child process and the child’s positive PID to the parent process.'
    ],
    workingPrinciple: [
      'Initially there is 1 root parent process (generation 0).',
      'On the 1st <code>fork()</code>, that 1 process creates 1 child → total = 2 processes.',
      'On the 2nd sequential <code>fork()</code>, <em>both</em> existing processes execute <code>fork()</code>, creating 2 new children → total = 4 processes.',
      'After <em>n</em> sequential <code>fork()</code> calls, total processes = 2<sup>n</sup> and newly created child processes = 2<sup>n</sup> − 1.'
    ],
    formulas: [
      'Total Processes after n sequential fork() calls = 2ⁿ',
      'Total Child Processes created = 2ⁿ - 1'
    ],
    example: {
      intro: 'With <code>n = 3</code> sequential <code>fork()</code> calls starting from root PID 1000:',
      steps: [
        '<code>fork() #1</code>: PID 1000 creates child 1001 → Total = 2<sup>1</sup> = 2.',
        '<code>fork() #2</code>: PIDs 1000 and 1001 each fork → children 1002 (PPID 1000) and 1003 (PPID 1001) → Total = 2<sup>2</sup> = 4.',
        '<code>fork() #3</code>: All 4 processes fork → 4 new children (1004–1007) → Total = 2<sup>3</sup> = 8.'
      ],
      conclusion: '8 total processes exist (1 root parent + 7 children).'
    },
    outputGuide: [
      '<strong>Total Processes (2<sup>n</sup>):</strong> Confirms exponential growth per generation.',
      '<strong>Process Table:</strong> Displays each process’s PID, PPID, and the <code>fork()</code> generation that spawned it.'
    ],
    commonMistakes: [
      'Forgetting that the <strong>child process also executes</strong> subsequent <code>fork()</code> calls in the code.',
      'Confusing <em>total processes</em> (2<sup>n</sup>) with <em>child processes</em> (2<sup>n</sup> − 1).'
    ],
    takeaways: [
      '<code>n</code> unconditional sequential <code>fork()</code> calls always produce <code>2^n</code> processes.',
      'Copy-on-Write (CoW) lets parent and child share memory pages until either writes to them.'
    ],
    complexity: {
      time: 'O(2^n)',
      space: 'O(2^n)',
      note: 'Each sequential fork() doubles the number of active PCBs.'
    }
  }
};
