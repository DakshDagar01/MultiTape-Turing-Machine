// src/components/TransitionTable.jsx
import React, { useMemo, useRef, useEffect } from 'react';
import { parseTransitions } from '../utils/turingMachine';

export default function TransitionTable({ transitionText, numTapes, currentKey, errorKey }) {
  const activeRef = useRef(null);

  const rows = useMemo(() => {
    const tr = parseTransitions(transitionText, numTapes);
    return Object.entries(tr).map(([key, val]) => {
      const [state, reads] = key.split('|');
      // Build compact operation string: "a,B → a,a / RR"
      const readArr  = reads.split(',');
      const writeArr = val.writes;
      const dirArr   = val.dirs;
      const op = `${readArr.join(',')} → ${writeArr.join(',')} / ${dirArr.join('')}`;
      return { key, state, readArr, writeArr, dirArr, op, nextState: val.nextState };
    });
  }, [transitionText, numTapes]);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [currentKey]);

  // Direction cell colour
  const dirColor = (d) => d === 'R' ? 'var(--t1)' : d === 'L' ? 'var(--t3)' : 'var(--text-dim)';

  return (
    <div className="tt">
      <div className="tt-hdr">
        <span>Transitions</span>
        <span className="tt-count">{rows.length} rules</span>
      </div>
      <div className="tt-scroll">
        <table className="tt-tbl">
          <thead>
            <tr>
              <th>State</th>
              {/* Per-tape columns */}
              {Array.from({ length: numTapes }, (_, i) => (
                <th key={i} className="tt-tape-hdr" style={{ color: `var(--t${i})` }}>
                  T{i + 1}
                </th>
              ))}
              <th>Next</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => {
              const isActive = row.key === currentKey;
              const isError  = row.key === errorKey;
              return (
                <tr key={row.key}
                  ref={isActive ? activeRef : null}
                  className={isActive ? (isError ? 'tt-err' : 'tt-active') : ''}>

                  <td className="tt-state">{row.state}</td>

                  {/* One column per tape: "read → write / dir" */}
                  {Array.from({ length: numTapes }, (_, i) => (
                    <td key={i} className="tt-tape-op">
                      <span className="tt-read">{row.readArr[i]}</span>
                      <span className="tt-arrow">→</span>
                      <span className="tt-write">{row.writeArr[i]}</span>
                      <span className="tt-slash"> /</span>
                      <span className="tt-dir" style={{ color: dirColor(row.dirArr[i]) }}>
                        {row.dirArr[i]}
                      </span>
                    </td>
                  ))}

                  <td className="tt-next">{row.nextState}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <style>{`
        .tt { display:flex; flex-direction:column; height:100%; overflow:hidden; }
        .tt-hdr {
          display:flex; justify-content:space-between; align-items:center;
          padding:7px 12px; border-bottom:1px solid var(--border);
          font-size:11px; font-weight:600; color:var(--text-lo); flex-shrink:0;
        }
        .tt-count { font-family:var(--font-mono); font-size:10px; color:var(--text-dim); }
        .tt-scroll { flex:1; overflow-y:auto; }

        .tt-tbl { width:100%; border-collapse:collapse; font-family:var(--font-mono); font-size:10.5px; }

        .tt-tbl th {
          background:var(--bg-card); color:var(--text-lo); font-weight:600;
          font-family:var(--font-ui); font-size:10px; letter-spacing:.3px;
          padding:5px 8px; text-align:center;
          border-bottom:1px solid var(--border);
          position:sticky; top:0; z-index:2;
        }
        .tt-tape-hdr { min-width:80px; }

        .tt-tbl td {
          padding:4px 6px; text-align:center;
          border-bottom:1px solid rgba(255,255,255,.03);
          color:var(--text-lo); white-space:nowrap;
        }

        /* Active / error rows */
        .tt-active td { background:rgba(94,234,212,.08) !important; }
        .tt-active { animation:row-hi .4s ease; }
        @keyframes row-hi { from { background:rgba(94,234,212,.22); } to {} }
        .tt-err td { background:rgba(248,113,113,.1) !important; }

        /* Cell types */
        .tt-state { color:var(--warn) !important; font-weight:700; text-align:left; padding-left:10px; }
        .tt-next  { color:var(--warn) !important; font-style:italic; }

        /* Per-tape operation cell */
        .tt-tape-op { font-size:10px; }
        .tt-read   { color:var(--accent); font-weight:600; }
        .tt-arrow  { color:var(--text-dim); margin:0 2px; }
        .tt-write  { color:var(--ok); font-weight:600; }
        .tt-slash  { color:var(--text-dim); }
        .tt-dir    { font-weight:700; margin-left:1px; }
      `}</style>
    </div>
  );
}