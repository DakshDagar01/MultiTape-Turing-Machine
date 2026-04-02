// src/components/StatusBar.jsx
import React from 'react';

export default function StatusBar({ machine, config, stm }) {
  const tapes = machine?.tapes ?? [];
  const totalCells = tapes.map(t => Object.keys(t.cells).length);

  return (
    <footer className="sb">
      <div className="sb-group">
        <span className="sb-key">MTM steps</span>
        <span className="sb-val sb-mtm">{machine?.stepCount ?? 0}</span>
      </div>
      {stm != null && (
        <>
          <span className="sb-sep" />
          <div className="sb-group">
            <span className="sb-key">STM steps</span>
            <span className="sb-val sb-stm">{stm.stepCount}</span>
          </div>
          <div className="sb-group">
            <span className="sb-key">head dist</span>
            <span className="sb-val sb-stm">{stm.tape?.totalHeadDistance ?? 0}</span>
          </div>
        </>
      )}
      <span className="sb-sep" />
      {tapes.map((t, i) => (
        <div className="sb-group" key={i}>
          <span className="sb-key">T{i+1}@</span>
          <span className="sb-val">{t.head}</span>
          <span className="sb-key">len</span>
          <span className="sb-val">{totalCells[i]}</span>
        </div>
      ))}
      <span className="sb-sep" />
      <div className="sb-group">
        <span className="sb-key">rules</span>
        <span className="sb-val">{config.transitionText.split('\n').filter(l => l.trim() && !l.startsWith('#')).length}</span>
      </div>
      <div className="sb-group">
        <span className="sb-key">halt</span>
        <span className="sb-val">{config.haltStates.join(', ')}</span>
      </div>
      <div className="sb-group sb-right">
        <span className="sb-key">state</span>
        <span className="sb-val">{machine?.state ?? '—'}</span>
      </div>

      <style>{`
        .sb { height:24px; display:flex; align-items:center; gap:14px; padding:0 14px; background:var(--bg-panel); border-top:1px solid var(--border); flex-shrink:0; font-family:var(--font-mono); font-size:10px; color:var(--text-lo); overflow:hidden; }
        .sb-group { display:flex; align-items:center; gap:5px; white-space:nowrap; }
        .sb-key { color:var(--text-dim); }
        .sb-val { color:var(--text-md); }
        .sb-mtm { color:var(--accent); font-weight:700; }
        .sb-stm { color:#fb923c; font-weight:700; }
        .sb-sep { width:1px; height:12px; background:var(--border); flex-shrink:0; }
        .sb-right { margin-left:auto; }
      `}</style>
    </footer>
  );
}