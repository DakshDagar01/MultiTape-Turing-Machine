// src/components/TopBar.jsx
import React, { useState, useRef, useEffect } from 'react';

const PRESET_GROUPS = {
  'MTM vs STM': ['palindrome', 'copy'],
  'Arithmetic':  ['addition', 'copy1s', 'unaryMult', 'binaryAdd', 'increment'],
  'Decision':    ['div3binary', 'div3decimal', 'powersOfTwo', 'equalStrings', 'threeEqual', 'multLengths'],
};
const ICONS = {
  palindrome:'↔', copy:'⧉', addition:'+', copy1s:'×2', unaryMult:'×',
  binaryAdd:'+', increment:'⬆', div3binary:'÷', div3decimal:'÷',
  powersOfTwo:'2ⁿ', equalStrings:'=', threeEqual:'≡', multLengths:'×',
};
const TAPE_COLORS = ['var(--t0)','var(--t1)','var(--t2)','var(--t3)'];

// ── Dropdown ──────────────────────────────────────────────────────────────
function PresetDropdown({ presets, activePreset, onSelect, onNewProblem }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const active = presets[activePreset];

  useEffect(() => {
    const close = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button className="dd-btn" onClick={() => setOpen(o => !o)}>
        <span>{ICONS[activePreset] ?? '▶'}</span>
        <span className="dd-btn-name">{active?.name?.split('(')[0].trim() ?? 'Select preset'}</span>
        <span className="dd-btn-badge">{active ? `${active.numTapes}T` : ''}</span>
        <span style={{ fontSize: 8, color: 'var(--text-lo)', marginLeft: 2 }}>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="dd-panel">
          {Object.entries(PRESET_GROUPS).map(([group, keys]) => (
            <div key={group}>
              <div className="dd-group-hdr">{group}</div>
              {keys.filter(k => presets[k]).map(key => {
                const p = presets[key];
                return (
                  <button key={key}
                    className={`dd-row ${key === activePreset ? 'dd-row-active' : ''}`}
                    onClick={() => { onSelect(key); setOpen(false); }}
                    title={p.description}>
                    <span className="dd-row-icon">{ICONS[key] ?? '▶'}</span>
                    <span className="dd-row-name">{p.name}</span>
                    <span className="dd-row-tapes">{p.numTapes}T</span>
                  </button>
                );
              })}
            </div>
          ))}
          {/* Custom presets */}
          {Object.entries(presets).filter(([k]) => k.startsWith('custom_')).map(([key, p]) => (
            <button key={key}
              className={`dd-row ${key === activePreset ? 'dd-row-active' : ''}`}
              onClick={() => { onSelect(key); setOpen(false); }}>
              <span className="dd-row-icon">★</span>
              <span className="dd-row-name">{p.name}</span>
              <span className="dd-row-tapes">{p.numTapes}T</span>
            </button>
          ))}
          <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
          <button className="dd-row dd-new-row" onClick={() => { onNewProblem(); setOpen(false); }}>
            <span className="dd-row-icon" style={{ color: 'var(--accent)', fontWeight: 700 }}>+</span>
            <span className="dd-row-name" style={{ color: 'var(--accent)' }}>New custom problem…</span>
          </button>
        </div>
      )}
    </div>
  );
}

// ── TopBar export ─────────────────────────────────────────────────────────
export default function TopBar({
  presets, activePreset, onSelectPreset, onNewProblem,
  config, setConfig, onApply,
  machine, centerMode, setCenterMode,
}) {
  const handleTapeChange = (i, v) => {
    const t = [...config.tapeInputs]; t[i] = v;
    setConfig({ ...config, tapeInputs: t });
  };

  return (
    <header className="topbar">
      {/* Brand */}
      <div className="tb-brand">
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
          <rect x="1" y="5"  width="18" height="3" rx="1" fill="var(--t0)" opacity=".9"/>
          <rect x="1" y="12" width="18" height="3" rx="1" fill="var(--t1)" opacity=".75"/>
          <circle cx="9"  cy="6.5"  r="1.7" fill="var(--bg-app)" stroke="var(--t0)" strokeWidth="1.3"/>
          <circle cx="11" cy="13.5" r="1.7" fill="var(--bg-app)" stroke="var(--t1)" strokeWidth="1.3"/>
        </svg>
        <span className="tb-title">Multi-Tape TM</span>
      </div>

      <div className="tb-div" />

      {/* Preset dropdown */}
      <PresetDropdown
        presets={presets}
        activePreset={activePreset}
        onSelect={onSelectPreset}
        onNewProblem={onNewProblem}
      />

      <div className="tb-div" />

      {/* Tape inputs */}
      <div className="tb-tapes">
        {Array.from({ length: Math.min(config.numTapes, 4) }, (_, i) => (
          <div key={i} className="tb-tape-field">
            <span className="tb-tape-lbl" style={{ color: TAPE_COLORS[i] }}>T{i+1}</span>
            <input
              className="tb-tape-inp"
              style={{ '--tc': TAPE_COLORS[i] }}
              value={config.tapeInputs[i] ?? ''}
              onChange={e => handleTapeChange(i, e.target.value)}
              placeholder="input…"
            />
          </div>
        ))}
      </div>

      {/* Apply button — right of tape inputs */}
      <button className="tb-apply" onClick={onApply} title="Apply transitions and reset machine">
        ↺ Apply
      </button>

      <div className="tb-spacer" />

      {/* Mode toggle */}
      <div className="tb-mode">
        <button className={`tb-mode-btn ${centerMode === 'simulate' ? 'tb-mode-on' : ''}`}
          onClick={() => setCenterMode('simulate')}>Simulate</button>
        <button className={`tb-mode-btn ${centerMode === 'compare' ? 'tb-mode-on tb-mode-cmp' : ''}`}
          onClick={() => setCenterMode('compare')}>⚡ MTM vs STM</button>
      </div>

      <div className="tb-div" />

      {/* Live status */}
      <div className="tb-status">
        <div className="tb-dot" style={{
          background: machine?.error ? 'var(--err)' : machine?.halted ? 'var(--ok)' : machine ? 'var(--accent)' : 'var(--text-lo)',
        }} />
        <span className="tb-state">
          {machine?.halted
            ? (machine.error ? 'error' : `✓ ${machine.state}`)
            : machine?.state ?? '—'}
        </span>
        <span className="tb-steps">{machine?.stepCount ?? 0}</span>
      </div>

      <style>{`
        .topbar {
          display:flex; align-items:center; gap:8px;
          padding:0 14px; height:50px;
          background:var(--bg-panel); border-bottom:1px solid var(--border);
          flex-shrink:0;
        }
        .tb-brand { display:flex; align-items:center; gap:6px; flex-shrink:0; }
        .tb-title { font-size:13px; font-weight:700; color:var(--text-hi); white-space:nowrap; }
        .tb-div   { width:1px; height:18px; background:var(--border); flex-shrink:0; }
        .tb-spacer{ flex:1; min-width:8px; }

        /* Dropdown button */
        .dd-btn {
          display:flex; align-items:center; gap:5px;
          height:32px; padding:0 10px;
          background:var(--bg-card); border:1px solid var(--border-hi);
          border-radius:6px; cursor:pointer; color:var(--text-hi);
          font-family:var(--font-ui); font-size:12px; font-weight:500;
          transition:border-color .13s; white-space:nowrap; min-width:155px;
        }
        .dd-btn:hover { border-color:var(--accent); }
        .dd-btn-name { flex:1; text-align:left; overflow:hidden; text-overflow:ellipsis; max-width:110px; }
        .dd-btn-badge {
          font-family:var(--font-mono); font-size:9px; color:var(--accent);
          background:rgba(94,234,212,.12); padding:1px 5px; border-radius:8px; flex-shrink:0;
        }

        /* Dropdown panel — CRITICAL: z-index high enough to show over content */
        .dd-panel {
          position:fixed;           /* fixed so it's never clipped */
          top:54px; left:auto;
          margin-left:-8px;
          background:var(--bg-panel);
          border:1px solid var(--border-hi);
          border-radius:8px; padding:4px 0;
          min-width:240px; max-height:420px; overflow-y:auto;
          z-index:9999;
          box-shadow:0 12px 40px rgba(0,0,0,.7), 0 0 0 1px rgba(94,234,212,.08);
        }
        .dd-group-hdr {
          font-size:9px; font-weight:700; letter-spacing:.8px; text-transform:uppercase;
          color:var(--text-dim); padding:6px 12px 2px;
        }
        .dd-row {
          display:flex; align-items:center; gap:8px;
          width:100%; padding:6px 12px;
          border:none; background:transparent; cursor:pointer;
          color:var(--text-md); font-family:var(--font-ui); font-size:12px;
          text-align:left; transition:background .1s;
        }
        .dd-row:hover { background:var(--bg-row); color:var(--text-hi); }
        .dd-row-active { background:rgba(94,234,212,.08); color:var(--accent) !important; }
        .dd-row-icon { font-size:13px; width:18px; text-align:center; flex-shrink:0; }
        .dd-row-name { flex:1; }
        .dd-row-tapes { font-family:var(--font-mono); font-size:9px; color:var(--text-lo); }

        /* Tape inputs */
        .tb-tapes { display:flex; align-items:center; gap:6px; flex-shrink:0; }
        .tb-tape-field { display:flex; align-items:center; gap:4px; }
        .tb-tape-lbl { font-size:10px; font-weight:700; font-family:var(--font-mono); flex-shrink:0; }
        .tb-tape-inp {
          width:80px; height:32px; padding:0 7px;
          background:var(--bg-input); border:1px solid var(--border);
          border-left:2px solid var(--tc);
          border-radius:5px; color:var(--text-hi);
          font-family:var(--font-mono); font-size:11px; outline:none;
          transition:border-color .13s;
        }
        .tb-tape-inp:focus { border-color:var(--tc); }

        /* Apply button */
        .tb-apply {
          height:32px; padding:0 12px; flex-shrink:0;
          background:rgba(94,234,212,.1); border:1px solid rgba(94,234,212,.35);
          border-radius:6px; color:var(--accent);
          font-family:var(--font-ui); font-size:12px; font-weight:600;
          cursor:pointer; transition:all .13s; white-space:nowrap;
        }
        .tb-apply:hover { background:rgba(94,234,212,.18); border-color:var(--accent); }
        .tb-apply:active { transform:scale(.97); }

        /* Mode toggle */
        .tb-mode { display:flex; gap:2px; background:var(--bg-card); border:1px solid var(--border); border-radius:6px; padding:2px; flex-shrink:0; }
        .tb-mode-btn { height:28px; padding:0 10px; border:none; border-radius:4px; background:transparent; color:var(--text-lo); font-family:var(--font-ui); font-size:11px; font-weight:500; cursor:pointer; transition:all .13s; white-space:nowrap; }
        .tb-mode-btn:hover { color:var(--text-md); }
        .tb-mode-on  { background:var(--bg-row); color:var(--text-hi); }
        .tb-mode-cmp.tb-mode-on { background:rgba(251,191,36,.12); color:var(--warn); }

        /* Status */
        .tb-status { display:flex; align-items:center; gap:6px; flex-shrink:0; }
        .tb-dot { width:7px; height:7px; border-radius:50%; flex-shrink:0; animation:blink-dot 2s infinite; }
        .tb-state { font-size:11px; font-weight:600; color:var(--text-hi); white-space:nowrap; max-width:80px; overflow:hidden; text-overflow:ellipsis; }
        .tb-steps { font-family:var(--font-mono); font-size:10px; color:var(--text-lo); }
      `}</style>
    </header>
  );
}