// src/components/StateGraph.jsx
import React, { useMemo, useState } from 'react';
import { parseTransitions } from '../utils/turingMachine';

// ── Layout ────────────────────────────────────────────────────────────────
const NR = 18;   // node radius

function layoutStates(stateList, W, H) {
  const n = stateList.length;
  if (n === 0) return {};
  if (n === 1) return { [stateList[0]]: { x: W / 2, y: H / 2 } };

  // For small graphs: use a wider ellipse so labels have room
  const cx = W / 2, cy = H / 2;
  const rx = Math.min(W / 2 - 52, 180);
  const ry = Math.min(H / 2 - 44, 100);

  const pos = {};
  stateList.forEach((s, i) => {
    const a = (2 * Math.PI * i) / n - Math.PI / 2;
    pos[s] = { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
  });
  return pos;
}

function computeEdgePath(fp, tp, bidiOffset) {
  // Self-loop
  if (Math.abs(fp.x - tp.x) < 1 && Math.abs(fp.y - tp.y) < 1) {
    return {
      d: `M ${fp.x - 9},${fp.y - NR + 2} C ${fp.x - 34},${fp.y - 60} ${fp.x + 34},${fp.y - 60} ${fp.x + 9},${fp.y - NR + 2}`,
      lx: fp.x, ly: fp.y - 58,
      isSelfLoop: true,
    };
  }

  const dx = tp.x - fp.x, dy = tp.y - fp.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  const ux = dx / len, uy = dy / len;
  const nx = -uy, ny = ux; // normal

  const sx = fp.x + ux * NR, sy = fp.y + uy * NR;
  const ex = tp.x - ux * NR, ey = tp.y - uy * NR;

  // Bidirectional edges curve to opposite sides
  const off = bidiOffset ?? 0;
  const mx = (sx + ex) / 2 + nx * off;
  const my = (sy + ey) / 2 + ny * off;

  return {
    d: `M ${sx},${sy} Q ${mx},${my} ${ex},${ey}`,
    lx: mx, ly: my,
    isSelfLoop: false,
  };
}

// ── Edge label formatter ───────────────────────────────────────────────────
function formatEdgeLabel(reads, writes, dirs, short = false) {
  if (short) {
    return reads + '/' + dirs;
  }
  return `${reads} → ${writes} / ${dirs}`;
}

// ── Tooltip ────────────────────────────────────────────────────────────────
function EdgeTooltip({ labels, x, y, visible }) {
  if (!visible || !labels.length) return null;
  const lineH = 14, pad = 6;
  const maxW = Math.max(...labels.map(l => l.length)) * 6.2 + pad * 2;
  const totalH = labels.length * lineH + pad * 2;
  const tx = Math.max(4, Math.min(x - maxW / 2, 9999));
  const ty = y - totalH - 6;

  return (
    <g>
      <rect x={tx} y={ty} width={maxW} height={totalH} rx="3"
        fill="var(--bg-card)" stroke="var(--border-hi)" strokeWidth="1" />
      {labels.map((l, i) => (
        <text key={i} x={tx + pad} y={ty + pad + i * lineH + 10}
          fontSize="9.5" fill="var(--text-hi)" fontFamily="JetBrains Mono, monospace">
          {l}
        </text>
      ))}
    </g>
  );
}

// ── Main component ─────────────────────────────────────────────────────────
export default function StateGraph({
  transitionText, numTapes, currentState,
  lastTransitionKey, haltStates, error,
  expanded = false,  // when in right panel, use more height
}) {
  const [hoveredEdge, setHoveredEdge] = useState(null);

  const W = expanded ? 480 : 540;
  const H = expanded ? 280 : 220;

  const { states, edges } = useMemo(() => {
    const tr = parseTransitions(transitionText, numTapes);
    const stSet = new Set();
    const eMap = {};   // edgeKey → array of { reads, writes, dirs } objects

    for (const [key, val] of Object.entries(tr)) {
      const [from, readStr] = key.split('|');
      stSet.add(from);
      stSet.add(val.nextState);
      const ek = `${from}|||${val.nextState}`;
      if (!eMap[ek]) eMap[ek] = [];
      eMap[ek].push({
        reads: readStr,
        writes: val.writes.join(','),
        dirs: val.dirs.join(''),
      });
    }

    const sl = [...stSet];
    const pos = layoutStates(sl, W, H);
    const edgeKeys = new Set(Object.keys(eMap));

    const edges = Object.entries(eMap).map(([ek, transitions]) => {
      // ✅ FIXED DESTRUCTURING BUG: Removed the extra comma
      const [from, to] = ek.split('|||'); 
      const fp = pos[from], tp = pos[to];
      if (!fp || !tp) return null;

      const isBidi = from !== to && edgeKeys.has(`${to}|||${from}`);
      const bidiOffset = isBidi ? (from < to ? 18 : -18) : 0;

      const { d, lx, ly, isSelfLoop } = computeEdgePath(fp, tp, bidiOffset);

      const shortLabels = transitions.map(t => formatEdgeLabel(t.reads, t.writes, t.dirs, true));
      const fullLabels  = transitions.map(t => formatEdgeLabel(t.reads, t.writes, t.dirs, false));

      const displayLabel = shortLabels.length <= 2
        ? shortLabels.join(' | ')
        : `${shortLabels[0]} +${shortLabels.length - 1}`;

      return {
        id: ek, from, to, d, lx, ly, isSelfLoop,
        displayLabel, fullLabels,
        count: transitions.length,
        reads: transitions.map(t => t.reads),
      };
    }).filter(Boolean);

    return { states: sl.map(s => ({ id: s, ...pos[s] })), edges };
  }, [transitionText, numTapes, W, H]);

  const activeFromState = lastTransitionKey?.split('|')[0];
  const activeReads     = lastTransitionKey?.split('|')[1];

  const isEdgeActive = (e) => {
    if (!activeFromState || !activeReads) return false;
    return e.from === activeFromState
      && e.to === currentState
      && e.reads.includes(activeReads);
  };

  const uniqueId = `sg_${numTapes}`;  // prevent marker ID collisions if multiple graphs

  return (
    <div className="sg-outer">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        style={{ display: 'block' }}
        onMouseLeave={() => setHoveredEdge(null)}
      >
        <defs>
          {/* ✅ UPDATED BASE MARKER COLOR to var(--text-lo) for better contrast */}
          <marker id={`${uniqueId}_arr`}        markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="var(--text-lo)"/></marker>
          <marker id={`${uniqueId}_arr_active`} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="var(--accent)"/></marker>
          <marker id={`${uniqueId}_arr_halt`}   markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="var(--ok)"/></marker>
          <marker id={`${uniqueId}_arr_err`}    markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="var(--err)"/></marker>
          <marker id={`${uniqueId}_arr_hover`}  markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="var(--text-md)"/></marker>
          <filter id={`${uniqueId}_glow`}>
            <feGaussianBlur stdDeviation="2.5" result="blur"/>
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        {/* ── Edges ── */}
        {edges.map((e) => {
          const active  = isEdgeActive(e);
          const isErr   = error && e.from === currentState;
          const isHalt  = haltStates.includes(e.to);
          const isHover = hoveredEdge === e.id;

          // ✅ UPDATED BASE STROKE COLOR to var(--text-lo)
          const stroke = isErr ? 'var(--err)'
            : active  ? 'var(--accent)'
            : isHover ? 'var(--text-md)'
            : isHalt  ? 'var(--ok)'
            : 'var(--text-lo)';

          const marker = `url(#${uniqueId}_${isErr ? 'arr_err' : active ? 'arr_active' : isHover ? 'arr_hover' : isHalt ? 'arr_halt' : 'arr'})`;

          const labelColor = isErr ? 'var(--err)'
            : active  ? 'var(--accent)'
            : isHover ? 'var(--text-md)'
            : 'var(--text-lo)';

          return (
            <g key={e.id}
              onMouseEnter={() => setHoveredEdge(e.id)}
              onMouseLeave={() => setHoveredEdge(null)}
              style={{ cursor: 'default' }}>

              {/* Hit area */}
              <path d={e.d} fill="none" stroke="transparent" strokeWidth="12" />

              {/* Visible edge */}
              <path
                d={e.d}
                fill="none"
                stroke={stroke}
                strokeWidth={active || isErr ? 2 : isHover ? 1.4 : 1}
                markerEnd={marker}
                filter={active ? `url(#${uniqueId}_glow)` : undefined}
                strokeDasharray={isHalt && !active ? '4 3' : undefined}
                style={{ opacity: isHalt && !active ? 0.6 : 1 }}
              />

              {/* Edge label */}
              <text
                x={e.lx}
                y={e.ly}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={active || isHover ? '8.5' : '7.5'}
                fontWeight={active ? '600' : '400'}
                fill={labelColor}
                fontFamily="JetBrains Mono, monospace"
                style={{ pointerEvents: 'none', userSelect: 'none' }}
              >
                {e.displayLabel.length > 24 ? e.displayLabel.slice(0, 22) + '…' : e.displayLabel}
              </text>

              {/* Tooltip on hover */}
              {isHover && e.fullLabels.length > 0 && (
                <EdgeTooltip
                  labels={e.fullLabels}
                  x={e.lx} y={e.ly}
                  visible={true}
                />
              )}
            </g>
          );
        })}

        {/* ── Nodes ── */}
        {states.map((s) => {
          const isActive = s.id === currentState;
          const isHalt   = haltStates.includes(s.id);
          const isErr    = error && isActive;

          const nodeStroke = isErr ? 'var(--err)'
            : isActive ? 'var(--accent)'
            : isHalt   ? 'var(--ok)'
            : 'var(--border-hi)';

          const nodeFill = isErr   ? 'rgba(252,165,165,.14)'  // faint coral
            : isActive ? 'var(--accent-dim)' 
            : isHalt   ? 'rgba(125,211,162,.14)'              // faint mint
            : 'var(--bg-card)';

          const textColor = isErr   ? 'var(--err)'
            : isActive ? 'var(--accent-lo)'
            : isHalt   ? 'var(--ok)'
            : 'var(--text-hi)';

          const nodeLabel = s.id.length > 6 ? s.id.slice(0, 5) + '…' : s.id;

          return (
            <g key={s.id} filter={isActive ? `url(#${uniqueId}_glow)` : undefined}>
              {/* Double circle for halt states */}
              {isHalt && (
                <circle cx={s.x} cy={s.y} r={NR + 5}
                  fill="none" stroke={nodeStroke} strokeWidth={0.7} opacity={0.45} />
              )}
              <circle
                cx={s.x} cy={s.y} r={NR}
                fill={nodeFill}
                stroke={nodeStroke}
                strokeWidth={isActive || isErr ? 2 : 1}
              />
              <text
                x={s.x} y={s.y + 0.5}
                textAnchor="middle" dominantBaseline="middle"
                fontSize={s.id.length > 4 ? '8' : '9'}
                fill={textColor}
                fontFamily="JetBrains Mono, monospace"
                fontWeight={isActive ? '700' : '500'}
                style={{ userSelect: 'none' }}
              >
                {nodeLabel}
              </text>
            </g>
          );
        })}
      </svg>

      <style>{`
        .sg-outer { width:100%; overflow:hidden; }
      `}</style>
    </div>
  );
}