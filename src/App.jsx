// src/App.jsx
import React, { useState, useCallback, useEffect } from 'react';
import './styles/globals.css';
import { useMachine }       from './hooks/useMachine.js';
import { useStmSimulator }  from './hooks/Usestmsimulator.js';
import { useMultiHeadSimulator } from './hooks/useMultiHeadSimulator.js';
import { getTransitionKey, PRESETS } from './utils/turingMachine.js';
import TapeDisplay     from './components/TapeDisplay.jsx';
import MultiHeadTape   from './components/MultiHeadTape.jsx';
import ControlPanel    from './components/ControlPanel.jsx';
import TransitionTable from './components/TransitionTable.jsx';
import StateGraph      from './components/StateGraph.jsx';
import StepLog         from './components/StepLog.jsx';
import StatusBar       from './components/StatusBar.jsx';
import BattleView      from './components/BattleView.jsx';
import TopBar          from './components/TopBar.jsx';
import NewProblemModal from './components/NewProblemModal.jsx';

// ── Transition editor (lives in right Settings tab) ────────────────────────
function TransitionEditor({ config, setConfig, onApply }) {
  const setN = n => {
    const num = Math.min(4, Math.max(1, n));
    setConfig({ ...config, numTapes: num,
      tapeInputs: Array.from({ length: num }, (_, i) => config.tapeInputs[i] ?? '') });
  };

  return (
    <div className="te">
      {/* Machine meta */}
      <div className="te-row">
        <div className="te-field">
          <label className="te-lbl">Tapes / Heads</label>
          <div className="te-stepper">
            <button onClick={() => setN(config.numTapes - 1)}>−</button>
            <span>{config.numTapes}</span>
            <button onClick={() => setN(config.numTapes + 1)}>+</button>
          </div>
        </div>
        <div className="te-field te-field-grow">
          <label className="te-lbl">Initial state</label>
          <input className="te-inp" value={config.initialState}
            onChange={e => setConfig({ ...config, initialState: e.target.value })} placeholder="q0" />
        </div>
        <div className="te-field te-field-grow">
          <label className="te-lbl">Halt states</label>
          <input className="te-inp" value={config.haltStates.join(',')}
            onChange={e => setConfig({ ...config, haltStates: e.target.value.split(',').map(s => s.trim()) })}
            placeholder="accept,reject,done" />
        </div>
      </div>

      {/* MTM Transition text */}
      <div className="te-tx-wrap">
        <div className="te-tx-hdr">
          <span className="te-tx-title">MTM Transitions</span>
          <span className="te-tx-hint">state r₁..rₙ w₁..wₙ d₁..dₙ next</span>
        </div>
        <textarea className="te-txta"
          value={config.transitionText}
          onChange={e => setConfig({ ...config, transitionText: e.target.value })}
          spellCheck={false}
          placeholder={'# comment\nq0 a B a a R R q1'} />
      </div>

      {/* Multi-Head Transition text */}
      <div className="te-tx-wrap">
        <div className="te-tx-hdr">
          <span className="te-tx-title">Multi-Head Transitions</span>
        </div>
        <textarea className="te-txta"
          value={config.mhTransitionText || ''}
          onChange={e => setConfig({ ...config, mhTransitionText: e.target.value })}
          spellCheck={false}
          placeholder={'# Multi-Head logic (e.g., Palindrome H1 & H2)'} />
      </div>

      {/* STM Transition text for side panel */}
      <div className="te-tx-wrap">
        <div className="te-tx-hdr">
          <span className="te-tx-title">STM Transitions (Optional)</span>
        </div>
        <textarea className="te-txta"
          value={config.stmTransitionText || ''}
          onChange={e => setConfig({ ...config, stmTransitionText: e.target.value })}
          spellCheck={false}
          placeholder={'# Single-Tape logic to race in comparison mode'} />
      </div>

      <button className="te-apply" onClick={onApply}>↺ Apply & Reset Machine</button>

      <style>{`
        .te { display:flex; flex-direction:column; height:100%; padding:10px; gap:8px; overflow:hidden; }
        .te-row { display:flex; gap:8px; flex-wrap:wrap; flex-shrink:0; }
        .te-field { display:flex; flex-direction:column; gap:3px; }
        .te-field-grow { flex:1; min-width:90px; }
        .te-lbl { font-size:10px; font-weight:600; color:var(--text-lo); }
        .te-stepper { display:flex; align-items:center; height:28px; }
        .te-stepper button { width:24px; height:100%; background:var(--bg-row); border:1px solid var(--border-hi); color:var(--text-hi); font-size:13px; cursor:pointer; transition:background .12s; }
        .te-stepper button:first-child { border-radius:4px 0 0 4px; }
        .te-stepper button:last-child  { border-radius:0 4px 4px 0; }
        .te-stepper button:hover { background:var(--bg-card); }
        .te-stepper span { width:30px; height:100%; display:flex; align-items:center; justify-content:center; background:var(--bg-input); border:1px solid var(--border-hi); border-left:none; border-right:none; font-family:var(--font-mono); font-size:13px; font-weight:700; color:var(--accent); }
        .te-inp { height:28px; padding:0 8px; background:var(--bg-input); border:1px solid var(--border); color:var(--text-hi); border-radius:4px; font-family:var(--font-mono); font-size:11px; outline:none; transition:border-color .13s; }
        .te-inp:focus { border-color:var(--accent); }
        .te-tx-wrap { display:flex; flex-direction:column; flex:1; min-height:0; gap:4px; }
        .te-tx-hdr { display:flex; align-items:baseline; justify-content: space-between; gap:8px; flex-shrink:0; }
        .te-tx-title { font-size:10px; font-weight:600; color:var(--text-lo); }
        .te-tx-hint { font-size:9.5px; color:var(--text-dim); font-family:var(--font-mono); }
        .te-txta { flex:1; min-height:0; background:var(--bg-input); border:1px solid var(--border); color:var(--text-hi); border-radius:4px; padding:8px; font-family:var(--font-mono); font-size:11px; line-height:1.7; outline:none; resize:none; transition:border-color .13s; }
        .te-txta:focus { border-color:var(--accent); }
        .te-apply { flex-shrink:0; padding:8px; background:rgba(94,234,212,.08); border:1px solid rgba(94,234,212,.3); color:var(--accent); border-radius:5px; font-family:var(--font-ui); font-size:12px; font-weight:600; cursor:pointer; transition:all .15s; }
        .te-apply:hover { background:rgba(94,234,212,.15); border-color:var(--accent); }
      `}</style>
    </div>
  );
}

// ── STM state diagram label ────────────────────────────────────────────────
function StmStateDiagram({ stmConfig, stm }) {
  if (!stmConfig) return null;
  const stmTransText = Object.entries(stmConfig.transitions ?? {}).map(([key, val]) => {
    const [st, sym] = key.split('|');
    return `${st} ${sym} ${val.write} ${val.dir} ${val.nextState}`;
  }).join('\n');

  return (
    <div className="stm-diag">
      <div className="stm-diag-hdr">
        <span className="stm-diag-title">STM State Diagram</span>
        <span className="stm-diag-badge">single tape</span>
        {stm && <span className="stm-diag-state">{stm.state}</span>}
      </div>
      <StateGraph
        transitionText={stmTransText}
        numTapes={1}
        currentState={stm?.state}
        lastTransitionKey={stm?.lastTransition ? `${stm.lastTransition.nextState}|${stm.lastTransition.write ?? ''}` : null}
        haltStates={stmConfig.haltStates ?? ['accept', 'reject']}
        error={stm?.error}
        expanded={false}
      />
    </div>
  );
}

export default function App() {
  const {
    machine, config, setConfig,
    isRunning, speed, setSpeed, history,
    initMachine, loadPreset,
    stepForward, stepBack, runFull, toggleRun,
  } = useMachine();

  const [rightTab,      setRightTab]     = useState('table');
  const [centerMode,    setCenterMode]   = useState('simulate');
  const [activePreset,  setActivePreset] = useState('palindrome');
  const [showNewModal,  setShowNewModal] = useState(false);
  const [customPresets, setCustomPresets] = useState({});

  const allPresets = { ...PRESETS, ...customPresets };

  const {
    stm, isRunning: stmRunning, isSupported,
    stmConfig, initStm, stepStm, runStmFull, toggleStmRun,
    benchmarkData, runBenchmark, isBenchmarking,
  } = useStmSimulator(activePreset, config);

  const mhMachine = useMultiHeadSimulator(config);

  const currentKey = machine ? getTransitionKey(machine.state, machine.tapes) : null;

  const handleSelectPreset = (key) => {
    setActivePreset(key);
    loadPreset(key, allPresets);
  };

  const handleSaveCustom = (problemDef) => {
    const key = `custom_${Date.now()}`;
    setCustomPresets(prev => ({ ...prev, [key]: problemDef }));
    setShowNewModal(false);
    setActivePreset(key);
    setConfig({
      numTapes: problemDef.numTapes,
      tapeInputs: [...problemDef.tapeInputs],
      initialState: problemDef.initialState,
      haltStates: problemDef.haltStates,
      transitionText: problemDef.transitionText,
      mhTransitionText: problemDef.mhTransitionText || '', 
      stmTransitionText: problemDef.stmTransitionText || '',
    });
    setTimeout(() => { initMachine(problemDef); mhMachine.initMH(); }, 50); 
  };

  const handleInitBoth   = useCallback(() => { initMachine(config); initStm(); mhMachine.initMH(); }, [initMachine, initStm, config, mhMachine]);
  const handleStepBoth   = useCallback(() => { stepForward(); stepStm(); mhMachine.stepMH(); }, [stepForward, stepStm, mhMachine]);
  const handleRunBoth    = useCallback(() => { runFull(); runStmFull(); }, [runFull, runStmFull]);
  const handleToggleBoth = useCallback(() => { toggleRun(); toggleStmRun(); }, [toggleRun, toggleStmRun]);

  const bothHalted  = (machine?.halted ?? false) && (stm?.halted ?? true);
  const bothRunning = isRunning || stmRunning;

  useEffect(() => {
    let timer;
    if (isRunning && !mhMachine.halted) {
      timer = setInterval(() => { mhMachine.stepMH(); }, speed || 100);
    }
    return () => clearInterval(timer);
  }, [isRunning, mhMachine.halted, speed, mhMachine.stepMH]);

  return (
    <div className="app">

      <TopBar
        presets={allPresets}
        activePreset={activePreset}
        onSelectPreset={handleSelectPreset}
        onNewProblem={() => setShowNewModal(true)}
        config={config}
        setConfig={setConfig}
        onApply={() => { initMachine(config); mhMachine.initMH(); }} 
        machine={machine}
        centerMode={centerMode}
        setCenterMode={setCenterMode}
      />

      <div className="body">

        {/* CENTER — full width */}
        <main className="col col-center">
          {centerMode === 'simulate' ? (
            <>
              {/* Controls */}
              <ControlPanel
                machine={machine} isRunning={isRunning} speed={speed} setSpeed={setSpeed}
                onInit={() => { initMachine(config); mhMachine.initMH(); }}
                onStep={() => { stepForward(); mhMachine.stepMH(); }}
                onStepBack={stepBack}
                onRun={() => { runFull(); mhMachine.runMHFull(); }}
                onToggleRun={toggleRun} canBack={history.length > 0}
              />

              {/* Halt / error banner */}
              {machine?.halted && (
                <div className={`halt-banner ${machine.error ? 'halt-error' : 'halt-ok'}`}>
                  {machine.error ? (
                    <><span className="halt-icon">⚠</span>
                    <div>
                      <div className="halt-title">No transition — machine halted</div>
                      <div className="halt-detail">{machine.error}</div>
                      <div className="halt-hint">
                        State <code>{machine.state}</code> reading:{' '}
                        {machine.tapes.map((t,i)=>(<span key={i}>T{i+1}=<code>{t.cells[t.head]??'B'}</code>{i<machine.tapes.length-1?', ':''}</span>))}
                      </div>
                    </div></>
                  ) : (
                    <><span className="halt-icon">✓</span>
                    <div>
                      <div className="halt-title">Halted in state <code>{machine.state}</code></div>
                      <div className="halt-detail">{machine.stepCount} step{machine.stepCount!==1?'s':''}. Press Reset to run again.</div>
                    </div></>
                  )}
                </div>
              )}

              {/* Tapes */}
              <div className="tapes">
                {machine?.tapes.map((tape,i) => (
                  <TapeDisplay key={i} tape={tape} tapeIndex={i} machineHalted={machine.halted}/>
                ))}
                {!machine && <div className="tapes-empty">Select a preset or press Apply to start</div>}
              </div>

              {/* ✅ MOVED UP: Last transition */}
              {machine?.lastTransition && !machine.error && (
                <div className="trans-row">
                  <span className="tr-label">last</span>
                  <span className="tr-state">{machine.lastTransition.key.split('|')[0]}</span>
                  <span className="tr-dim">reads</span>
                  <span className="tr-reads">[{machine.lastTransition.key.split('|')[1]}]</span>
                  <span className="tr-dim">→ writes</span>
                  <span className="tr-writes">[{machine.lastTransition.writes.join(', ')}]</span>
                  <span className="tr-dim">dirs</span>
                  <span className="tr-dirs">[{machine.lastTransition.dirs.join(', ')}]</span>
                  <span className="tr-dim">→</span>
                  <span className="tr-next">{machine.lastTransition.nextState}</span>
                </div>
              )}

              {/* ✅ MOVED DOWN: Multi-Head Equivalent UI */}
              {machine && config.numTapes > 1 && (
                 <MultiHeadTape 
                   cells={mhMachine.cells} 
                   heads={mhMachine.heads} 
                   state={mhMachine.state}
                   halted={mhMachine.halted}
                   error={mhMachine.error}
                 />
              )}

              {/* ── State Diagrams (Now single full-width panel) ── */}
              <div className="diagrams-row">
                <div className="diag-panel diag-mtm">
                  <div className="diag-hdr">
                    <span className="diag-title">MTM / Multi-Head State Diagram</span>
                    <span className="diag-badge diag-badge-mtm">O(n) · {config.numTapes} tapes/heads</span>
                    {machine?.state && <span className="diag-state">{machine.state}</span>}
                  </div>
                  <StateGraph
                    transitionText={config.transitionText}
                    numTapes={config.numTapes}
                    currentState={machine?.state}
                    lastTransitionKey={machine?.lastTransition?.key}
                    haltStates={config.haltStates}
                    error={machine?.error}
                    expanded={true} 
                  />
                </div>
              </div>
            </>
          ) : (
            <BattleView
              mtmMachine={machine} mtmConfig={config}
              stm={stm} stmConfig={stmConfig} isSupported={isSupported}
              benchmarkData={benchmarkData} onRunBenchmark={runBenchmark} isBenchmarking={isBenchmarking}
              onInitBoth={handleInitBoth} onStepBoth={handleStepBoth}
              onRunBoth={handleRunBoth} onToggleBoth={handleToggleBoth}
              bothRunning={bothRunning} bothHalted={bothHalted}
            />
          )}
        </main>

        {/* RIGHT — Transitions / Log / Settings */}
        <aside className="col col-right">
          <div className="seg-ctrl">
            {[['table','Transitions'],['log','Log'],['settings','Settings']].map(([id,lbl]) => (
              <button key={id} className={`seg-btn ${rightTab===id?'seg-on':''}`}
                onClick={() => setRightTab(id)}>{lbl}</button>
            ))}
          </div>
          <div className="tab-body">
            {rightTab === 'table' && (
              <TransitionTable transitionText={config.transitionText} numTapes={config.numTapes}
                currentKey={currentKey} errorKey={machine?.error ? currentKey : null} />
            )}
            {rightTab === 'log' && <StepLog machine={machine} />}
            {rightTab === 'settings' && (
              <TransitionEditor 
                config={config} 
                setConfig={setConfig} 
                onApply={() => { initMachine(config); mhMachine.initMH(); }} 
              />
            )}
          </div>
        </aside>
      </div>

      <StatusBar machine={machine} config={config} stm={centerMode==='compare' ? stm : null} />

      {showNewModal && (
        <NewProblemModal onSave={handleSaveCustom} onClose={() => setShowNewModal(false)} />
      )}

      <style>{`
        .app { height:100vh; display:flex; flex-direction:column; background:var(--bg-app); overflow:hidden; }

        /* No left sidebar — just center + right */
        .body { display:grid; grid-template-columns:1fr 320px; flex:1; min-height:0; overflow:hidden; }
        .col { border-right:1px solid var(--border); overflow:hidden; display:flex; flex-direction:column; min-height:0; }
        .col-center { background:var(--bg-app); padding:14px; overflow-y:auto; display:flex; flex-direction:column; gap:10px; border-right:1px solid var(--border); }
        .col-right { background:var(--bg-panel); border-right:none; }

        /* Halt banner */
        .halt-banner { display:flex; gap:10px; align-items:flex-start; padding:10px 14px; border-radius:var(--radius); border:1px solid; animation:fade-in .25s ease; flex-shrink:0; }
        .halt-ok    { border-color:rgba(134,239,172,.25); background:rgba(134,239,172,.06); }
        .halt-error { border-color:rgba(248,113,113,.25); background:rgba(248,113,113,.06); }
        .halt-icon  { font-size:16px; line-height:1.4; flex-shrink:0; }
        .halt-ok .halt-icon { color:var(--ok); }
        .halt-error .halt-icon { color:var(--err); }
        .halt-title { font-size:12px; font-weight:600; color:var(--text-hi); margin-bottom:3px; }
        .halt-detail { font-size:11px; color:var(--text-md); margin-bottom:3px; }
        .halt-hint { font-size:11px; color:var(--text-lo); }
        .halt-hint code { font-family:var(--font-mono); color:var(--warn); }

        /* Tapes */
        .tapes { display:flex; flex-direction:column; flex-shrink:0; }
        .tapes-empty { border:1px dashed var(--border); border-radius:var(--radius); height:80px; display:flex; align-items:center; justify-content:center; font-size:12px; color:var(--text-lo); }

        /* Last transition */
        .trans-row { display:flex; align-items:center; flex-wrap:wrap; gap:5px; padding:6px 10px; background:var(--bg-card); border:1px solid var(--border); border-radius:var(--radius); font-family:var(--font-mono); font-size:10.5px; animation:fade-in .2s ease; flex-shrink:0; }
        .tr-label  { font-family:var(--font-ui); font-size:10px; color:var(--text-lo); }
        .tr-dim    { color:var(--text-lo); }
        .tr-state  { color:var(--warn); font-weight:600; }
        .tr-reads  { color:var(--accent); }
        .tr-writes { color:var(--ok); }
        .tr-dirs   { color:var(--t3); }
        .tr-next   { color:var(--warn); font-weight:600; }

        /* State diagrams row */
        .diagrams-row {
          display:grid;
          grid-template-columns:1fr;
          gap:10px;
          flex-shrink:0;
        }
        .diag-panel {
          background:var(--bg-panel); border:1px solid var(--border);
          border-radius:var(--radius); overflow:hidden;
        }
        .diag-mtm { border-color:rgba(94,234,212,.2); }
        .diag-stm { border-color:rgba(251,146,60,.2); }
        .diag-hdr {
          display:flex; align-items:center; gap:7px;
          padding:6px 12px; border-bottom:1px solid var(--border);
          flex-shrink:0;
        }
        .diag-title { font-size:11px; font-weight:600; color:var(--text-md); }
        .diag-badge { font-size:9px; font-family:var(--font-mono); padding:1px 6px; border-radius:10px; }
        .diag-badge-mtm { background:rgba(94,234,212,.1); color:var(--accent); }
        .diag-badge-stm { background:rgba(251,146,60,.1); color:#fb923c; }
        .diag-state { font-family:var(--font-mono); font-size:10px; color:var(--text-lo); margin-left:auto; }

        /* Right panel */
        .seg-ctrl { display:flex; border-bottom:1px solid var(--border); background:var(--bg-card); flex-shrink:0; padding:4px 6px; gap:2px; }
        .seg-btn { flex:1; padding:5px 0; border:1px solid transparent; border-radius:5px; background:transparent; color:var(--text-lo); font-family:var(--font-ui); font-size:11px; font-weight:500; cursor:pointer; transition:all .13s; }
        .seg-btn:hover { color:var(--text-md); background:var(--bg-row); }
        .seg-on { background:var(--bg-app); border-color:var(--border-hi); color:var(--text-hi); font-weight:600; }
        .tab-body { flex:1; overflow:hidden; display:flex; flex-direction:column; min-height:0; }
        .tab-body > * { flex:1; min-height:0; }
      `}</style>
    </div>
  );
}