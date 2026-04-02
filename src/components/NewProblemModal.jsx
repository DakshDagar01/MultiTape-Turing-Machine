// src/components/NewProblemModal.jsx
import React, { useState } from 'react';

const T_COLORS = ['var(--t0)','var(--t1)','var(--t2)','var(--t3)'];

export default function NewProblemModal({ onSave, onClose }) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [numTapes, setNumTapes] = useState(1);
  const [tapeInputs, setTapeInputs] = useState(['', '', '', '']);
  const [initialState, setInitialState] = useState('q0');
  const [haltStates, setHaltStates] = useState('accept,reject');
  const [transitionText, setTransitionText] = useState('# state read write dir nextState\nq0 a a R q1\nq0 B B S accept');
  const [stmTransitionText, setStmTransitionText] = useState(''); // ✅ NEW: State for STM text
  const [error, setError] = useState('');

  const setTapeInput = (i, v) => {
    const t = [...tapeInputs]; t[i] = v; setTapeInputs(t);
  };
  const setN = n => {
    setNumTapes(Math.min(4, Math.max(1, n)));
  };

  const handleSave = () => {
    if (!name.trim()) { setError('Please enter a name'); return; }
    if (!initialState.trim()) { setError('Please enter an initial state'); return; }
    if (!transitionText.trim()) { setError('Please enter transition rules'); return; }
    setError('');
    onSave({
      name: name.trim(),
      description: desc.trim() || name.trim(),
      numTapes,
      tapeInputs: tapeInputs.slice(0, numTapes),
      initialState: initialState.trim(),
      haltStates: haltStates.split(',').map(s => s.trim()).filter(Boolean),
      transitionText: transitionText.trim(),
      stmTransitionText: stmTransitionText.trim(), // ✅ NEW: Save the STM text
    });
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-hdr">
          <span className="modal-title">New Custom Problem</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {error && <div className="modal-error">{error}</div>}

          <div className="mf-row">
            <div className="mf-col">
              <label className="mf-lbl">Problem Name *</label>
              <input className="mf-inp" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. My Palindrome Checker" />
            </div>
            <div className="mf-col">
              <label className="mf-lbl">Description</label>
              <input className="mf-inp" value={desc} onChange={e => setDesc(e.target.value)} placeholder="What does this machine do?" />
            </div>
          </div>

          <div className="mf-row">
            <div className="mf-col mf-col-sm">
              <label className="mf-lbl">Number of Tapes</label>
              <div className="mf-stepper">
                <button onClick={() => setN(numTapes - 1)}>−</button>
                <span>{numTapes}</span>
                <button onClick={() => setN(numTapes + 1)}>+</button>
              </div>
            </div>
            <div className="mf-col mf-col-sm">
              <label className="mf-lbl">Initial State *</label>
              <input className="mf-inp" value={initialState} onChange={e => setInitialState(e.target.value)} placeholder="q0" />
            </div>
            <div className="mf-col">
              <label className="mf-lbl">Halt States (comma-separated)</label>
              <input className="mf-inp" value={haltStates} onChange={e => setHaltStates(e.target.value)} placeholder="accept,reject,done" />
            </div>
          </div>

          <div className="mf-row">
            {Array.from({ length: numTapes }, (_, i) => (
              <div key={i} className="mf-col">
                <label className="mf-lbl" style={{ color: T_COLORS[i] }}>Tape {i+1} input</label>
                <input className="mf-inp" value={tapeInputs[i] ?? ''} onChange={e => setTapeInput(i, e.target.value)}
                  placeholder="initial symbols" style={{ borderLeftColor: T_COLORS[i] }} />
              </div>
            ))}
          </div>

          <div className="mf-full">
            <label className="mf-lbl">
              MTM Transition Function *
              <span className="mf-lbl-hint">
                format: <code>state r₁…rₙ w₁…wₙ d₁…dₙ nextState</code>
              </span>
            </label>
            <textarea className="mf-txta" value={transitionText} onChange={e => setTransitionText(e.target.value)}
              rows={6} spellCheck={false} />
          </div>

          {/* ✅ NEW: STM Text Area */}
          <div className="mf-full">
            <label className="mf-lbl">
              STM Transition Function (Optional, for comparison)
              <span className="mf-lbl-hint">
                format: <code>state read write dir nextState</code>
              </span>
            </label>
            <textarea className="mf-txta" value={stmTransitionText} onChange={e => setStmTransitionText(e.target.value)}
              rows={6} spellCheck={false} placeholder="# Single-tape logic to race against your MTM" />
          </div>

        </div>

        <div className="modal-footer">
          <button className="modal-btn modal-cancel" onClick={onClose}>Cancel</button>
          <button className="modal-btn modal-save" onClick={handleSave}>Save & Load</button>
        </div>
      </div>

      <style>{`
        .modal-overlay {
          position:fixed; inset:0; z-index:2000;
          background:rgba(0,0,0,.65);
          display:flex; align-items:center; justify-content:center;
          padding:20px;
          animation:fade-in .15s ease;
        }
        .modal {
          background:var(--bg-panel); border:1px solid var(--border-hi);
          border-radius:10px; width:100%; max-width:720px;
          max-height:90vh; display:flex; flex-direction:column;
          box-shadow:0 24px 64px rgba(0,0,0,.6);
        }
        .modal-hdr {
          display:flex; align-items:center; justify-content:space-between;
          padding:14px 18px; border-bottom:1px solid var(--border);
          flex-shrink:0;
        }
        .modal-title { font-size:14px; font-weight:700; color:var(--text-hi); }
        .modal-close { background:none; border:none; color:var(--text-lo); font-size:16px; cursor:pointer; padding:2px 6px; border-radius:4px; }
        .modal-close:hover { background:var(--bg-row); color:var(--text-hi); }
        .modal-body { padding:16px 18px; overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:12px; }
        .modal-error { background:rgba(248,113,113,.1); border:1px solid rgba(248,113,113,.3); color:var(--err); padding:7px 12px; border-radius:5px; font-size:12px; }
        .modal-footer { display:flex; gap:8px; justify-content:flex-end; padding:12px 18px; border-top:1px solid var(--border); flex-shrink:0; }

        .mf-row { display:flex; gap:10px; flex-wrap:wrap; }
        .mf-col { display:flex; flex-direction:column; gap:4px; flex:1; min-width:140px; }
        .mf-col-sm { flex:0 0 auto; min-width:100px; }
        .mf-full { display:flex; flex-direction:column; gap:4px; }
        .mf-lbl { font-size:11px; font-weight:500; color:var(--text-lo); display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
        .mf-lbl-hint { font-weight:400; color:var(--text-dim); font-family:var(--font-mono); font-size:10px; margin-left:auto;}
        .mf-lbl-hint code { color:var(--text-md); }
        .mf-inp {
          padding:6px 9px; height:32px;
          background:var(--bg-input); border:1px solid var(--border);
          border-left:2px solid var(--border-hi);
          color:var(--text-hi); border-radius:5px;
          font-family:var(--font-mono); font-size:12px; outline:none;
          transition:border-color .13s;
        }
        .mf-inp:focus { border-color:var(--accent); }
        .mf-stepper { display:flex; align-items:center; height:32px; }
        .mf-stepper button { width:28px; height:100%; background:var(--bg-card); border:1px solid var(--border-hi); color:var(--text-hi); font-size:15px; cursor:pointer; transition:all .12s; }
        .mf-stepper button:first-child { border-radius:5px 0 0 5px; }
        .mf-stepper button:last-child  { border-radius:0 5px 5px 0; }
        .mf-stepper button:hover { background:var(--bg-row); }
        .mf-stepper span { width:36px; height:100%; display:flex; align-items:center; justify-content:center; background:var(--bg-input); border:1px solid var(--border-hi); border-left:none; border-right:none; font-family:var(--font-mono); font-size:14px; font-weight:700; color:var(--accent); }
        .mf-txta { background:var(--bg-input); border:1px solid var(--border); color:var(--text-hi); border-radius:5px; padding:10px; font-family:var(--font-mono); font-size:11px; line-height:1.75; outline:none; resize:vertical; transition:border-color .13s; }
        .mf-txta:focus { border-color:var(--accent); }

        .modal-btn { padding:8px 18px; border-radius:6px; font-family:var(--font-ui); font-size:12px; font-weight:600; cursor:pointer; transition:all .13s; }
        .modal-cancel { background:transparent; border:1px solid var(--border-hi); color:var(--text-md); }
        .modal-cancel:hover { background:var(--bg-row); }
        .modal-save { background:rgba(94,234,212,.12); border:1px solid rgba(94,234,212,.4); color:var(--accent); }
        .modal-save:hover { background:rgba(94,234,212,.2); border-color:var(--accent); }
      `}</style>
    </div>
  );
}