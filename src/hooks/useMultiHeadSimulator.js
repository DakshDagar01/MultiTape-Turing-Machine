import { useState, useCallback, useEffect } from 'react';

export const useMultiHeadSimulator = (config) => {
  const [cells, setCells] = useState({});
  const [heads, setHeads] = useState([]);
  const [state, setState] = useState('q0');
  const [halted, setHalted] = useState(false);
  const [error, setError] = useState(null);
  const [stepCount, setStepCount] = useState(0);

  const parseTransitions = (text) => {
    const rules = {};
    if (!text) return rules;
    text.split('\n').forEach(line => {
      const parts = line.split('#')[0].trim().split(/\s+/);
      if (parts.length < 5) return; 
      const st = parts[0];
      const n = (parts.length - 2) / 3; 
      if (!Number.isInteger(n)) return;
      
      const reads = parts.slice(1, 1 + n);
      const writes = parts.slice(1 + n, 1 + 2 * n);
      const dirs = parts.slice(1 + 2 * n, 1 + 3 * n);
      const next = parts[parts.length - 1];
      
      rules[`${st}|${reads.join(',')}`] = { writes, dirs, next };
    });
    return rules;
  };

  const initMH = useCallback(() => {
    const newCells = {};
    const initialInput = config.tapeInputs[0] || '';
    for (let i = 0; i < initialInput.length; i++) {
      newCells[i] = initialInput[i];
    }
    
    const newHeads = [];
    for(let i = 0; i < config.numTapes; i++) {
      if (i === 1 && initialInput.length > 0) {
        newHeads.push(initialInput.length - 1); 
      } else {
        newHeads.push(0); 
      }
    }

    setCells(newCells);
    setHeads(newHeads);
    setState(config.initialState || 'q0');
    setHalted(false);
    setError(null);
    setStepCount(0);
  }, [config]);

  useEffect(() => { initMH(); }, [initMH]);

  const stepMH = useCallback(() => {
    if (halted) return;

    const rules = parseTransitions(config.mhTransitionText || config.transitionText);
    const currentReads = heads.map(pos => cells[pos] || 'B');
    const key = `${state}|${currentReads.join(',')}`;
    const rule = rules[key];

    if (!rule) {
      if (config.haltStates.includes(state)) {
        setHalted(true);
      } else {
        setError(`No rule for ${key}`);
        setHalted(true);
      }
      return;
    }

    const newCells = { ...cells };
    rule.writes.forEach((sym, idx) => { newCells[heads[idx]] = sym; });

    const newHeads = heads.map((pos, idx) => {
      if (rule.dirs[idx] === 'R') return pos + 1;
      if (rule.dirs[idx] === 'L') return pos - 1;
      return pos; 
    });

    setCells(newCells);
    setHeads(newHeads);
    setState(rule.next);
    setStepCount(c => c + 1);

    if (config.haltStates.includes(rule.next)) setHalted(true);
  }, [cells, heads, state, halted, config]);

  // ✅ NEW: Synchronous fast-forward function for the "Finish" button
  const runMHFull = useCallback(() => {
    if (halted) return;
    const rules = parseTransitions(config.mhTransitionText || config.transitionText);
    
    let currCells = { ...cells };
    let currHeads = [...heads];
    let currState = state;
    let currStep = stepCount;
    let currHalted = halted;
    let currError = error;
    let safeLimit = 10000; // Prevent infinite loops

    while (!currHalted && safeLimit > 0) {
      safeLimit--;
      const currentReads = currHeads.map(pos => currCells[pos] || 'B');
      const key = `${currState}|${currentReads.join(',')}`;
      const rule = rules[key];

      if (!rule) {
        if (!config.haltStates.includes(currState)) {
           currError = `No rule for ${key}`;
        }
        currHalted = true;
        break;
      }

      rule.writes.forEach((sym, idx) => { currCells[currHeads[idx]] = sym; });
      currHeads = currHeads.map((pos, idx) => {
        if (rule.dirs[idx] === 'R') return pos + 1;
        if (rule.dirs[idx] === 'L') return pos - 1;
        return pos;
      });

      currState = rule.next;
      currStep++;

      if (config.haltStates.includes(currState)) currHalted = true;
    }

    setCells(currCells);
    setHeads(currHeads);
    setState(currState);
    setStepCount(currStep);
    setHalted(currHalted);
    setError(currError);
  }, [cells, heads, state, halted, stepCount, config]);

  return { cells, heads, state, halted, error, stepCount, initMH, stepMH, runMHFull };
};