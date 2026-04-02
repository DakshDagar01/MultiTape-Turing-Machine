// src/hooks/useMachine.js
import { useState, useCallback, useRef, useEffect } from 'react';
import {
  createMachine,
  parseTransitions,
  step,
  runToHalt,
  PRESETS,
} from '../utils/turingMachine';

const DEFAULT_PRESET = 'palindrome';

export function useMachine() {
  const preset = PRESETS[DEFAULT_PRESET];

  const [config, setConfig] = useState({
    numTapes: preset.numTapes,
    tapeInputs: preset.tapeInputs,
    initialState: preset.initialState,
    haltStates: preset.haltStates ?? ['accept', 'reject', 'done'],
    transitionText: preset.transitionText,
    stmTransitionText: preset.stmTransitionText || '', // ✅ NEW
  });

  const configRef = useRef(config);
  useEffect(() => { configRef.current = config; }, [config]);

  const [machine, setMachine] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeed] = useState(400); 
  const [history, setHistory] = useState([]); 
  const intervalRef = useRef(null);

  const initMachine = useCallback((cfg) => {
    const activeCfg = cfg ?? configRef.current;
    const transitions = parseTransitions(activeCfg.transitionText, activeCfg.numTapes);
    const m = createMachine({
      tapeInputs: activeCfg.tapeInputs,
      transitions,
      initialState: activeCfg.initialState,
      haltStates: activeCfg.haltStates,
      numTapes: activeCfg.numTapes,
    });
    setMachine(m);
    setHistory([]);
    setIsRunning(false);
    clearInterval(intervalRef.current);
  }, []);

  const loadPreset = useCallback((key, allPresets) => {
    const presetSource = allPresets || PRESETS;
    const p = presetSource[key];
    if (!p) return;
    const newCfg = {
      numTapes: p.numTapes,
      tapeInputs: [...p.tapeInputs],
      initialState: p.initialState,
      haltStates: p.haltStates ?? ['accept', 'reject', 'done'],
      transitionText: p.transitionText,
      stmTransitionText: p.stmTransitionText || '', // ✅ NEW
    };
    setConfig(newCfg);
    const transitions = parseTransitions(newCfg.transitionText, newCfg.numTapes);
    const m = createMachine({
      tapeInputs: newCfg.tapeInputs,
      transitions,
      initialState: newCfg.initialState,
      haltStates: newCfg.haltStates,
      numTapes: newCfg.numTapes,
    });
    setMachine(m);
    setHistory([]);
    setIsRunning(false);
    clearInterval(intervalRef.current);
  }, []);

  const stepForward = useCallback(() => {
    setMachine(prev => {
      if (!prev || prev.halted) return prev;
      setHistory(h => [...h, prev]);
      return step(prev);
    });
  }, []);

  const stepBack = useCallback(() => {
    setHistory(h => {
      if (h.length === 0) return h;
      const prev = h[h.length - 1];
      setMachine(prev);
      return h.slice(0, -1);
    });
  }, []);

  const runFull = useCallback(() => {
    setMachine(prev => {
      if (!prev || prev.halted) return prev;
      return runToHalt(prev);
    });
  }, []);

  const toggleRun = useCallback(() => {
    setIsRunning(prev => {
      if (prev) {
        clearInterval(intervalRef.current);
        return false;
      }
      return true;
    });
  }, []);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setMachine(prev => {
          if (!prev || prev.halted) {
            setIsRunning(false);
            clearInterval(intervalRef.current);
            return prev;
          }
          setHistory(h => [...h, prev]);
          return step(prev);
        });
      }, speed);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isRunning, speed]);

  useEffect(() => {
    initMachine();
  }, []);

  return {
    machine, config, setConfig, isRunning, speed, setSpeed, history,
    initMachine, loadPreset, stepForward, stepBack, runFull, toggleRun,
    presets: PRESETS,
  };
}