/**
 * NEXUS OS — Process Synchronization Algorithms
 * Pure JS state-machine step generators for:
 * 1. Peterson's Solution
 * 2. Binary & Counting Semaphores
 * 3. Producer-Consumer (Bounded Buffer)
 * 4. Readers-Writers
 * 5. Dining Philosophers
 */

export function simulatePeterson(actions = ['P0_ENTER', 'P1_ENTER', 'P0_EXIT', 'P1_ENTER', 'P1_EXIT']) {
  const flag = [false, false];
  let turn = 0;
  const state = ['REMAINDER', 'REMAINDER'];
  const steps = [];

  const snap = (actor, action, note, conflict = false) => {
    const inCS = state.filter(s => s === 'CRITICAL').length;
    steps.push({
      actor,
      action,
      flag: [...flag],
      turn,
      state: [...state],
      mutualExclusionOk: inCS <= 1,
      conflict,
      note
    });
  };

  snap('INIT', 'INIT', 'Initial state: flag=[false, false], turn=0, both in REMAINDER.');

  for (const act of actions) {
    if (act === 'P0_ENTER' || act === 'P1_ENTER') {
      const i = act === 'P0_ENTER' ? 0 : 1;
      const j = 1 - i;
      if (state[i] === 'CRITICAL') {
        snap(`P${i}`, act, `P${i} is already inside the Critical Section.`, false);
        continue;
      }
      flag[i] = true;
      turn = j;
      state[i] = 'TRYING';
      snap(`P${i}`, 'SET_FLAG_TURN', `P${i} sets flag[${i}]=true and yields turn=${j}.`);

      if (flag[j] && turn === j) {
        state[i] = 'WAITING';
        snap(`P${i}`, 'BUSY_WAIT', `P${i} busy-waits because flag[${j}]=true && turn==${j}.`, true);
      } else {
        state[i] = 'CRITICAL';
        snap(`P${i}`, 'ENTER_CS', `P${i} enters Critical Section (mutual exclusion preserved).`);
      }
    } else if (act === 'P0_EXIT' || act === 'P1_EXIT') {
      const i = act === 'P0_EXIT' ? 0 : 1;
      const j = 1 - i;
      flag[i] = false;
      state[i] = 'REMAINDER';
      snap(`P${i}`, 'EXIT_CS', `P${i} exits CS and sets flag[${i}]=false.`);
      if (state[j] === 'WAITING' && (!flag[i] || turn === i)) {
        state[j] = 'CRITICAL';
        snap(`P${j}`, 'UNBLOCK_CS', `P${j} detects flag[${i}]=false and enters Critical Section.`);
      }
    }
  }

  return steps;
}

export function simulateSemaphore(operations, initialValue = 1, isBinary = false) {
  let value = isBinary ? (initialValue > 0 ? 1 : 0) : Math.max(0, Number(initialValue));
  const blockedQueue = [];
  const activeHolders = [];
  const steps = [];

  steps.push({
    op: 'INIT',
    process: '-',
    value,
    blockedQueue: [],
    activeHolders: [],
    note: `Initialized ${isBinary ? 'Binary' : 'Counting'} Semaphore S = ${value}.`
  });

  for (const item of operations) {
    const { op, process } = item;
    if (op === 'wait') {
      value -= 1;
      if (value < 0) {
        blockedQueue.push(process);
        steps.push({
          op: `wait(${process})`,
          process,
          value,
          blockedQueue: [...blockedQueue],
          activeHolders: [...activeHolders],
          note: `${process} called wait(S): S=${value} < 0, ${process} BLOCKED.`
        });
      } else {
        activeHolders.push(process);
        steps.push({
          op: `wait(${process})`,
          process,
          value,
          blockedQueue: [...blockedQueue],
          activeHolders: [...activeHolders],
          note: `${process} called wait(S): S=${value} >= 0, ${process} acquired resource.`
        });
      }
    } else if (op === 'signal') {
      if (isBinary && value >= 1 && blockedQueue.length === 0) {
        steps.push({
          op: `signal(${process})`,
          process,
          value,
          blockedQueue: [...blockedQueue],
          activeHolders: [...activeHolders],
          note: `Binary semaphore already 1; signal(${process}) leaves S=1.`
        });
        continue;
      }
      const holderIdx = activeHolders.indexOf(process);
      if (holderIdx !== -1) activeHolders.splice(holderIdx, 1);

      value += 1;
      if (value <= 0 && blockedQueue.length > 0) {
        const woken = blockedQueue.shift();
        activeHolders.push(woken);
        steps.push({
          op: `signal(${process})`,
          process,
          value,
          blockedQueue: [...blockedQueue],
          activeHolders: [...activeHolders],
          note: `${process} called signal(S): S=${value}, woke up ${woken} from blocked queue.`
        });
      } else {
        steps.push({
          op: `signal(${process})`,
          process,
          value,
          blockedQueue: [...blockedQueue],
          activeHolders: [...activeHolders],
          note: `${process} called signal(S): S=${value}, resource released.`
        });
      }
    }
  }

  return steps;
}

export function simulateProducerConsumer(capacity = 5, actions = ['PRODUCE', 'PRODUCE', 'CONSUME', 'PRODUCE', 'CONSUME']) {
  const cap = Math.max(1, Math.min(12, Number(capacity)));
  const buffer = [];
  let itemCounter = 1;
  let mutex = 1;
  let empty = cap;
  let full = 0;
  const steps = [];

  steps.push({
    action: 'INIT',
    buffer: [...buffer],
    capacity: cap,
    mutex,
    empty,
    full,
    status: 'OK',
    note: `Bounded buffer initialized (size=${cap}): mutex=1, empty=${empty}, full=0.`
  });

  for (const act of actions) {
    if (act === 'PRODUCE') {
      if (empty === 0) {
        steps.push({
          action: 'PRODUCE',
          buffer: [...buffer],
          capacity: cap,
          mutex,
          empty,
          full,
          status: 'BLOCKED',
          note: 'Producer blocked: buffer is FULL (empty == 0).'
        });
      } else {
        empty -= 1;
        mutex = 0;
        const item = `Item-${itemCounter++}`;
        buffer.push(item);
        mutex = 1;
        full += 1;
        steps.push({
          action: 'PRODUCE',
          buffer: [...buffer],
          capacity: cap,
          mutex,
          empty,
          full,
          status: 'OK',
          note: `Producer added ${item}. empty=${empty}, full=${full}.`
        });
      }
    } else if (act === 'CONSUME') {
      if (full === 0) {
        steps.push({
          action: 'CONSUME',
          buffer: [...buffer],
          capacity: cap,
          mutex,
          empty,
          full,
          status: 'BLOCKED',
          note: 'Consumer blocked: buffer is EMPTY (full == 0).'
        });
      } else {
        full -= 1;
        mutex = 0;
        const removed = buffer.shift();
        mutex = 1;
        empty += 1;
        steps.push({
          action: 'CONSUME',
          buffer: [...buffer],
          capacity: cap,
          mutex,
          empty,
          full,
          status: 'OK',
          note: `Consumer removed ${removed}. empty=${empty}, full=${full}.`
        });
      }
    }
  }

  return steps;
}

export function simulateReadersWriters(actions) {
  let readCount = 0;
  let rwMutex = 1;
  let mutex = 1;
  const activeReaders = [];
  let activeWriter = null;
  const waitingWriters = [];
  const steps = [];

  steps.push({
    action: 'INIT',
    readCount,
    rwMutex,
    mutex,
    activeReaders: [],
    activeWriter: null,
    waitingWriters: [],
    note: 'Initialized: readCount=0, rw_mutex=1, mutex=1.'
  });

  for (const act of actions) {
    const { type, id } = act;
    if (type === 'READ_START') {
      if (activeWriter) {
        steps.push({
          action: `READ_START(${id})`,
          readCount,
          rwMutex,
          mutex,
          activeReaders: [...activeReaders],
          activeWriter,
          waitingWriters: [...waitingWriters],
          note: `${id} blocked: Writer ${activeWriter} holds rw_mutex.`
        });
      } else {
        readCount += 1;
        if (readCount === 1) rwMutex = 0;
        activeReaders.push(id);
        steps.push({
          action: `READ_START(${id})`,
          readCount,
          rwMutex,
          mutex,
          activeReaders: [...activeReaders],
          activeWriter,
          waitingWriters: [...waitingWriters],
          note: `${id} started reading (readCount=${readCount}, rw_mutex=${rwMutex}).`
        });
      }
    } else if (type === 'READ_END') {
      const idx = activeReaders.indexOf(id);
      if (idx !== -1) {
        activeReaders.splice(idx, 1);
        readCount -= 1;
        if (readCount === 0) rwMutex = 1;
        steps.push({
          action: `READ_END(${id})`,
          readCount,
          rwMutex,
          mutex,
          activeReaders: [...activeReaders],
          activeWriter,
          waitingWriters: [...waitingWriters],
          note: `${id} finished reading (readCount=${readCount}, rw_mutex=${rwMutex}).`
        });
      }
    } else if (type === 'WRITE_START') {
      if (rwMutex === 0 || activeWriter) {
        waitingWriters.push(id);
        steps.push({
          action: `WRITE_START(${id})`,
          readCount,
          rwMutex,
          mutex,
          activeReaders: [...activeReaders],
          activeWriter,
          waitingWriters: [...waitingWriters],
          note: `${id} waiting: rw_mutex=0 (active readers=${readCount}, writer=${activeWriter || 'none'}).`
        });
      } else {
        rwMutex = 0;
        activeWriter = id;
        steps.push({
          action: `WRITE_START(${id})`,
          readCount,
          rwMutex,
          mutex,
          activeReaders: [...activeReaders],
          activeWriter,
          waitingWriters: [...waitingWriters],
          note: `Writer ${id} acquired exclusive rw_mutex and is writing.`
        });
      }
    } else if (type === 'WRITE_END') {
      if (activeWriter === id) {
        activeWriter = null;
        rwMutex = 1;
        steps.push({
          action: `WRITE_END(${id})`,
          readCount,
          rwMutex,
          mutex,
          activeReaders: [...activeReaders],
          activeWriter,
          waitingWriters: [...waitingWriters],
          note: `Writer ${id} released rw_mutex (rw_mutex=1).`
        });
      }
    }
  }

  return steps;
}

export function simulateDiningPhilosophers(strategy = 'asymmetric', rounds = 6) {
  const n = 5;
  const states = Array(n).fill('THINKING');
  const forks = Array(n).fill(null); // null or phil index
  const steps = [];

  const snap = note => {
    steps.push({
      states: [...states],
      forks: [...forks],
      deadlocked: states.every(s => s === 'HUNGRY') && forks.every(f => f !== null),
      note
    });
  };

  snap(`5 Philosophers initialized (${strategy === 'naive' ? 'Naive Left-First' : 'Asymmetric Deadlock-Free'} strategy).`);

  if (strategy === 'naive') {
    for (let i = 0; i < n; i++) {
      states[i] = 'HUNGRY';
      forks[i] = i;
      snap(`P${i} becomes HUNGRY and picks up left Fork ${i}.`);
    }
    snap('DEADLOCK DETECTED: All 5 philosophers hold their left fork and wait forever for their right fork.');
    return steps;
  }

  // Asymmetric: even philosophers pick left then right; odd pick right then left
  for (let r = 0; r < rounds; r++) {
    const p = r % n;
    const left = p;
    const right = (p + 1) % n;
    const first = p % 2 === 0 ? left : right;
    const second = p % 2 === 0 ? right : left;

    states[p] = 'HUNGRY';
    if (forks[first] === null && forks[second] === null) {
      forks[first] = p;
      forks[second] = p;
      states[p] = 'EATING';
      snap(`P${p} acquires Fork ${first} & Fork ${second} and is EATING.`);
      forks[first] = null;
      forks[second] = null;
      states[p] = 'THINKING';
      snap(`P${p} finishes eating, releases Fork ${first} & Fork ${second}, returns to THINKING.`);
    } else {
      snap(`P${p} waits for forks (${first}, ${second}) to become free.`);
    }
  }

  return steps;
}
