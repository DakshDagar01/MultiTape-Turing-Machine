// src/components/ConfigPanel.jsx  — no presets section, just machine config
import React, { useState } from 'react';

const T_COLORS = ['var(--t0)','var(--t1)','var(--t2)','var(--t3)'];

function Section({ title, children, collapsible=false, defaultOpen=true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="sec">
      <div className={`sec-hdr ${collapsible ? 'sec-col' : ''}`}
        onClick={collapsible ? () => setOpen(o=>!o) : undefined}>
        <span className="sec-title">{title}</span>
        {collapsible && <span className="sec-chev">{open?'▾':'▸'}</span>}
      </div>
      {(!collapsible || open) && <div className="sec-body">{children}</div>}
    </div>
  );
}

export default function ConfigPanel({ config, setConfig, onInit }) {
  const setN = n => {
    const num = Math.min(4, Math.max(1, n));
    setConfig({ ...config, numTapes: num,
      tapeInputs: Array.from({ length: num }, (_, i) => config.tapeInputs[i] ?? '') });
  };
  const setTape = (i, v) => {
    const t = [...config.tapeInputs]; t[i] = v; setConfig({ ...config, tapeInputs: t });
  };

  return (
    <div className="cfg">

      <Section title="Machine" collapsible defaultOpen={true}>
        <label className="lbl">Tapes</label>
        <div className="stepper">
          <button onClick={() => setN(config.numTapes-1)}>−</button>
          <span>{config.numTapes}</span>
          <button onClick={() => setN(config.numTapes+1)}>+</button>
        </div>
        <label className="lbl" style={{marginTop:8}}>Initial State</label>
        <input className="inp" value={config.initialState}
          onChange={e => setConfig({...config, initialState:e.target.value})} placeholder="q0"/>
        <label className="lbl" style={{marginTop:8}}>Halt States</label>
        <input className="inp" value={config.haltStates.join(',')}
          onChange={e => setConfig({...config, haltStates:e.target.value.split(',').map(s=>s.trim())})}
          placeholder="accept,reject,done"/>
      </Section>

      <Section title="Tape Inputs" collapsible defaultOpen={true}>
        {Array.from({length:config.numTapes},(_,i) => (
          <div key={i} style={{marginBottom:i<config.numTapes-1?7:0}}>
            <label className="lbl" style={{color:T_COLORS[i%T_COLORS.length]}}>Tape {i+1}</label>
            <input className="inp" value={config.tapeInputs[i]??''}
              onChange={e => setTape(i,e.target.value)}
              placeholder="leave blank for empty tape"
              style={{borderLeftColor:T_COLORS[i%T_COLORS.length]}}/>
          </div>
        ))}
      </Section>

      <Section title="Transition Function">
        <p className="hint">
          <code>state r₁…rₙ w₁…wₙ d₁…dₙ next</code><br/>
          Dirs: <code>L R S</code> · Blank: <code>B</code>
        </p>
        <textarea className="txta" value={config.transitionText}
          onChange={e => setConfig({...config, transitionText:e.target.value})}
          spellCheck={false} rows={16}
          placeholder={'# comment\nq0 a B a a R R q1'}/>
      </Section>

      <div className="apply-row">
        <button className="apply-btn" onClick={() => onInit()}>↺ Apply & Reset</button>
      </div>

      <style>{`
        .cfg { display:flex; flex-direction:column; font-family:var(--font-ui); }
        .sec { border-bottom:1px solid var(--border); }
        .sec-hdr { display:flex; align-items:center; justify-content:space-between; padding:9px 14px 0; }
        .sec-col { cursor:pointer; padding-bottom:9px; }
        .sec-col:hover .sec-title { color:var(--text-md); }
        .sec-title { font-size:11px; font-weight:600; color:var(--text-lo); }
        .sec-chev  { font-size:10px; color:var(--text-dim); }
        .sec-body  { padding:8px 14px 12px; }
        .lbl { display:block; font-size:11px; font-weight:500; color:var(--text-lo); margin-bottom:4px; }
        .stepper { display:flex; align-items:center; width:fit-content; }
        .stepper button { width:26px; height:26px; background:var(--bg-card); border:1px solid var(--border-hi); color:var(--text-hi); font-size:14px; cursor:pointer; transition:all .12s; }
        .stepper button:first-child { border-radius:var(--radius) 0 0 var(--radius); }
        .stepper button:last-child  { border-radius:0 var(--radius) var(--radius) 0; }
        .stepper button:hover { background:var(--bg-row); }
        .stepper span { width:34px; height:26px; display:flex; align-items:center; justify-content:center; background:var(--bg-input); border:1px solid var(--border-hi); border-left:none; border-right:none; font-family:var(--font-mono); font-size:13px; font-weight:700; color:var(--accent); }
        .inp { width:100%; background:var(--bg-input); border:1px solid var(--border); border-left:2px solid var(--border-hi); color:var(--text-hi); border-radius:var(--radius); padding:6px 9px; font-family:var(--font-mono); font-size:11.5px; outline:none; transition:border-color .13s; }
        .inp:focus { border-color:var(--accent); }
        .hint { font-size:10.5px; color:var(--text-lo); line-height:1.9; margin-bottom:7px; padding:6px 9px; background:rgba(255,255,255,.02); border-left:2px solid var(--border-hi); border-radius:0 4px 4px 0; }
        .hint code { font-family:var(--font-mono); color:var(--text-md); font-size:10.5px; }
        .txta { width:100%; resize:vertical; min-height:200px; background:var(--bg-input); border:1px solid var(--border); color:var(--text-hi); border-radius:var(--radius); padding:9px; font-family:var(--font-mono); font-size:11px; line-height:1.75; outline:none; transition:border-color .13s; }
        .txta:focus { border-color:var(--accent); }
        .apply-row { padding:10px 14px; border-top:1px solid var(--border); }
        .apply-btn { width:100%; padding:9px; background:rgba(94,234,212,.08); border:1px solid rgba(94,234,212,.3); color:var(--accent); border-radius:var(--radius); font-family:var(--font-ui); font-size:12px; font-weight:600; cursor:pointer; transition:all .15s; }
        .apply-btn:hover { background:rgba(94,234,212,.14); border-color:var(--accent); }
        .apply-btn:active { transform:scale(.98); }
      `}</style>
    </div>
  );
}