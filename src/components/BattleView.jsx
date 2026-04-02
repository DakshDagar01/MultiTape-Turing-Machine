// src/components/BattleView.jsx
// The split-screen "efficiency battle" — MTM top, gap indicator middle, STM bottom.
import React, { useMemo } from 'react';

const VISIBLE = 17;
const HALF = Math.floor(VISIBLE / 2);

// ── Tape strip ────────────────────────────────────────────────────────────
function TapeStrip({ cells = {}, head = 0, headTrail = [], accent, label, state, halted, error }) {
  const trailSet = useMemo(() => new Set(headTrail.slice(-50)), [headTrail]);
  const start = head - HALF;
  const cellArr = Array.from({ length: VISIBLE }, (_, i) => {
    const pos = start + i;
    return { pos, sym: cells[pos] ?? 'B' };
  });

  return (
    <div className="ts-wrap" style={{ '--ac': accent }}>
      <div className="ts-header">
        <span className="ts-label" style={{ color: accent }}>{label}</span>
        <span className="ts-state">{state}</span>
        {halted && (
          <span className={`ts-halt ${error ? 'ts-halt-err' : 'ts-halt-ok'}`}>
            {error ? '⚠ no transition' : `✓ ${state}`}
          </span>
        )}
        <span className="ts-pos">head@{head}</span>
      </div>
      <div className="ts-track-wrap">
        <div className="ts-fade ts-fade-l" />
        <div className="ts-fade ts-fade-r" />
        <div className="ts-head-arrow" style={{ left: `calc(${HALF} * 32px + ${HALF} * 3px + 16px - 6px)` }}>▼</div>
        <div className="ts-cells">
          {cellArr.map(({ pos, sym }) => {
            const isHead  = pos === head;
            const isTrail = trailSet.has(pos) && !isHead;
            const isBlank = sym === 'B';
            return (
              <div key={pos} className={`ts-cell ${isHead ? 'ts-head' : ''} ${isTrail ? 'ts-trail' : ''} ${isBlank ? 'ts-blank' : ''}`}>
                <span className="ts-sym">{isBlank ? '·' : sym}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Gap indicator ─────────────────────────────────────────────────────────
function GapIndicator({ mtmSteps, stmSteps, mtmDist, stmDist }) {
  const ratio = mtmSteps > 0 ? (stmSteps / mtmSteps) : 0;
  const stepGap = stmSteps - mtmSteps;

  return (
    <div className="gap-bar">
      <div className="gap-side gap-side-mtm">
        <span className="gap-label">MTM</span>
        <span className="gap-steps gap-mtm">{mtmSteps}</span>
        <span className="gap-sublabel">steps</span>
        <span className="gap-dist">{mtmDist} cells</span>
      </div>
      <div className="gap-center">
        <div className="gap-badge">
          {ratio >= 1 ? <><span className="gap-ratio">{ratio.toFixed(1)}×</span><span className="gap-slower"> slower</span></> : <span className="gap-equal">equal</span>}
        </div>
        <div className="gap-diff">
          {stepGap > 0 ? `+${stepGap.toLocaleString()} extra steps` : stepGap < 0 ? `${stepGap} steps` : 'same steps'}
        </div>
      </div>
      <div className="gap-side gap-side-stm">
        <span className="gap-label">STM</span>
        <span className="gap-steps gap-stm">{stmSteps}</span>
        <span className="gap-sublabel">steps</span>
        <span className="gap-dist">{stmDist} cells</span>
      </div>
    </div>
  );
}

// ── Complexity chart with crossover highlight ─────────────────────────────
function ComplexityChart({ data, onRunBenchmark, isRunning, isCustom }) {
  const W = 340, H = 160, PADL = 36, PADB = 22, PADR = 8, PADT = 12;
  const iW = W - PADL - PADR, iH = H - PADT - PADB;

  const maxSteps = data.length ? Math.max(...data.map(d => Math.max(d.stmSteps, d.mtmSteps)), 1) : 100;
  const maxN     = data.length ? Math.max(...data.map(d => d.n), 1) : 10;

  const toX = n => PADL + (n / maxN) * iW;
  const toY = s => PADT + iH - (s / maxSteps) * iH;

  const stmPts = data.map(d => ({ x: toX(d.n), y: toY(d.stmSteps), n: d.n, s: d.stmSteps }));
  const mtmPts = data.map(d => ({ x: toX(d.n), y: toY(d.mtmSteps), n: d.n, s: d.mtmSteps }));

  const stmPath = stmPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const mtmPath = mtmPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');

  // Shaded region between curves (STM above MTM = overhead)
  const shadePath = data.length > 1
    ? stmPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
      + ' ' + [...mtmPts].reverse().map((p, i) => `${i === 0 ? 'L' : 'L'}${p.x},${p.y}`).join(' ') + ' Z'
    : '';

  // Crossover: find where STM significantly diverges (ratio > 2)
  const crossoverIdx = data.findIndex(d => d.mtmSteps > 0 && d.stmSteps / d.mtmSteps > 2);
  const crossoverPt  = crossoverIdx >= 0 ? stmPts[crossoverIdx] : null;

  const yTicks = [0, 0.5, 1].map(f => ({ v: Math.round(f * maxSteps), y: toY(f * maxSteps) }));
  const xTicks = data.filter((_, i) => i % 2 === 0);

  return (
    <div className="chart-wrap">
      <div className="chart-header">
        <span className="chart-title">Steps vs Input Length (n)</span>
        <button className="bench-btn" onClick={onRunBenchmark} disabled={isRunning}>
          {isRunning ? '⟳ Running…' : '⟳ Benchmark'}
        </button>
      </div>
      {data.length === 0 ? (
        <div className="chart-empty">Click Benchmark to plot STM vs MTM complexity curves</div>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
          <defs>
            <linearGradient id="shade-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb923c" stopOpacity="0.15"/>
              <stop offset="100%" stopColor="#fb923c" stopOpacity="0.03"/>
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {yTicks.map(({ v, y }) => (
            <g key={v}>
              <line x1={PADL} y1={y} x2={W - PADR} y2={y} stroke="var(--border)" strokeWidth="0.6" strokeDasharray="3 3" />
              <text x={PADL - 4} y={y + 3.5} textAnchor="end" fontSize="8" fill="var(--text-dim)" fontFamily="JetBrains Mono, monospace">
                {v > 999 ? `${(v/1000).toFixed(1)}k` : v}
              </text>
            </g>
          ))}
          {xTicks.map(d => (
            <text key={d.n} x={toX(d.n)} y={H - PADB + 10} textAnchor="middle" fontSize="8" fill="var(--text-dim)" fontFamily="JetBrains Mono, monospace">{d.n}</text>
          ))}

          {/* Axes */}
          <line x1={PADL} y1={PADT} x2={PADL} y2={H - PADB} stroke="var(--border-hi)" strokeWidth="1" />
          <line x1={PADL} y1={H - PADB} x2={W - PADR} y2={H - PADB} stroke="var(--border-hi)" strokeWidth="1" />

          {/* Overhead shading */}
          {shadePath && <path d={shadePath} fill="url(#shade-grad)" />}

          {/* STM curve */}
          <path d={stmPath} fill="none" stroke="#fb923c" strokeWidth="2" strokeLinejoin="round" />
          {stmPts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="3" fill="#fb923c" />)}

          {/* MTM curve */}
          <path d={mtmPath} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" />
          {mtmPts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="3" fill="var(--accent)" />)}

          {/* Crossover marker */}
          {crossoverPt && (
            <g>
              <line x1={crossoverPt.x} y1={PADT} x2={crossoverPt.x} y2={H - PADB} stroke="#fbbf24" strokeWidth="1" strokeDasharray="4 2" />
              <text x={crossoverPt.x + 3} y={PADT + 9} fontSize="8" fill="#fbbf24" fontFamily="Inter, sans-serif">diverges</text>
            </g>
          )}

          {/* Legend */}
          <rect x={W - 80} y={PADT + 2} width="7" height="7" rx="1" fill="#fb923c" />
          {/* ✅ FIXED: Dynamic legend label */}
          <text x={W - 70} y={PADT + 9} fontSize="8" fill="#fb923c" fontFamily="Inter, sans-serif">STM {isCustom ? '' : 'O(n²)'}</text>
          
          <rect x={W - 80} y={PADT + 14} width="7" height="7" rx="1" fill="var(--accent)" />
          {/* ✅ FIXED: Dynamic legend label */}
          <text x={W - 70} y={PADT + 21} fontSize="8" fill="var(--accent)" fontFamily="Inter, sans-serif">MTM {isCustom ? '' : 'O(n)'}</text>
        </svg>
      )}

      {data.length > 0 && (() => {
        const last = data[data.length - 1];
        const r = last.mtmSteps > 0 ? (last.stmSteps / last.mtmSteps).toFixed(1) : '?';
        const n1 = data[Math.floor(data.length * 0.35)];
        const n2 = last;
        const exp = n1 && n2 && n1.n > 0 && n2.n > n1.n
          ? Math.log(n2.stmSteps / n1.stmSteps) / Math.log(n2.n / n1.n)
          : 0;
        const cls = exp > 1.7 ? 'O(n²)' : exp > 1.2 ? 'O(n log n)' : 'O(n)';
        return (
          <div className="chart-insight">
            At n={last.n}: STM used <strong style={{color:'#fb923c'}}>{last.stmSteps.toLocaleString()}</strong> steps vs
            MTM's <strong style={{color:'var(--accent)'}}>{last.mtmSteps.toLocaleString()}</strong> — <strong style={{color:'var(--warn)'}}>{r}× overhead</strong>.
            STM growth fits <strong>{cls}</strong> empirically.
          </div>
        );
      })()}
    </div>
  );
}

// ── Metrics summary table ─────────────────────────────────────────────────
function MetricsTable({ mtmMachine, stm, isCustom }) { // ✅ Added isCustom prop
  const rows = [
    {
      metric: 'Time Complexity',
      mtm: <span style={{color:'var(--accent)', fontWeight:700}}>{isCustom ? 'Variable' : 'O(n)'}</span>,
      stm: <span style={{color:'#fb923c', fontWeight:700}}>{isCustom ? 'Variable' : 'O(n²)'}</span>,
      why: isCustom ? 'Custom algorithms have varying time complexities.' : 'MTM heads move in parallel; STM must zigzag back and forth',
    },
    {
      metric: 'Steps taken',
      mtm: <span style={{color:'var(--accent)', fontWeight:700}}>{mtmMachine?.stepCount ?? 0}</span>,
      stm: <span style={{color:'#fb923c', fontWeight:700}}>{stm?.stepCount ?? 0}</span>,
      why: isCustom ? 'Difference depends on your specific custom logic.' : 'Each comparison/copy requires a full traversal on STM',
    },
    {
      metric: 'Head distance',
      mtm: <span style={{color:'var(--accent)', fontWeight:700}}>
        {mtmMachine?.tapes?.reduce((s,t)=>s+(t.totalHeadDistance??0),0) ?? 0}
      </span>,
      stm: <span style={{color:'#fb923c', fontWeight:700}}>{stm?.tape?.totalHeadDistance ?? 0}</span>,
      why: isCustom ? 'Depends on how much the head needs to scan.' : 'STM head travels the full tape repeatedly; MTM heads stay local',
    },
    {
      metric: 'Direction reversals',
      mtm: <span style={{color:'var(--accent)', fontWeight:700}}>
        {computeDirChanges(mtmMachine?.tapes?.[0]?.history?.map(h=>h.head) ?? [])}
      </span>,
      stm: <span style={{color:'#fb923c', fontWeight:700}}>
        {computeDirChanges(stm?.tape?.headTrail ?? [])}
      </span>,
      why: isCustom ? 'Depends on the specific algorithms implemented.' : 'The STM must reverse direction once per character processed',
    },
  ];

  return (
    <div className="mt-wrap">
      <table className="metrics-table">
        <thead>
          <tr>
            <th>Metric</th>
            <th style={{color:'var(--accent)'}}>MTM</th>
            <th style={{color:'#fb923c'}}>STM</th>
            <th>Why the difference</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.metric}>
              <td className="mt-metric">{row.metric}</td>
              <td className="mt-val">{row.mtm}</td>
              <td className="mt-val">{row.stm}</td>
              <td className="mt-why">{row.why}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function computeDirChanges(trail) {
  if (!trail || trail.length < 3) return 0;
  let n = 0;
  for (let i = 2; i < trail.length; i++) {
    const p = Math.sign(trail[i-1] - trail[i-2]);
    const c = Math.sign(trail[i]   - trail[i-1]);
    if (p !== 0 && c !== 0 && p !== c) n++;
  }
  return n;
}

// ── Main BattleView export ────────────────────────────────────────────────
export default function BattleView({
  mtmMachine, mtmConfig,
  stm, stmConfig, isSupported,
  benchmarkData, onRunBenchmark, isBenchmarking,
  onInitBoth, onStepBoth, onRunBoth, onToggleBoth,
  bothRunning, bothHalted,
}) {

  // ✅ NEW: Determine if this is a custom user machine
  const isCustom = stmConfig?.description === 'Custom Single-Tape Implementation';

  if (!isSupported) {
    return (
      <div className="bv-unsupported">
        <span className="bv-uns-icon">⚡</span>
        <div>
          <div className="bv-uns-title">Comparison Mode Not Available</div>
          <div className="bv-uns-sub">To race a Single-Tape Machine against the Multi-Tape Machine, go to the <b>Settings</b> tab and provide custom STM transitions!</div>
        </div>
      </div>
    );
  }

  const mtmSteps = mtmMachine?.stepCount ?? 0;
  const stmSteps = stm?.stepCount ?? 0;
  const mtmDist  = mtmMachine?.tapes?.reduce((s,t) => s + (t.totalHeadDistance ?? 0), 0) ?? 0;
  const stmDist  = stm?.tape?.totalHeadDistance ?? 0;

  const mtmTape  = mtmMachine?.tapes?.[0];
  const mtmTrail = mtmTape?.history?.slice(-50).map(h => h.head) ?? [];
  const stmTrail = stm?.tape?.headTrail ?? [];

  return (
    <div className="bv">
      {/* ── Controls ── */}
      <div className="bv-controls">
        <button className="bv-btn" onClick={onInitBoth}>↺ Reset</button>
        <button className="bv-btn bv-btn-step" onClick={onStepBoth} disabled={bothHalted}>Step ▸</button>
        <button className={`bv-btn ${bothRunning ? 'bv-btn-pause' : 'bv-btn-run'}`}
          onClick={onToggleBoth} disabled={bothHalted}>
          {bothRunning ? '⏸ Pause' : '▶ Run'}
        </button>
        <button className="bv-btn" onClick={onRunBoth} disabled={bothHalted}>▶▶ Finish</button>
      </div>

      {/* ── MTM section ── */}
      <div className="bv-section bv-section-mtm">
        {/* ✅ FIXED: Dynamic Label */}
        <div className="bv-section-label bv-label-mtm">Multi-Tape TM {isCustom ? '' : '— O(n)'}</div>
        {mtmTape && (
          <TapeStrip cells={mtmTape.cells} head={mtmTape.head} headTrail={mtmTrail}
            accent="var(--accent)" label="Tape 1" state={mtmMachine?.state}
            halted={mtmMachine?.halted} error={mtmMachine?.error} />
        )}
        {mtmMachine?.tapes?.[1] && (
          <TapeStrip cells={mtmMachine.tapes[1].cells} head={mtmMachine.tapes[1].head}
            headTrail={mtmMachine.tapes[1].history?.slice(-50).map(h=>h.head) ?? []}
            accent="var(--t3)" label="Tape 2" state={mtmMachine?.state} />
        )}
      </div>

      {/* ── Gap indicator ── */}
      <GapIndicator mtmSteps={mtmSteps} stmSteps={stmSteps} mtmDist={mtmDist} stmDist={stmDist} />

      {/* ── STM section ── */}
      <div className="bv-section bv-section-stm">
        {/* ✅ FIXED: Dynamic Label */}
        <div className="bv-section-label bv-label-stm">Single-Tape TM {isCustom ? '' : '— O(n²)'}</div>
        {stm && (
          <TapeStrip cells={stm.tape.cells} head={stm.tape.head} headTrail={stmTrail}
            accent="#fb923c" label="Tape" state={stm.state}
            halted={stm.halted} error={stm.error} />
        )}
      </div>

      {/* ── Metrics table ── */}
      <MetricsTable mtmMachine={mtmMachine} stm={stm} isCustom={isCustom} /> {/* ✅ Pass prop */}

      {/* ── Complexity chart ── */}
      <ComplexityChart data={benchmarkData} onRunBenchmark={onRunBenchmark} isRunning={isBenchmarking} isCustom={isCustom} /> {/* ✅ Pass prop */}

      <style>{`
        .bv { display:flex; flex-direction:column; gap:10px; }

        .bv-unsupported {
          display:flex; align-items:center; gap:14px; padding:20px;
          background:var(--bg-card); border:1px solid var(--border); border-radius:var(--radius);
        }
        .bv-uns-icon { font-size:28px; }
        .bv-uns-title { font-size:13px; font-weight:600; color:var(--text-hi); margin-bottom:4px; }
        .bv-uns-sub { font-size:11px; color:var(--text-lo); }

        .bv-controls { display:flex; gap:6px; }
        .bv-btn { flex:1; padding:7px 8px; border:1px solid var(--border-hi); border-radius:var(--radius); background:var(--bg-card); color:var(--text-md); font-family:var(--font-ui); font-size:11px; font-weight:500; cursor:pointer; transition:all .13s; white-space:nowrap; }
        .bv-btn:disabled { opacity:.3; cursor:not-allowed; }
        .bv-btn:not(:disabled):hover { background:var(--bg-row); color:var(--text-hi); }
        .bv-btn-step  { border-color:rgba(94,234,212,.3); color:var(--accent); }
        .bv-btn-run   { border-color:rgba(134,239,172,.3); color:var(--ok); }
        .bv-btn-pause { border-color:rgba(251,191,36,.3); color:var(--warn); }

        /* MTM/STM sections */
        .bv-section { background:var(--bg-card); border:1px solid var(--border); border-radius:var(--radius); padding:10px; display:flex; flex-direction:column; gap:7px; }
        .bv-section-mtm { border-color:rgba(94,234,212,.2); }
        .bv-section-stm { border-color:rgba(251,146,60,.2); }
        .bv-section-label { font-size:10px; font-weight:700; letter-spacing:.5px; text-transform:uppercase; padding-bottom:6px; border-bottom:1px solid var(--border); }
        .bv-label-mtm { color:var(--accent); }
        .bv-label-stm { color:#fb923c; }

        /* Tape strip */
        .ts-wrap { display:flex; flex-direction:column; gap:4px; }
        .ts-header { display:flex; align-items:center; gap:7px; font-size:10px; }
        .ts-label { font-weight:700; font-size:10px; }
        .ts-state { font-family:var(--font-mono); font-size:10px; color:var(--text-lo); background:var(--bg-row); padding:1px 5px; border-radius:3px; }
        .ts-halt { padding:1px 6px; border-radius:3px; font-size:10px; font-weight:600; }
        .ts-halt-ok  { background:rgba(134,239,172,.1); color:var(--ok); }
        .ts-halt-err { background:rgba(248,113,113,.1); color:var(--err); }
        .ts-pos { margin-left:auto; font-family:var(--font-mono); font-size:9px; color:var(--text-dim); }
        .ts-track-wrap { position:relative; padding-top:14px; overflow:hidden; }
        .ts-head-arrow { position:absolute; top:1px; font-size:10px; color:var(--ac); transform:translateX(-50%); pointer-events:none; z-index:5; filter:drop-shadow(0 0 3px var(--ac)); line-height:1; }
        .ts-fade { position:absolute; top:14px; bottom:0; width:36px; pointer-events:none; z-index:4; }
        .ts-fade-l { left:0; background:linear-gradient(to right, var(--bg-card), transparent); }
        .ts-fade-r { right:0; background:linear-gradient(to left, var(--bg-card), transparent); }
        .ts-cells { display:flex; gap:3px; }
        .ts-cell { width:32px; height:30px; flex-shrink:0; background:var(--bg-app); border:1px solid var(--border); border-radius:3px; display:flex; align-items:center; justify-content:center; transition:background .1s; }
        .ts-head { border-color:var(--ac); background:color-mix(in srgb,var(--ac) 13%,var(--bg-app)); box-shadow:0 0 0 1px var(--ac); }
        .ts-trail { background:color-mix(in srgb,var(--ac) 8%,var(--bg-app)); border-color:color-mix(in srgb,var(--ac) 22%,var(--border)); }
        .ts-blank .ts-sym { opacity:.18; }
        .ts-head .ts-sym { color:var(--ac) !important; font-weight:700; }
        .ts-sym { font-family:var(--font-mono); font-size:13px; color:var(--text-hi); }

        /* Gap indicator */
        .gap-bar { display:grid; grid-template-columns:1fr auto 1fr; background:var(--bg-panel); border:1px solid var(--border); border-radius:var(--radius); overflow:hidden; }
        .gap-side { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:8px 10px; gap:1px; }
        .gap-side-mtm { border-right:1px solid var(--border); }
        .gap-side-stm { border-left:1px solid var(--border); }
        .gap-label { font-size:9px; font-weight:700; letter-spacing:.8px; text-transform:uppercase; color:var(--text-dim); }
        .gap-steps { font-family:var(--font-mono); font-size:20px; font-weight:800; line-height:1; }
        .gap-mtm { color:var(--accent); }
        .gap-stm { color:#fb923c; }
        .gap-sublabel { font-size:9px; color:var(--text-dim); }
        .gap-dist { font-size:9px; font-family:var(--font-mono); color:var(--text-lo); }
        .gap-center { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:8px 14px; gap:3px; }
        .gap-badge { display:flex; align-items:baseline; gap:2px; }
        .gap-ratio { font-family:var(--font-mono); font-size:18px; font-weight:800; color:var(--warn); }
        .gap-slower { font-size:10px; color:var(--text-lo); }
        .gap-equal { font-family:var(--font-mono); font-size:14px; color:var(--text-lo); }
        .gap-diff { font-size:9px; color:var(--text-lo); font-family:var(--font-mono); text-align:center; }

        /* Metrics table */
        .mt-wrap { background:var(--bg-card); border:1px solid var(--border); border-radius:var(--radius); overflow:hidden; }
        .metrics-table { width:100%; border-collapse:collapse; font-size:11px; }
        .metrics-table th { background:var(--bg-row); color:var(--text-lo); font-weight:600; font-size:10px; padding:6px 10px; border-bottom:1px solid var(--border); text-align:left; }
        .metrics-table td { padding:6px 10px; border-bottom:1px solid rgba(255,255,255,.03); vertical-align:top; }
        .metrics-table tr:last-child td { border-bottom:none; }
        .mt-metric { color:var(--text-md); font-weight:500; white-space:nowrap; }
        .mt-val { font-family:var(--font-mono); text-align:center; }
        .mt-why { color:var(--text-lo); font-size:10px; }

        /* Chart */
        .chart-wrap { background:var(--bg-card); border:1px solid var(--border); border-radius:var(--radius); overflow:hidden; }
        .chart-header { display:flex; align-items:center; justify-content:space-between; padding:8px 12px; border-bottom:1px solid var(--border); }
        .chart-title { font-size:11px; font-weight:600; color:var(--text-md); }
        .bench-btn { padding:3px 10px; border:1px solid var(--border-hi); border-radius:4px; background:var(--bg-row); color:var(--text-md); font-family:var(--font-ui); font-size:11px; cursor:pointer; transition:all .13s; }
        .bench-btn:hover:not(:disabled) { border-color:var(--accent); color:var(--accent); }
        .bench-btn:disabled { opacity:.5; cursor:wait; }
        .chart-empty { text-align:center; padding:24px; font-size:11px; color:var(--text-lo); }
        .chart-insight { padding:7px 12px; border-top:1px solid var(--border); font-size:11px; color:var(--text-md); line-height:1.6; }
      `}</style>
    </div>
  );
}