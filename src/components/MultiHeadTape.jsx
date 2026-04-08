import React, { useMemo } from 'react';

export default function MultiHeadTape({ cells = {}, heads = [], state, halted, error }) {
  if (!heads || heads.length === 0) return null;

  const VISIBLE = 17;
  const HALF = Math.floor(VISIBLE / 2);
  
  // Anchor the camera to Head 1 so the tape follows the primary action
  const anchorHead = heads[0] || 0; 
  const start = anchorHead - HALF;

  const cellArr = Array.from({ length: VISIBLE }, (_, i) => {
    const pos = start + i;
    return { pos, sym: cells[pos] ?? 'B' };
  });

  const colors = ['var(--accent)', '#c084fc', '#4ade80', '#fbbf24'];

  return (
    <div className="ts-wrap" style={{ '--ac': '#94a3b8', marginTop: '16px' }}>
      <div className="ts-header" style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '10px' }}>
        <span style={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>
          Multi-Head TM (1 Tape, {heads.length} Heads)
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-lo)', background: 'var(--bg-row)', padding: '1px 5px', borderRadius: '3px' }}>
          {state}
        </span>
        {halted && (
          <span style={{ padding: '1px 6px', borderRadius: '3px', fontWeight: 600, background: error ? 'rgba(248,113,113,.1)' : 'rgba(134,239,172,.1)', color: error ? 'var(--err)' : 'var(--ok)' }}>
            {error ? '⚠ no transition' : `✓ halted`}
          </span>
        )}
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', color: 'var(--text-dim)' }}>
          Anchor@{anchorHead}
        </span>
      </div>
      
      <div style={{ position: 'relative', paddingTop: '28px', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '28px', bottom: 0, left: 0, width: '36px', background: 'linear-gradient(to right, var(--bg-card), transparent)', zIndex: 4, pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: '28px', bottom: 0, right: 0, width: '36px', background: 'linear-gradient(to left, var(--bg-card), transparent)', zIndex: 4, pointerEvents: 'none' }} />
        
        <div style={{ display: 'flex', gap: '3px' }}>
          {cellArr.map(({ pos, sym }) => {
            const isBlank = sym === 'B';
            // Find which heads are exactly on this cell position
            const headsHere = heads.map((hPos, idx) => hPos === pos ? idx : null).filter(h => h !== null);
            const isActive = headsHere.length > 0;
            
            return (
              <div key={pos} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                
                {/* Independent Head Markers */}
                <div style={{ display: 'flex', gap: '2px', height: '16px', alignItems: 'flex-end', justifyContent: 'center', width: '100%' }}>
                  {headsHere.map(headIdx => (
                    <div 
                      key={headIdx} 
                      style={{ 
                        fontSize: '9px', fontWeight: 800, padding: '1px 4px', 
                        borderRadius: '3px', color: '#1e293b',
                        backgroundColor: colors[headIdx % colors.length],
                        boxShadow: '0 2px 4px rgba(0,0,0,0.15)' 
                      }}
                    >
                      H{headIdx + 1}
                    </div>
                  ))}
                </div>

                {/* Shared Physical Tape Cell */}
                <div style={{
                  width: '32px', height: '30px', flexShrink: 0, background: 'var(--bg-app)',
                  border: '1px solid', borderColor: isActive ? '#94a3b8' : 'var(--border)',
                  borderRadius: '3px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: isActive ? '0 0 0 1px #94a3b8' : 'none',
                  backgroundColor: isActive ? 'color-mix(in srgb, #94a3b8 10%, var(--bg-app))' : 'var(--bg-app)'
                }}>
                  <span style={{ 
                    fontFamily: 'var(--font-mono)', fontSize: '13px', 
                    color: isActive ? 'var(--text-hi)' : (isBlank ? 'rgba(0,0,0,0.18)' : 'var(--text-hi)'),
                    fontWeight: isActive ? 700 : 400
                  }}>
                    {isBlank ? '·' : sym}
                  </span>
                </div>
                
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}