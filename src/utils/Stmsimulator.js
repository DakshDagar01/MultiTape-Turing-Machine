// src/utils/stmSimulator.js
// Single-Tape Turing Machine simulator for comparison against the MTM.
// Provides known STM implementations of palindrome and copy that are provably
// O(n²) so users can watch the step counter diverge.

export const BLANK = 'B';

export function stmCreateTape(input = '') {
  const cells = {};
  for (let i = 0; i < input.length; i++) {
    if (input[i] !== BLANK) cells[i] = input[i];
  }
  return { cells, head: 0, headTrail: [], totalHeadDistance: 0 };
}

export function stmReadSymbol(tape) {
  return tape.cells[tape.head] ?? BLANK;
}

export function stmStep(machine) {
  const { tape, state, transitions, haltStates } = machine;
  if (haltStates.includes(state)) return { ...machine, halted: true };

  const sym = stmReadSymbol(tape);
  const key = `${state}|${sym}`;
  const tr = transitions[key];
  if (!tr) return { ...machine, halted: true, error: `No transition: ${key}` };

  const newCells = { ...tape.cells };
  if (tr.write === BLANK) delete newCells[tape.head];
  else newCells[tape.head] = tr.write;

  const dirs = { L: -1, R: 1, S: 0 };
  const newHead = tape.head + (dirs[tr.dir] ?? 0);
  const dist = Math.abs(newHead - tape.head);

  const newTrail = [...tape.headTrail, tape.head].slice(-200); // keep last 200 positions

  const newTape = {
    cells: newCells,
    head: newHead,
    headTrail: newTrail,
    totalHeadDistance: tape.totalHeadDistance + dist,
  };

  return {
    ...machine,
    tape: newTape,
    state: tr.nextState,
    stepCount: machine.stepCount + 1,
    lastTransition: { key, ...tr },
    halted: haltStates.includes(tr.nextState),
    error: null,
  };
}

export function stmRunToHalt(machine, maxSteps = 100000) {
  let cur = machine;
  while (!cur.halted && cur.stepCount < maxSteps) cur = stmStep(cur);
  return cur;
}

export function stmCreateMachine({ input, transitions, initialState, haltStates }) {
  return {
    tape: stmCreateTape(input),
    state: initialState,
    transitions,
    haltStates,
    stepCount: 0,
    halted: false,
    lastTransition: null,
    error: null,
  };
}

// ── Known O(n²) STM implementations ──────────────────────────────────────

// STM Palindrome: O(n²) — classic zigzag implementation.
// Read leftmost unread char, mark it X. Scan right to rightmost unread char.
// Compare. If match, mark Y. Rewind. Repeat.
export const STM_PALINDROME_TRANSITIONS = (() => {
  const t = {};
  const add = (s, r, w, d, n) => { t[`${s}|${r}`] = { write: w, dir: d, nextState: n }; };

  // q0: find leftmost unmarked char, mark it, remember what it was
  add('q0', 'a', 'X', 'R', 'seek_a');
  add('q0', 'b', 'X', 'R', 'seek_b');
  add('q0', 'Y', 'Y', 'S', 'accept'); 
  add('q0', BLANK, BLANK, 'S', 'accept');

  // seek_a: scan right to find rightmost unmatched char
  add('seek_a', 'a', 'a', 'R', 'seek_a');
  add('seek_a', 'b', 'b', 'R', 'seek_a');
  add('seek_a', 'Y', 'Y', 'L', 'match_a'); // bounce left off already-matched end
  add('seek_a', BLANK, BLANK, 'L', 'match_a'); // bounce left off end of tape

  // seek_b: scan right to find rightmost unmatched char
  add('seek_b', 'a', 'a', 'R', 'seek_b');
  add('seek_b', 'b', 'b', 'R', 'seek_b');
  add('seek_b', 'Y', 'Y', 'L', 'match_b'); // bounce left off already-matched end
  add('seek_b', BLANK, BLANK, 'L', 'match_b'); // bounce left off end of tape

  // match_a: we're on rightmost unmatched char, expecting 'a'
  add('match_a', 'a', 'Y', 'L', 'rewind');
  add('match_a', 'X', 'X', 'S', 'accept'); // odd-length center collision
  add('match_a', 'b', 'b', 'S', 'reject');
  add('match_a', BLANK, BLANK, 'S', 'reject');
  add('match_a', 'Y', 'Y', 'S', 'reject');

  // match_b: we're on rightmost unmatched char, expecting 'b'
  add('match_b', 'b', 'Y', 'L', 'rewind');
  add('match_b', 'X', 'X', 'S', 'accept'); // odd-length center collision
  add('match_b', 'a', 'a', 'S', 'reject');
  add('match_b', BLANK, BLANK, 'S', 'reject');
  add('match_b', 'Y', 'Y', 'S', 'reject');

  // rewind: go back left to start
  add('rewind', 'a', 'a', 'L', 'rewind');
  add('rewind', 'b', 'b', 'L', 'rewind');
  add('rewind', 'X', 'X', 'R', 'q0'); // hit left boundary, move right to next char

  return t;
})();

// STM String Copy: O(n²) — must shuttle back and forth to copy each character.
// For each char in source: mark it X, scan to end of dest, write char, scan back, repeat.
export const STM_COPY_TRANSITIONS = (() => {
  const t = {};
  const add = (s, r, w, d, n) => { t[`${s}|${r}`] = { write: w, dir: d, nextState: n }; };
  const chars = 'abcdefghijklmnopqrstuvwxyz'.split('');

  // q0: find next unmarked char in source
  for (const c of chars) {
    add('q0', c, 'X', 'R', `carry_${c}`); // mark source char, carry it right
  }
  add('q0', 'X', 'X', 'R', 'q0');       // skip already-copied source chars
  add('q0', '#', '#', 'R', 'done_chk'); // hit separator, check dest
  add('q0', BLANK, BLANK, 'S', 'accept'); // nothing to copy

  // carry_c: scan right past source, past separator, past already-written dest, write c
  for (const c of chars) {
    const st = `carry_${c}`;
    for (const c2 of chars) add(st, c2, c2, 'R', st); // skip source chars
    add(st, 'X', 'X', 'R', st);                       // skip marked source
    add(st, '#', '#', 'R', `write_${c}`);              // hit separator
  }

  // write_c: scan past already-written dest chars, then write c
  for (const c of chars) {
    const st = `write_${c}`;
    for (const c2 of chars) add(st, c2, c2, 'R', st); // skip written dest
    add(st, BLANK, c, 'L', 'go_back');                 // write c at end of dest
  }

  // go_back: return to beginning of source
  add('go_back', '#', '#', 'L', 'go_back');
  for (const c of chars) add('go_back', c, c, 'L', 'go_back');
  add('go_back', 'X', 'X', 'L', 'go_back');
  add('go_back', BLANK, BLANK, 'R', 'q0');

  // done_chk: source exhausted, accept
  add('done_chk', BLANK, BLANK, 'S', 'accept');
  for (const c of chars) add('done_chk', c, c, 'R', 'done_chk');

  return t;
})();

// Complexity benchmarking: run both machines on increasing input sizes,
// record (n, stmSteps, mtmSteps) for each size.
export function benchmarkComplexity(inputSizes, stmFactory, mtmFactory) {
  return inputSizes.map(n => {
    const stm = stmRunToHalt(stmFactory(n));
    const mtm = mtmFactory(n);
    return { n, stmSteps: stm.stepCount, mtmSteps: mtm.stepCount };
  });
}