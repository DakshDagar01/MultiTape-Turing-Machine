// src/components/TapeDisplay.jsx
import React, { useRef, useEffect, useState } from 'react';
import { readSymbol, BLANK } from '../utils/turingMachine';

const T_COLORS = ['var(--t0)','var(--t1)','var(--t2)','var(--t3)'];
const VISIBLE  = 15;
const HALF     = Math.floor(VISIBLE / 2);

export default function TapeDisplay({ tape, tapeIndex, machineHalted }) {
  const accent   = T_COLORS[tapeIndex % T_COLORS.length];
  const [written, setWritten] = useState(new Set());   // cells written during run
  const [flashPos, setFlashPos] = useState(null);
  const prevHead  = useRef(tape.head);

  // Track written cells
  useEffect(() => {
    if (tape.history.length > 0) {
      const last = tape.history[tape.history.length - 1];
      setWritten(prev => new Set([...prev, last.head]));
    }
  }, [tape.history.length]);

  // Flash the cell that was just written
  useEffect(() => {
    if (prevHead.current !== tape.head) {
      setFlashPos(prevHead.current);
      const t = setTimeout(() => setFlashPos(null), 340);
      prevHead.current = tape.head;
      return () => clearTimeout(t);
    }
  }, [tape.head]);

  const head  = tape.head;
  const cells = Array.from({ length: VISIBLE }, (_, i) => {
    const pos = head - HALF + i;
    return { pos, sym: tape.cells[pos] ?? BLANK };
  });

  return (
    <div className="td" style={{ '--ac': accent }}>
      <div className="td-meta">
        <span className="td-name" style={{ color: accent }}>Tape {tapeIndex + 1}</span>
        <span className="td-info">pos {head}</span>
        <span className="td-info">
          reads <span style={{ color: accent, fontWeight: 600 }}>{readSymbol(tape)}</span>
        </span>
        {tape.history.length > 0 && (
          <span className="td-trail">
            {tape.history.slice(-6).map((h, i) => (
              <span key={i} style={{ opacity: .35 + i * .1 }}>
                {h.read}→{h.wrote}{h.dir}
              </span>
            ))}
          </span>
        )}
      </div>

      <div className="td-track-wrap">
        {/* head arrow */}
        <div className="td-arrow" style={{ left: `calc(${HALF} * 50px + ${HALF} * 4px + 25px - 7px)` }}>
          ▼
        </div>
        <div className="td-fade td-fade-l" />
        <div className="td-fade td-fade-r" />
        <div className="td-cells">
          {cells.map(({ pos, sym }) => {
            const isHead    = pos === head;
            const isFlash   = pos === flashPos;
            const isVisited = written.has(pos) && !isHead;
            return (
              <div key={pos}
                className={[
                  'td-cell',
                  isHead    ? 'td-cell-head'    : '',
                  isFlash   ? 'td-cell-flash'   : '',
                  isVisited ? 'td-cell-visited' : '',
                  sym === BLANK ? 'td-cell-blank' : '',
                ].join(' ').trim()}
              >
                <span className="td-sym">{sym === BLANK ? '·' : sym}</span>
                <span className="td-pos">{pos}</span>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        .td {
          background: var(--bg-panel);
          border-left: 2px solid var(--ac);
          border-radius: 0 var(--radius) var(--radius) 0;
          padding: 9px 10px 8px;
          margin-bottom: 6px;
        }
        .td-meta {
          display: flex; align-items: center; gap: 10px;
          font-size: 11px; margin-bottom: 6px;
        }
        .td-name { font-weight: 600; font-size: 11px; }
        .td-info { color: var(--text-lo); font-family: var(--font-mono); font-size: 10px; }
        .td-trail {
          margin-left: auto; display: flex; gap: 4px;
          font-family: var(--font-mono); font-size: 9px; color: var(--text-lo);
        }

        .td-track-wrap { position: relative; padding-top: 16px; overflow: hidden; }
        .td-arrow {
          position: absolute; top: 1px;
          font-size: 11px; color: var(--ac);
          transform: translateX(-50%);
          pointer-events: none; z-index: 5;
          line-height: 1;
          filter: drop-shadow(0 0 3px var(--ac));
        }
        .td-fade {
          position: absolute; top: 16px; bottom: 0;
          width: 40px; pointer-events: none; z-index: 4;
        }
        .td-fade-l { left:0;  background: linear-gradient(to right, var(--bg-panel), transparent); }
        .td-fade-r { right:0; background: linear-gradient(to left,  var(--bg-panel), transparent); }

        .td-cells { display: flex; gap: 4px; }
        .td-cell {
          width: 50px; height: 46px; flex-shrink: 0;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 4px;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          transition: background .12s, border-color .12s;
        }
        .td-cell-blank .td-sym { opacity: .18; }
        .td-cell-visited {
          background: color-mix(in srgb, var(--ac) 5%, var(--bg-card));
          border-color: color-mix(in srgb, var(--ac) 20%, var(--border));
        }
        .td-cell-head {
          border-color: var(--ac);
          background: color-mix(in srgb, var(--ac) 12%, var(--bg-card));
          box-shadow: 0 0 0 1px var(--ac);
          transform: scale(1.05);
          z-index: 3; position: relative;
        }
        .td-cell-head .td-sym { color: var(--ac) !important; font-weight: 700; }
        .td-cell-flash {
          animation: cell-flash .35s ease-out;
        }
        @keyframes cell-flash {
          0%   { background: color-mix(in srgb, var(--ac) 35%, var(--bg-card)); }
          100% { background: var(--bg-card); }
        }
        .td-sym {
          font-family: var(--font-mono); font-size: 17px;
          color: var(--text-hi); line-height: 1;
        }
        .td-pos {
          font-family: var(--font-mono); font-size: 8px;
          color: var(--text-dim); margin-top: 2px;
        }
      `}</style>
    </div>
  );
}