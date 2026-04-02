// src/components/ComparisonMode.jsx
import React, { useMemo } from 'react';
import { stmReadSymbol, BLANK as STM_BLANK } from '../utils/Stmsimulator';
import { readSymbol } from '../utils/turingMachine';

const VISIBLE = 13;
const HALF = Math.floor(VISIBLE / 2);

// ── Mini tape renderer ────────────────────────────────────────────────────
function MiniTape({ cells, head, headTrail = [], accent, label }) {
  const trailSet = new Set(headTrail.slice(-30));
  const start = head - HALF;
  const cellArr = Array.from({ length: VISIBLE }, (_, i) => {
    const pos = start + i;
    return { pos, sym: cells[pos] ?? 'B' };
  });

  return (
    <div className="mt-wrap" style={{ '--ac': accent }}>
      <div className="mt-label">{label}</div>
      <div className="mt-track">
        {cellArr.map(({ pos, sym }) => {
          const isHead = pos === head;
          const isTrail = trailSet.has(pos) && !isHead;
          const isBlank = sym === 'B';
          return (
            <div key={pos} className={`mt-cell ${isHead ? 'mt-head' : ''} ${isTrail ? 'mt-trail' : ''} ${isBlank ? 'mt-blank' : ''}`}>
              <span className="mt-sym">{isBlank ? '·' : sym}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Complexity chart ──────────────────────────────────────────────────────
function ComplexityChart({ data }) {
  if (!data.length) return (
    <div className="chart-empty">Run benchmark to see complexity curve</div>
  );

  const maxSteps = Math.max(...data.map(d => Math.max(d.stmSteps, d.mtmSteps)), 1);
  const maxN = Math.max(...data.map(d => d.n), 1);
  const W = 280, H = 120, PAD = 28;
  const iW = W - PAD * 1.5, iH = H - PAD;

  const toX = n => PAD + (n / maxN) * iW;
  const toY = s => PAD / 2 + iH - (s / maxSteps) * iH;

  const stmPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(d.n)},${toY(d.stmSteps)}`).join(' ');
  const mtmPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(d.n)},${toY(d.mtmSteps)}`).join(' ');

  // Y axis ticks
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(f => ({ val: Math.round(f * maxSteps), y: toY(f * maxSteps) }));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="chart-svg">
      {/* Grid */}
      {yTicks.map(({ val, y }) => (
        <g key={val}>
          <line x1={PAD} y1={y} x2={W - 4} y2={y} stroke="#2a2d36" strokeWidth="0.5" />
          <text x={PAD - 3} y={y + 3} textAnchor="end" fontSize="7" fill="#475569" fontFamily="JetBrains Mono, monospace">{val}</text>
        </g>
      ))}
      {/* X axis labels */}
      {data.filter((_, i) => i % 2 === 0).map(d => (
        <text key={d.n} x={toX(d.n)} y={H - 2} textAnchor="middle" fontSize="7" fill="#475569" fontFamily="JetBrains Mono, monospace">{d.n}</text>
      ))}
      {/* Axes */}
      <line x1={PAD} y1={PAD / 2} x2={PAD} y2={H - PAD / 2} stroke="#2a2d36" strokeWidth="1" />
      <line x1={PAD} y1={H - PAD / 2} x2={W - 4} y2={H - PAD / 2} stroke="#2a2d36" strokeWidth="1" />
      {/* STM curve — red/orange */}
      <path d={stmPath} fill="none" stroke="#fb923c" strokeWidth="1.5" strokeLinejoin="round" />
      {data.map(d => <circle key={d.n} cx={toX(d.n)} cy={toY(d.stmSteps)} r="2.5" fill="#fb923c" />)}
      {/* MTM curve — teal */}
      <path d={mtmPath} fill="none" stroke="#5eead4" strokeWidth="1.5" strokeLinejoin="round" />
      {data.map(d => <circle key={d.n} cx={toX(d.n)} cy={toY(d.mtmSteps)} r="2.5" fill="#5eead4" />)}
      {/* Legend */}
      <rect x={W - 80} y={PAD / 2} width="8" height="8" rx="1" fill="#fb923c" />
      <text x={W - 68} y={PAD / 2 + 7} fontSize="8" fill="#fb923c" fontFamily="JetBrains Mono, monospace">STM O(n²)</text>
      <rect x={W - 80} y={PAD / 2 + 12} width="8" height="8" rx="1" fill="#5eead4" />
      <text x={W - 68} y={PAD / 2 + 19} fontSize="8" fill="#5eead4" fontFamily="JetBrains Mono, monospace">MTM O(n)</text>
    </svg>
  );
}

// ── Main comparison panel ─────────────────────────────────────────────────
export default function ComparisonMode({
  mtmMachine, mtmConfig,
  stm, stmConfig, isSupported,
  onRunBenchmark, benchmarkData,
  onInitStm, onStepStm, onRunStmFull, onToggleStmRun, stmRunning,
  onMtmStep, onMtmRun, onMtmToggle, onMtmInit,
  mtmIsRunning, mtmHistory,
}) {
  const mtmSteps = mtmMachine?.stepCount ?? 0;
  const stmSteps = stm?.stepCount ?? 0;
  const stmDist  = stm?.tape?.totalHeadDistance ?? 0;
  const mtmDist  = mtmMachine?.tapes
    ? mtmMachine.tapes.reduce((sum, t) => sum + Math.abs(t.head), 0)
    : 0;

  const ratio = mtmSteps > 0 ? (stmSteps / mtmSteps).toFixed(1) : '—';

  const mtmTape0 = mtmMachine?.tapes?.[0];

  if (!isSupported) {
    return (
      <div className="cmp-unsupported">
        <div className="cmp-unsupported-icon">⚡</div>
        <div className="cmp-unsupported-text">
          Comparison mode is available for <strong>Palindrome</strong> and <strong>String Copy</strong> presets.
          <br />Select one of those presets to see the STM vs MTM efficiency comparison.
        </div>
      </div>
    );
  }

  return (
    <div className="cmp">

      {/* ── Header metrics ── */}
      <div className="cmp-metrics">
        <div className="cmp-metric cmp-metric-stm">
          <div className="cmp-metric-label">STM Steps</div>
          <div className="cmp-metric-val">{stmSteps.toLocaleString()}</div>
          <div className="cmp-metric-sub">head dist: {stmDist}</div>
        </div>
        <div className="cmp-metric-vs">
          <div className="cmp-ratio">{ratio}×</div>
          <div className="cmp-ratio-label">overhead</div>
        </div>
        <div className="cmp-metric cmp-metric-mtm">
          <div className="cmp-metric-label">MTM Steps</div>
          <div className="cmp-metric-val">{mtmSteps.toLocaleString()}</div>
          <div className="cmp-metric-sub">head dist: {mtmDist}</div>
        </div>
      </div>

      {/* ── Complexity badge ── */}
      <div className="cmp-complexity">
        <span className="cmp-badge cmp-badge-stm">STM: O(n²)</span>
        <span className="cmp-badge-arrow">→</span>
        <span className="cmp-badge cmp-badge-mtm">MTM: O(n)</span>
        <span className="cmp-complex-note">{stmConfig?.description}</span>
      </div>

      {/* ── Synchronized controls ── */}
      <div className="cmp-controls">
        <button className="cmp-btn" onClick={() => { onInitStm(); onMtmInit(); }}>↺ Reset Both</button>
        <button className="cmp-btn cmp-btn-step"
          onClick={() => { onStepStm(); onMtmStep(); }}
          disabled={(stm?.halted && mtmMachine?.halted)}>
          Step Both ▸
        </button>
        <button className={`cmp-btn ${(stmRunning || mtmIsRunning) ? 'cmp-btn-pause' : 'cmp-btn-run'}`}
          onClick={() => { onToggleStmRun(); onMtmToggle(); }}
          disabled={(stm?.halted && mtmMachine?.halted)}>
          {(stmRunning || mtmIsRunning) ? '⏸ Pause' : '▶ Run Both'}
        </button>
        <button className="cmp-btn"
          onClick={() => { onRunStmFull(); onMtmRun(); }}
          disabled={(stm?.halted && mtmMachine?.halted)}>
          ▶▶ Finish Both
        </button>
      </div>

      {/* ── Side-by-side tapes ── */}
      <div className="cmp-tapes">
        <div className="cmp-tape-col">
          <div className="cmp-tape-header cmp-tape-header-stm">
            <span className="cmp-tape-label">Single-Tape TM</span>
            <span className="cmp-tape-state">{stm?.state ?? '—'}</span>
          </div>
          {stm && (
            <MiniTape
              cells={stm.tape.cells}
              head={stm.tape.head}
              headTrail={stm.tape.headTrail}
              accent="#fb923c"
              label="Tape"
            />
          )}
          {stm?.halted && (
            <div className={`cmp-halt ${stm.error ? 'cmp-halt-err' : 'cmp-halt-ok'}`}>
              {stm.error ? `⚠ ${stm.error}` : `✓ ${stm.state}`}
            </div>
          )}
          {/* Zigzag count */}
          <div className="cmp-stat">
            <span className="cmp-stat-k">direction changes</span>
            <span className="cmp-stat-v cmp-stat-stm">{computeDirChanges(stm?.tape?.headTrail ?? [])}</span>
          </div>
        </div>

        <div className="cmp-divider" />

        <div className="cmp-tape-col">
          <div className="cmp-tape-header cmp-tape-header-mtm">
            <span className="cmp-tape-label">Multi-Tape TM</span>
            <span className="cmp-tape-state">{mtmMachine?.state ?? '—'}</span>
          </div>
          {mtmTape0 && (
            <MiniTape
              cells={mtmTape0.cells}
              head={mtmTape0.head}
              headTrail={mtmTape0.history.slice(-30).map(h => h.head)}
              accent="#5eead4"
              label="Tape 1"
            />
          )}
          {mtmMachine?.tapes?.[1] && (
            <MiniTape
              cells={mtmMachine.tapes[1].cells}
              head={mtmMachine.tapes[1].head}
              headTrail={mtmMachine.tapes[1].history.slice(-30).map(h => h.head)}
              accent="#c084fc"
              label="Tape 2"
            />
          )}
          {mtmMachine?.halted && (
            <div className={`cmp-halt ${mtmMachine.error ? 'cmp-halt-err' : 'cmp-halt-ok'}`}>
              {mtmMachine.error ? `⚠ ${mtmMachine.error}` : `✓ ${mtmMachine.state}`}
            </div>
          )}
          <div className="cmp-stat">
            <span className="cmp-stat-k">direction changes</span>
            <span className="cmp-stat-v cmp-stat-mtm">{computeDirChanges(mtmTape0?.history?.map(h => h.head) ?? [])}</span>
          </div>
        </div>
      </div>

      {/* ── Complexity chart ── */}
      <div className="cmp-chart-section">
        <div className="cmp-chart-header">
          <span className="cmp-chart-title">Steps vs Input Length</span>
          <button className="cmp-bench-btn" onClick={onRunBenchmark}>
            ⟳ Run Benchmark
          </button>
        </div>
        <ComplexityChart data={benchmarkData} />
        {benchmarkData.length > 0 && (
          <div className="cmp-insight">
            {computeInsight(benchmarkData)}
          </div>
        )}
      </div>

      <style>{`
        .cmp { display: flex; flex-direction: column; gap: 10px; }

        /* unsupported */
        .cmp-unsupported {
          display: flex; align-items: center; gap: 14px;
          padding: 20px 16px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius);
        }
        .cmp-unsupported-icon { font-size: 24px; flex-shrink: 0; }
        .cmp-unsupported-text { font-size: 12px; color: var(--text-md); line-height: 1.6; }
        .cmp-unsupported-text strong { color: var(--accent); }

        /* metrics strip */
        .cmp-metrics {
          display: grid; grid-template-columns: 1fr auto 1fr;
          gap: 0;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          overflow: hidden;
        }
        .cmp-metric {
          padding: 10px 14px;
          display: flex; flex-direction: column; gap: 2px;
        }
        .cmp-metric-stm { border-right: 1px solid var(--border); }
        .cmp-metric-mtm { border-left: 1px solid var(--border); }
        .cmp-metric-label { font-size: 10px; color: var(--text-lo); font-weight: 600; letter-spacing: .5px; text-transform: uppercase; }
        .cmp-metric-val { font-family: var(--font-mono); font-size: 22px; font-weight: 700; }
        .cmp-metric-stm .cmp-metric-val { color: #fb923c; }
        .cmp-metric-mtm .cmp-metric-val { color: var(--accent); }
        .cmp-metric-sub { font-family: var(--font-mono); font-size: 10px; color: var(--text-lo); }
        .cmp-metric-vs {
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          padding: 10px 16px;
        }
        .cmp-ratio { font-family: var(--font-mono); font-size: 18px; font-weight: 700; color: var(--warn); }
        .cmp-ratio-label { font-size: 9px; color: var(--text-lo); text-transform: uppercase; letter-spacing: .5px; }

        /* complexity badges */
        .cmp-complexity {
          display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
          padding: 7px 12px;
          background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius);
          font-size: 11px;
        }
        .cmp-badge {
          padding: 2px 8px; border-radius: 12px; font-family: var(--font-mono);
          font-size: 11px; font-weight: 700;
        }
        .cmp-badge-stm { background: rgba(251,146,60,.12); color: #fb923c; border: 1px solid rgba(251,146,60,.3); }
        .cmp-badge-mtm { background: rgba(94,234,212,.1); color: var(--accent); border: 1px solid rgba(94,234,212,.3); }
        .cmp-badge-arrow { color: var(--text-lo); }
        .cmp-complex-note { font-size: 10px; color: var(--text-lo); flex: 1; min-width: 0; }

        /* sync controls */
        .cmp-controls {
          display: flex; gap: 6px;
          padding: 8px 0; flex-wrap: wrap;
        }
        .cmp-btn {
          flex: 1; padding: 7px 10px;
          border: 1px solid var(--border-hi); border-radius: var(--radius);
          background: var(--bg-card); color: var(--text-md);
          font-family: var(--font-ui); font-size: 11px; font-weight: 500;
          cursor: pointer; transition: all .13s; white-space: nowrap;
        }
        .cmp-btn:disabled { opacity: .3; cursor: not-allowed; }
        .cmp-btn:not(:disabled):hover { background: var(--bg-row); color: var(--text-hi); }
        .cmp-btn-step { border-color: rgba(94,234,212,.3); color: var(--accent); }
        .cmp-btn-run  { border-color: rgba(134,239,172,.3); color: var(--ok); }
        .cmp-btn-pause{ border-color: rgba(251,191,36,.3); color: var(--warn); }

        /* side-by-side tapes */
        .cmp-tapes {
          display: grid; grid-template-columns: 1fr auto 1fr;
          gap: 0;
          background: var(--bg-card);
          border: 1px solid var(--border); border-radius: var(--radius);
          overflow: hidden;
        }
        .cmp-tape-col { padding: 10px 10px 8px; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
        .cmp-divider { width: 1px; background: var(--border); }
        .cmp-tape-header {
          display: flex; align-items: center; justify-content: space-between;
          padding-bottom: 6px; border-bottom: 1px solid var(--border);
        }
        .cmp-tape-label { font-size: 11px; font-weight: 600; }
        .cmp-tape-header-stm .cmp-tape-label { color: #fb923c; }
        .cmp-tape-header-mtm .cmp-tape-label { color: var(--accent); }
        .cmp-tape-state {
          font-family: var(--font-mono); font-size: 10px; color: var(--text-lo);
          background: var(--bg-row); padding: 1px 6px; border-radius: 4px;
        }
        .cmp-halt {
          font-family: var(--font-mono); font-size: 10px;
          padding: 4px 8px; border-radius: 4px; text-align: center;
        }
        .cmp-halt-ok  { background: rgba(134,239,172,.08); color: var(--ok); }
        .cmp-halt-err { background: rgba(248,113,113,.08); color: var(--err); }
        .cmp-stat {
          display: flex; justify-content: space-between; align-items: center;
          font-size: 10px; color: var(--text-lo); padding: 2px 0;
        }
        .cmp-stat-k { font-size: 9px; color: var(--text-dim); }
        .cmp-stat-v { font-family: var(--font-mono); font-weight: 700; font-size: 12px; }
        .cmp-stat-stm { color: #fb923c; }
        .cmp-stat-mtm { color: var(--accent); }

        /* mini tape */
        .mt-wrap { display: flex; flex-direction: column; gap: 3px; }
        .mt-label { font-size: 9px; color: var(--text-dim); font-family: var(--font-mono); }
        .mt-track { display: flex; gap: 2px; overflow: hidden; }
        .mt-cell {
          width: 22px; height: 22px; flex-shrink: 0;
          background: var(--bg-app); border: 1px solid var(--border);
          border-radius: 3px; display: flex; align-items: center; justify-content: center;
          transition: background .1s;
        }
        .mt-head {
          border-color: var(--ac);
          background: color-mix(in srgb, var(--ac) 14%, var(--bg-app));
          box-shadow: 0 0 0 1px var(--ac);
        }
        .mt-trail {
          background: color-mix(in srgb, var(--ac) 7%, var(--bg-app));
          border-color: color-mix(in srgb, var(--ac) 25%, var(--border));
        }
        .mt-blank .mt-sym { opacity: .2; }
        .mt-head .mt-sym { color: var(--ac); font-weight: 700; }
        .mt-sym { font-family: var(--font-mono); font-size: 11px; color: var(--text-hi); }

        /* chart */
        .cmp-chart-section {
          background: var(--bg-card); border: 1px solid var(--border);
          border-radius: var(--radius); overflow: hidden;
        }
        .cmp-chart-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 7px 12px; border-bottom: 1px solid var(--border);
        }
        .cmp-chart-title { font-size: 11px; font-weight: 600; color: var(--text-md); }
        .cmp-bench-btn {
          padding: 3px 10px; border: 1px solid var(--border-hi); border-radius: 4px;
          background: var(--bg-row); color: var(--text-md);
          font-family: var(--font-ui); font-size: 11px; cursor: pointer;
          transition: all .13s;
        }
        .cmp-bench-btn:hover { border-color: var(--accent); color: var(--accent); }
        .chart-empty {
          text-align: center; padding: 24px 0;
          font-size: 11px; color: var(--text-lo);
        }
        .chart-svg { display: block; }
        .cmp-insight {
          padding: 6px 12px; border-top: 1px solid var(--border);
          font-size: 11px; color: var(--text-md); line-height: 1.5;
        }
      `}</style>
    </div>
  );
}

// Helper: count how many times the head changes direction
function computeDirChanges(trail) {
  if (trail.length < 3) return 0;
  let changes = 0;
  for (let i = 2; i < trail.length; i++) {
    const prev = trail[i - 1] - trail[i - 2];
    const curr = trail[i]     - trail[i - 1];
    if (prev !== 0 && curr !== 0 && Math.sign(prev) !== Math.sign(curr)) changes++;
  }
  return changes;
}

function computeInsight(data) {
  if (data.length < 3) return '';
  const last = data[data.length - 1];
  const ratio = last.stmSteps > 0 ? (last.stmSteps / last.mtmSteps).toFixed(1) : '?';
  // Estimate O-class from growth
  const n1 = data[Math.floor(data.length * 0.4)];
  const n2 = data[data.length - 1];
  const stmGrowthRatio = n2.stmSteps / n1.stmSteps;
  const nRatio = n2.n / n1.n;
  const exp = Math.log(stmGrowthRatio) / Math.log(nRatio);
  const expLabel = exp > 1.6 ? 'O(n²)' : exp > 1.1 ? 'O(n log n)' : 'O(n)';

  return `At n=${last.n}: STM used ${last.stmSteps.toLocaleString()} steps vs MTM's ${last.mtmSteps.toLocaleString()} — a ${ratio}× overhead. ` +
    `STM growth empirically fits ${expLabel}.`;
}