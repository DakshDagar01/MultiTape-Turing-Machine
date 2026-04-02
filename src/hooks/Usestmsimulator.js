// src/hooks/useStmSimulator.js
import { useState, useCallback, useRef, useEffect } from 'react';
import {
  stmCreateMachine, stmStep, stmRunToHalt,
  STM_PALINDROME_TRANSITIONS, STM_COPY_TRANSITIONS,
} from '../utils/Stmsimulator';
import { runToHalt, parseTransitions, createMachine } from '../utils/turingMachine';

function getStmConfig(presetKey, mtmConfig) {
  const input = mtmConfig.tapeInputs[0] || '';
  
  if (presetKey === 'palindrome') {
    return { input, transitions: STM_PALINDROME_TRANSITIONS, initialState: 'q0',
      haltStates: ['accept', 'reject'], description: 'STM Palindrome: O(n²) — zigzags end-to-end for each character' };
  }
  if (presetKey === 'copy') {
    return { input: input + '#', transitions: STM_COPY_TRANSITIONS, initialState: 'q0',
      haltStates: ['accept'], description: 'STM Copy: O(n²) — shuttles back and forth for each character' };
  }

  // ✅ FIXED: Parse custom STM transitions and map them to the correct format
  if (mtmConfig.stmTransitionText && mtmConfig.stmTransitionText.trim() !== '') {
    const rawParsed = parseTransitions(mtmConfig.stmTransitionText, 1);
    
    // Convert MTM arrays (writes:['X'], dirs:['R']) to STM singletons (write:'X', dir:'R')
    const stmFormattedTransitions = {};
    for (const key in rawParsed) {
      stmFormattedTransitions[key] = {
        write: rawParsed[key].writes[0],
        dir: rawParsed[key].dirs[0],
        nextState: rawParsed[key].nextState
      };
    }

    return { 
      input, 
      transitions: stmFormattedTransitions, 
      initialState: mtmConfig.initialState, 
      haltStates: mtmConfig.haltStates,
      description: 'Custom Single-Tape Implementation' 
    };
  }
  
  return null;
}

// ✅ UPDATED: Pass fallback to ensure custom presets get valid benchmark inputs
function buildBenchmarkInput(presetKey, n, fallback = '1') {
  if (presetKey === 'palindrome') {
    const half = 'ab'.repeat(Math.ceil(n / 2)).slice(0, n);
    return half + [...half].reverse().join('');
  }
  if (presetKey === 'copy') return 'a'.repeat(n);
  // For custom presets, just repeat their default input to scale up for the chart
  return fallback ? fallback.repeat(Math.ceil(n / fallback.length)).slice(0, n) : '1'.repeat(n);
}

export function useStmSimulator(presetKey, mtmConfig) {
  const [stm, setStm] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [benchmarkData, setBenchmarkData] = useState([]);
  const [isBenchmarking, setIsBenchmarking] = useState(false);
  const intervalRef = useRef(null);

  const stmConfig = getStmConfig(presetKey, mtmConfig);
  const isSupported = !!stmConfig;

  const initStm = useCallback(() => {
    if (!stmConfig) { setStm(null); return; }
    setStm(stmCreateMachine(stmConfig));
    setIsRunning(false);
    clearInterval(intervalRef.current);
  }, [stmConfig?.input, presetKey, mtmConfig.stmTransitionText]); // ✅ Added stm text as dependency

  const stepStm = useCallback(() => {
    setStm(prev => prev && !prev.halted ? stmStep(prev) : prev);
  }, []);

  const runStmFull = useCallback(() => {
    setStm(prev => prev ? stmRunToHalt(prev) : prev);
  }, []);

  const toggleStmRun = useCallback(() => {
    setIsRunning(prev => !prev);
  }, []);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setStm(prev => {
          if (!prev || prev.halted) { setIsRunning(false); return prev; }
          return stmStep(prev);
        });
      }, 120);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isRunning]);

  // Benchmark across n = 2..20
  const runBenchmark = useCallback(() => {
    if (!presetKey) return;
    setIsBenchmarking(true);
    setTimeout(() => {
      const sizes = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20];
      const results = [];
      for (const n of sizes) {
        const input = buildBenchmarkInput(presetKey, n, mtmConfig.tapeInputs[0]); // ✅ Pass fallback
        const stmCfg = getStmConfig(presetKey, { ...mtmConfig, tapeInputs: [input] });
        if (!stmCfg) continue;
        const stmResult = stmRunToHalt(stmCreateMachine(stmCfg), 1000000);
        const mtmTrs = parseTransitions(mtmConfig.transitionText, mtmConfig.numTapes);
        const mtmInputs = [input, ...Array(mtmConfig.numTapes - 1).fill('')];
        const mtmMach = createMachine({ tapeInputs: mtmInputs, transitions: mtmTrs, initialState: mtmConfig.initialState, haltStates: mtmConfig.haltStates });
        const mtmResult = runToHalt(mtmMach, 1000000);
        results.push({
          n: input.length,
          stmSteps: stmResult.stepCount,
          mtmSteps: mtmResult.stepCount,
          stmDist: stmResult.tape?.totalHeadDistance ?? 0,
          mtmDist: mtmResult.tapes?.[0]?.history?.length ?? 0,
        });
      }
      setBenchmarkData(results);
      setIsBenchmarking(false);
    }, 10);
  }, [presetKey, mtmConfig]);

  useEffect(() => {
    initStm();
    setBenchmarkData([]);
  }, [presetKey, mtmConfig?.tapeInputs?.[0], mtmConfig.stmTransitionText]);

  return { stm, isRunning, isSupported, stmConfig, initStm, stepStm, runStmFull, toggleStmRun, benchmarkData, runBenchmark, isBenchmarking };
}