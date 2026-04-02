// src/utils/turingMachine.js
export const BLANK = 'B';
export const DIRECTIONS = { L: -1, R: 1, S: 0 };

export function createTape(input = '', id = 0) {
  const cells = {};
  for (let i = 0; i < input.length; i++) {
    if (input[i] !== 'B') cells[i] = input[i];
  }
  return { id, cells, head: 0, history: [], totalHeadDistance: 0 };
}
export function readSymbol(tape) { return tape.cells[tape.head] ?? BLANK; }
export function writeSymbol(tape, symbol) {
  const c = { ...tape.cells };
  if (symbol === BLANK) delete c[tape.head]; else c[tape.head] = symbol;
  return { ...tape, cells: c };
}
export function moveHead(tape, dir) {
  const newHead = tape.head + DIRECTIONS[dir];
  const dist = Math.abs(newHead - tape.head);
  return { ...tape, head: newHead, totalHeadDistance: (tape.totalHeadDistance ?? 0) + dist };
}

export function parseTransitions(text, numTapes) {
  const transitions = {};
  for (const line of text.split('\n')) {
    const l = line.trim();
    if (!l || l.startsWith('#')) continue;
    const p = l.split(/\s+/);
    if (p.length !== 3 * numTapes + 2) continue;
    let i = 0;
    const state = p[i++];
    const reads  = p.slice(i, i + numTapes); i += numTapes;
    const writes = p.slice(i, i + numTapes); i += numTapes;
    const dirs   = p.slice(i, i + numTapes); i += numTapes;
    transitions[`${state}|${reads.join(',')}`] = { writes, dirs, nextState: p[i] };
  }
  return transitions;
}

export function getTransitionKey(state, tapes) {
  return `${state}|${tapes.map(t => readSymbol(t)).join(',')}`;
}

export function step(machine) {
  const { tapes, state, transitions, haltStates } = machine;
  if (haltStates.includes(state)) return { ...machine, halted: true };
  const key = getTransitionKey(state, tapes);
  const tr = transitions[key];
  if (!tr) return { ...machine, halted: true, error: `No transition: ${key}` };
  const newTapes = tapes.map((tape, i) => {
    let t = writeSymbol(tape, tr.writes[i]);
    t = moveHead(t, tr.dirs[i]);
    return { ...t, history: [...t.history, { step: machine.stepCount, head: tape.head, read: readSymbol(tape), wrote: tr.writes[i], dir: tr.dirs[i] }] };
  });
  return { ...machine, tapes: newTapes, state: tr.nextState, stepCount: machine.stepCount + 1, lastTransition: { key, ...tr }, halted: haltStates.includes(tr.nextState), error: null };
}

export function runToHalt(machine, maxSteps = 50000) {
  let cur = machine;
  while (!cur.halted && cur.stepCount < maxSteps) cur = step(cur);
  return cur;
}

export function createMachine({ tapeInputs, transitions, initialState, haltStates }) {
  return { tapes: tapeInputs.map((inp, i) => createTape(inp, i)), state: initialState, transitions, haltStates, stepCount: 0, halted: false, lastTransition: null, error: null };
}

// ─── PRESETS ──────────────────────────────────────────────────────────────

export const PRESETS = {
  palindrome: {
    name: 'Palindrome Checker',
    description: 'Checks if input over {a,b} is a palindrome. Best for MTM vs STM comparison.',
    numTapes: 2, tapeInputs: ['abba', ''], initialState: 'q0', haltStates: ['accept', 'reject'],
    transitionText:
`q0 a B a a R R q0
q0 b B b b R R q0
q0 B B B B L L q1
q1 B B B B S S accept
q1 a a a a L S q1
q1 a b a b L S q1
q1 b a b a L S q1
q1 b b b b L S q1
q1 B a B a R S q2
q1 B b B b R S q2
q2 a a a a R L q2
q2 b b b b R L q2
q2 B a B a S S accept
q2 B b B b S S accept
q2 B B B B S S accept
q2 a b a b S S reject
q2 b a b a S S reject
q2 a B a B S S reject
q2 b B b B S S reject`,
  },
  copy: {
    name: 'String Copy',
    description: 'Copies any string from Tape 1 to Tape 2 in one parallel pass.',
    numTapes: 2, tapeInputs: ['hello', ''], initialState: 'q0', haltStates: ['done'],
    transitionText:
`q0 a B a a R R q0
q0 b B b b R R q0
q0 c B c c R R q0
q0 d B d d R R q0
q0 e B e e R R q0
q0 f B f f R R q0
q0 g B g g R R q0
q0 h B h h R R q0
q0 i B i i R R q0
q0 j B j j R R q0
q0 k B k k R R q0
q0 l B l l R R q0
q0 m B m m R R q0
q0 n B n n R R q0
q0 o B o o R R q0
q0 p B p p R R q0
q0 r B r r R R q0
q0 s B s s R R q0
q0 t B t t R R q0
q0 u B u u R R q0
q0 v B v v R R q0
q0 w B w w R R q0
q0 x B x x R R q0
q0 y B y y R R q0
q0 z B z z R R q0
q0 B B B B S S done`,
  },
  addition: {
    name: 'Unary Addition',
    description: 'Adds two unary numbers. Tape 1 = m ones, Tape 2 = n ones. Result on Tape 1.',
    numTapes: 2, tapeInputs: ['111', '11'], initialState: 'q0', haltStates: ['done'],
    transitionText:
`q0 1 1 1 1 R S q0
q0 1 B 1 B R S q0
q0 B 1 1 B R R q1
q0 B B B B S S done
q1 B 1 1 B R R q1
q1 B B B B S S done`,
  },
  copy1s: {
    name: 'Copy 1s (Double)',
    description: 'Doubles a unary number. Tape 1 holds 1^n; result is 1^(2n) on Tape 1.',
    numTapes: 2, tapeInputs: ['111', ''], initialState: 'q0', haltStates: ['done'],
    transitionText:
`q0 1 B 1 1 R R q0
q0 B B B B S L q1
q1 B 1 B 1 S L q1
q1 B B B B S R q2
q2 B 1 1 B R R q2
q2 B B B B S S done`,
  },
  unaryMult: {
    name: 'Unary Multiplication',
    description: 'Multiplies two unary numbers. T1=1^m, T2=1^n. Result 1^(m×n) on T3.',
    numTapes: 3, tapeInputs: ['111', '11', ''], initialState: 'q0', haltStates: ['done'],
    transitionText:
`q0 1 1 B X 1 B S S S q1
q0 1 B B X B B S S S done
q0 X 1 B X 1 B R S S q0
q0 X B B X B B R S S q0
q0 B 1 B B 1 B S S S done
q0 B B B B B B S S S done
q1 X 1 B X 1 B S L S q1
q1 X B B X B B S R S q2
q2 X 1 B X 1 1 S R R q2
q2 X B B X B B S L S q3
q3 X 1 B X 1 B S L S q3
q3 X B B X B B R R S q0`,
  },
  increment: {
    name: 'Binary Increment',
    description: 'Increments a binary number. Scans to rightmost bit then carries left.',
    numTapes: 1, tapeInputs: ['1011'], initialState: 'q0', haltStates: ['done'],
    transitionText:
`q0 0 0 R q0
q0 1 1 R q0
q0 B B L q1
q1 1 0 L q1
q1 0 1 S done
q1 B 1 S done`,
  },
  div3binary: {
    name: 'Divisible by 3 (binary)',
    description: 'Accepts binary numbers divisible by 3. Remainder states q0/q1/q2.',
    numTapes: 1, tapeInputs: ['1001'], initialState: 'q0', haltStates: ['accept', 'reject'],
    transitionText:
`q0 0 0 R q0
q0 1 1 R q1
q0 B B S accept
q1 0 0 R q2
q1 1 1 R q0
q1 B B S reject
q2 0 0 R q1
q2 1 1 R q2
q2 B B S reject`,
  },
  div3decimal: {
    name: 'Divisible by 3 (base 10)',
    description: 'Accepts decimal digit strings divisible by 3 via sum-of-digits rule.',
    numTapes: 1, tapeInputs: ['123'], initialState: 'q0', haltStates: ['accept', 'reject'],
    transitionText:
`q0 0 0 R q0
q0 1 1 R q1
q0 2 2 R q2
q0 3 3 R q0
q0 4 4 R q1
q0 5 5 R q2
q0 6 6 R q0
q0 7 7 R q1
q0 8 8 R q2
q0 9 9 R q0
q0 B B S accept
q1 0 0 R q1
q1 1 1 R q2
q1 2 2 R q0
q1 3 3 R q1
q1 4 4 R q2
q1 5 5 R q0
q1 6 6 R q1
q1 7 7 R q2
q1 8 8 R q0
q1 9 9 R q1
q1 B B S reject
q2 0 0 R q2
q2 1 1 R q0
q2 2 2 R q1
q2 3 3 R q2
q2 4 4 R q0
q2 5 5 R q1
q2 6 6 R q2
q2 7 7 R q0
q2 8 8 R q1
q2 9 9 R q2
q2 B B S reject`,
  },
  powersOfTwo: {
    name: 'Powers of Two',
    description: 'Accepts 1^n iff n is a power of 2. Repeatedly halves the count.',
    numTapes: 2, tapeInputs: ['1111', ''], initialState: 'q0', haltStates: ['accept', 'reject'],
    transitionText:
`q0 1 B 1 B L S q0
q0 B B B B R S q1
q1 B B B B S S reject
q1 1 B 1 B R S q2
q2 B B B B L S q3
q2 1 B 1 B L S q4
q3 1 B 1 B L S q3
q3 B B B B S S accept
q4 1 B 1 B L S q4
q4 B B B B R R q5
q5 1 B B 1 R R q6
q5 B B B B S L q7
q6 1 B B B R S q5
q6 B B B B S S reject
q7 B 1 B 1 S L q7
q7 B B B B S R q8
q8 B 1 1 B R R q8
q8 B B B B L S q9
q9 1 B 1 B L S q9
q9 B B B B R S q1`,
  },
  equalStrings: {
    name: 'Equal Strings',
    description: 'Accepts if Tape 1 and Tape 2 contain identical strings.',
    numTapes: 2, tapeInputs: ['hello', 'hello'], initialState: 'q0', haltStates: ['accept', 'reject'],
    transitionText:
`q0 a a a a R R q0
q0 b b b b R R q0
q0 c c c c R R q0
q0 d d d d R R q0
q0 e e e e R R q0
q0 h h h h R R q0
q0 i i i i R R q0
q0 l l l l R R q0
q0 m m m m R R q0
q0 n n n n R R q0
q0 o o o o R R q0
q0 r r r r R R q0
q0 s s s s R R q0
q0 t t t t R R q0
q0 u u u u R R q0
q0 w w w w R R q0
q0 B B B B S S accept
q0 a B a B S S reject
q0 B a B a S S reject
q0 b B b B S S reject
q0 B b B b S S reject
q0 a b a b S S reject
q0 b a b a S S reject`,
  },
  threeEqual: {
    name: 'Three Equal Lengths',
    description: 'Accepts if |T1|=|T2|=|T3|. All three heads advance in lockstep.',
    numTapes: 3, tapeInputs: ['aaa', 'bbb', 'ccc'], initialState: 'q0', haltStates: ['accept', 'reject'],
    transitionText:
`q0 a a a a a a R R R q0
q0 a a b a a b R R R q0
q0 a b a a b a R R R q0
q0 a b b a b b R R R q0
q0 b a a b a a R R R q0
q0 b a b b a b R R R q0
q0 b b a b b a R R R q0
q0 b b b b b b R R R q0
q0 a c a a c a R R R q0
q0 a a c a a c R R R q0
q0 a b c a b c R R R q0
q0 a c b a c b R R R q0
q0 a c c a c c R R R q0
q0 b a c b a c R R R q0
q0 b b c b b c R R R q0
q0 b c a b c a R R R q0
q0 b c b b c b R R R q0
q0 b c c b c c R R R q0
q0 c a a c a a R R R q0
q0 c a b c a b R R R q0
q0 c a c c a c R R R q0
q0 c b a c b a R R R q0
q0 c b b c b b R R R q0
q0 c b c c b c R R R q0
q0 c c a c c a R R R q0
q0 c c b c c b R R R q0
q0 c c c c c c R R R q0
q0 B B B B B B S S S accept
q0 a B B a B B S S S reject
q0 B a B B a B S S S reject
q0 B B a B B a S S S reject
q0 a a B a a B S S S reject
q0 a B a a B a S S S reject
q0 B a a B a a S S S reject
q0 b B B b B B S S S reject
q0 B b B B b B S S S reject
q0 B B b B B b S S S reject`,
  },
  multLengths: {
    name: 'Multiplied Lengths',
    description: 'Accepts if |T1|×|T2|=|T3|. T1=a^m, T2=b^n, T3=c^k.',
    numTapes: 3, tapeInputs: ['aaa', 'bbbb', 'cccccccccccc'], initialState: 'q0', haltStates: ['accept', 'reject'],
    transitionText:
`q0 a b c X b c S L S q1
q0 a b B X b B S L S q1
q0 a B c X B c S L S q1
q0 a B B X B B S L S q1
q0 X b c X b c R S S q0
q0 X b B X b B R S S q0
q0 X B c X B c R S S q0
q0 X B B X B B R S S q0
q0 B B B B B B S S S accept
q0 B B c B B c S S S reject
q0 B b c B b c S S S reject
q0 B b B B b B S S S accept
q1 X B c X B c S R S q2
q1 X B B X B B S R S q2
q1 X b c X b c S L S q1
q1 X b B X b B S L S q1
q2 X b c X b B S R R q2
q2 X b B X b B S S S reject
q2 X B c X B c R S S q0
q2 X B B X B B R S S q0`,
  },
  binaryAdd: {
    name: 'Binary Addition',
    description: 'Adds two binary numbers. T1=a, T2=b (MSB first). Sum written to T1.',
    numTapes: 2, tapeInputs: ['1011', '0110'], initialState: 'q0', haltStates: ['done'],
    transitionText:
`q0 0 0 0 0 R R q0
q0 1 0 1 0 R R q0
q0 0 1 0 1 R R q0
q0 1 1 1 1 R R q0
q0 B 0 B 0 S R q0
q0 B 1 B 1 S R q0
q0 0 B 0 B R S q0
q0 1 B 1 B R S q0
q0 B B B B L L q1
q1 0 0 0 0 L L q1
q1 0 1 1 0 L L q1
q1 1 0 1 0 L L q1
q1 1 1 0 0 L L q2
q1 0 B 0 B L S q1
q1 1 B 1 B L S q1
q1 B 0 0 0 L L q1
q1 B 1 1 0 L L q1
q1 B B B B S S done
q2 0 0 1 0 L L q1
q2 0 1 0 0 L L q2
q2 1 0 0 0 L L q2
q2 1 1 1 0 L L q2
q2 0 B 1 B L S q1
q2 1 B 0 B L S q2
q2 B 0 1 0 L L q1
q2 B 1 0 0 L L q2
q2 B B 1 B S S done`,
  },
};