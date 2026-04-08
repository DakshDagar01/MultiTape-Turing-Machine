// src/components/ControlPanel.jsx
import React from 'react';

export default function ControlPanel({
  machine, isRunning, speed, setSpeed,
  onInit, onStep, onStepBack, onRun, onToggleRun, canBack,
}) {
  const halted    = machine?.halted;
  const error     = machine?.error;
  const state     = machine?.state;
  const stepCount = machine?.stepCount ?? 0;

  const dotColor = error ? 'var(--err)'
    : halted   ? 'var(--ok)'
    : isRunning? 'var(--accent)'
    : 'var(--text-lo)';

  const statusText = error   ? 'Halted — no transition'
    : halted   ? `Halted · ${state}`
    : isRunning? 'Running…'
    : machine  ? `Ready · ${state}`
    : 'Not initialised';

  return (
    <div className="cp">
      {/* Status row */}
      <div className="cp-row cp-status">
        <div className="cp-dot" style={{ background: dotColor }} />
        <span className="cp-status-txt">{statusText}</span>
        <span className="cp-step">{stepCount} step{stepCount !== 1 ? 's' : ''}</span>
      </div>

      {/* Buttons */}
      <div className="cp-row cp-btns">
        <button className="cpb cpb-reset" onClick={() => onInit()} title="Reset all machines to initial state">
          ↺ Reset
        </button>
        <button className="cpb" onClick={onStepBack} disabled={!canBack || isRunning} title="Undo last step (MTM only)">
          ◂ Back
        </button>
        <button className="cpb cpb-step" onClick={onStep} disabled={halted || isRunning} title="Step all machines forward">
          Step ▸
        </button>
        <button className={`cpb ${isRunning ? 'cpb-pause' : 'cpb-run'}`}
          onClick={onToggleRun} disabled={halted} title="Play/Pause simulation">
          {isRunning ? '⏸ Pause' : '▶ Run'}
        </button>
        <button className="cpb" onClick={onRun} disabled={halted || isRunning} title="Fast-forward all machines to completion">
          ▶▶ Finish
        </button>
      </div>

      {/* Speed */}
      <div className="cp-row cp-speed">
        <span className="cp-spd-lbl">Speed</span>
        <input type="range" min="100" max="1000" step="40"
          value={1060 - speed}
          onChange={e => setSpeed(1060 - +e.target.value)}
          className="cp-slider" />
        <span className="cp-spd-val">{(1000 / speed).toFixed(2)}×</span>
      </div>

      <style>{`
        .cp { display: flex; flex-direction: column; gap: 7px; }

        .cp-row {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 10px;
          background: var(--bg-panel);
          border: 1px solid var(--border);
          border-radius: var(--radius);
        }

        /* status */
        .cp-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; animation: blink-dot 2s infinite; }
        .cp-status-txt { font-size: 12px; font-weight: 500; color: var(--text-hi); flex: 1; }
        .cp-step { font-family: var(--font-mono); font-size: 10px; color: var(--text-lo); }

        /* buttons */
        .cp-btns { gap: 5px; }
        .cpb {
          flex: 1;
          padding: 6px 8px;
          border: 1px solid var(--border-hi);
          border-radius: var(--radius);
          background: var(--bg-card);
          color: var(--text-md);
          font-family: var(--font-ui); font-size: 11px; font-weight: 500;
          cursor: pointer;
          transition: all .13s;
          white-space: nowrap;
        }
        .cpb:disabled { opacity: .3; cursor: not-allowed; }
        .cpb:not(:disabled):hover { background: var(--bg-row); color: var(--text-hi); border-color: var(--text-lo); }
        .cpb-reset:not(:disabled):hover { border-color: var(--err); color: var(--err); }
        .cpb-step  { border-color: rgba(94,234,212,.35); color: var(--accent); }
        .cpb-step:not(:disabled):hover { background: rgba(94,234,212,.08); }
        .cpb-run   { border-color: rgba(134,239,172,.3); color: var(--ok); }
        .cpb-run:not(:disabled):hover { background: rgba(134,239,172,.06); }
        .cpb-pause { border-color: rgba(251,191,36,.35); color: var(--warn); animation: blink-dot 1.5s infinite; }

        /* speed */
        .cp-spd-lbl { font-size: 11px; color: var(--text-lo); min-width: 38px; }
        .cp-slider {
          flex: 1; -webkit-appearance: none;
          height: 2px;
          background: linear-gradient(to right, var(--accent), var(--t3));
          border-radius: 2px; outline: none; cursor: pointer;
        }
        .cp-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 12px; height: 12px;
          background: var(--text-md);
          border-radius: 50%; cursor: pointer;
        }
        .cp-spd-val { font-family: var(--font-mono); font-size: 10px; color: var(--text-md); min-width: 28px; text-align: right; }
      `}</style>
    </div>
  );
}