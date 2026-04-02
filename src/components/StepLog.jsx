// src/components/StepLog.jsx
import React, { useEffect, useRef } from 'react';

const T_COLORS = ['var(--t0)','var(--t1)','var(--t2)','var(--t3)'];

export default function StepLog({ machine }) {
  const ref = useRef(null);

  // Collect per-tape history, zipped by step index
  const tapes   = machine?.tapes ?? [];
  const maxSteps = Math.max(0, ...tapes.map(t => t.history.length));

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [maxSteps]);

  return (
    <div className="log">
      <div className="log-hdr">
        <span>Execution Log</span>
        <span className="log-count">{maxSteps} steps</span>
      </div>

      <div className="log-body" ref={ref}>
        {maxSteps === 0 && (
          <div className="log-empty">No steps yet — press Step or Run</div>
        )}
        {Array.from({ length: maxSteps }, (_, i) => (
          <div key={i} className={`log-row ${i === maxSteps-1 ? 'log-last' : ''}`}>
            <span className="log-n">#{i+1}</span>
            {tapes.map((t, ti) => {
              const h = t.history[i];
              if (!h) return null;
              return (
                <span key={ti} className="log-tape">
                  <span className="log-tid" style={{ color: T_COLORS[ti] }}>T{ti+1}</span>
                  <span className="log-detail">
                    @{h.head} {h.read}<span className="log-arr">→</span>{h.wrote} {h.dir}
                  </span>
                </span>
              );
            })}
          </div>
        ))}
      </div>

      {machine?.halted && (
        <div className={`log-result ${machine.error ? 'log-err' : 'log-ok'}`}>
          {machine.error
            ? `⚠ No transition · ${machine.error}`
            : `✓ Halted · state "${machine.state}" · ${machine.stepCount} steps`}
        </div>
      )}

      <style>{`
        .log { display:flex; flex-direction:column; height:100%; overflow:hidden; }
        .log-hdr {
          display:flex; justify-content:space-between;
          padding:7px 12px; border-bottom:1px solid var(--border);
          font-size:11px; font-weight:600; color:var(--text-lo); flex-shrink:0;
        }
        .log-count { font-family:var(--font-mono); font-size:10px; color:var(--text-dim); }
        .log-body  { flex:1; overflow-y:auto; padding:2px 0; }
        .log-empty {
          display:flex; align-items:center; justify-content:center;
          height:80px; font-size:12px; color:var(--text-lo);
        }
        .log-row {
          display:flex; align-items:center; flex-wrap:wrap;
          gap:8px; padding:3px 12px;
          border-bottom:1px solid rgba(255,255,255,.025);
          font-family:var(--font-mono); font-size:10px; color:var(--text-lo);
        }
        .log-last { background:rgba(94,234,212,.03); color:var(--text-md); }
        .log-n    { color:var(--text-dim); min-width:28px; font-size:9px; }
        .log-tape { display:flex; align-items:center; gap:4px; }
        .log-tid  { font-weight:700; font-size:9px; }
        .log-detail { color:var(--text-lo); }
        .log-arr { color:var(--text-dim); margin:0 1px; }
        .log-result {
          padding:7px 12px; border-top:1px solid var(--border);
          font-family:var(--font-mono); font-size:11px; font-weight:600;
          text-align:center; flex-shrink:0;
        }
        .log-ok  { background:rgba(134,239,172,.07); color:var(--ok); }
        .log-err { background:rgba(248,113,113,.07); color:var(--err); }
      `}</style>
    </div>
  );
}