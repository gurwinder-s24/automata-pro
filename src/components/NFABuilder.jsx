import { useState, useCallback } from 'react';
import { Plus, X, Zap, Minimize2, ChevronRight } from 'lucide-react';

const PRESETS = {
  sample:       { label: 'Default Sample',        nfa: { states:['q0','q1','q2'], alphabet:['a','b'], start:'q0', accept:['q2'], transitions:{q0:{a:['q0','q1'],b:['q0']},q1:{a:[],b:['q2']},q2:{a:['q2'],b:['q2']}}, epsilon:{q0:[],q1:[],q2:[]} }},
  endsWith_ab:  { label: 'Ends with "ab"',         nfa: { states:['q0','q1','q2'], alphabet:['a','b'], start:'q0', accept:['q2'], transitions:{q0:{a:['q0','q1'],b:['q0']},q1:{a:[],b:['q2']},q2:{a:[],b:[]}}, epsilon:{q0:[],q1:[],q2:[]} }},
  evenZeros:    { label: 'Even number of 0s',      nfa: { states:['q0','q1'], alphabet:['0','1'], start:'q0', accept:['q0'], transitions:{q0:{'0':['q1'],'1':['q0']},q1:{'0':['q0'],'1':['q1']}}, epsilon:{q0:[],q1:[]} }},
  containsAB:   { label: 'Contains "ab" anywhere', nfa: { states:['q0','q1','q2'], alphabet:['a','b'], start:'q0', accept:['q2'], transitions:{q0:{a:['q0','q1'],b:['q0']},q1:{a:[],b:['q2']},q2:{a:['q2'],b:['q2']}}, epsilon:{q0:[],q1:[],q2:[]} }},
  epsilonDemo:  { label: 'ε-transition Demo',      nfa: { states:['q0','q1','q2','q3'], alphabet:['a','b'], start:'q0', accept:['q3'], transitions:{q0:{a:['q1'],b:[]},q1:{a:[],b:['q2']},q2:{a:[],b:[]},q3:{a:[],b:[]}}, epsilon:{q0:[],q1:[],q2:['q3'],q3:[]} }},
};

const S = {
  section: { marginBottom: '0' },
  label: { fontSize:'10px', fontWeight:600, letterSpacing:'0.08em', textTransform:'uppercase', color:'var(--color-text-tertiary)', display:'block', marginBottom:'8px' },
  chip: (color='accent', removable=false) => ({
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    padding: '3px 8px', borderRadius: '999px',
    fontSize: '11px', fontWeight: 600, fontFamily: 'var(--font-mono)',
    backgroundColor: color==='accent'?'var(--color-accent-muted)':color==='success'?'var(--color-success-muted)':'var(--color-elevated)',
    color: color==='accent'?'var(--color-accent-text)':color==='success'?'var(--color-success-text)':'var(--color-text-secondary)',
    border: `1px solid ${color==='accent'?'var(--color-accent-soft)':color==='success'?'var(--color-success)/20':'var(--color-border)'}`,
    cursor: removable ? 'default' : 'inherit',
  }),
  addRow: { display:'flex', gap:'6px', marginTop:'8px' },
  input: {
    flex:1, backgroundColor:'var(--color-overlay)', border:'1px solid var(--color-border)',
    borderRadius:'var(--radius)', padding:'6px 10px', fontSize:'12px', fontFamily:'var(--font-mono)',
    color:'var(--color-text-primary)', outline:'none',
  },
  addBtn: (color='accent') => ({
    width:'30px', height:'30px', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center',
    backgroundColor: color==='accent'?'var(--color-accent)':'var(--color-success)',
    color:'white', border:'none', borderRadius:'var(--radius)', cursor:'pointer',
  }),
  table: { width:'100%', borderCollapse:'collapse', fontSize:'11px', fontFamily:'var(--font-mono)' },
  th: { padding:'6px 8px', color:'var(--color-text-tertiary)', fontWeight:600, textAlign:'left', borderBottom:'1px solid var(--color-border)' },
  td: { padding:'5px 8px', borderBottom:'1px solid var(--color-border)/50', verticalAlign:'middle' },
  cell: {
    width:'100%', backgroundColor:'var(--color-base)', border:'1px solid var(--color-border)',
    borderRadius:'var(--radius-sm)', padding:'4px 6px', fontSize:'11px', fontFamily:'var(--font-mono)',
    color:'var(--color-accent-text)', outline:'none', textAlign:'center',
  },
};

function TransitionCell({ value, onCommit }) {
  const [raw, setRaw] = useState(value);
  useState(() => { setRaw(value); }, [value]);
  return (
    <input
      value={raw} placeholder="∅"
      onChange={e => setRaw(e.target.value)}
      onBlur={() => onCommit(raw)}
      onKeyDown={e => e.key === 'Enter' && e.target.blur()}
      style={S.cell}
    />
  );
}

export default function NFABuilder({ nfa, onNFAChange, nextAction, actionColor }) {
  const [newState, setNewState] = useState('');
  const [newSymbol, setNewSymbol] = useState('');

  const addState = () => {
    const s = newState.trim();
    if (!s || nfa.states.includes(s)) return;
    const t = { ...nfa.transitions };
    const e = { ...nfa.epsilon };
    t[s] = Object.fromEntries(nfa.alphabet.map(sym => [sym, []]));
    e[s] = [];
    onNFAChange({ ...nfa, states:[...nfa.states,s], transitions:t, epsilon:e });
    setNewState('');
  };

  const removeState = (toRemove) => {
    if (nfa.states.length <= 1) return;
    const states = nfa.states.filter(s => s !== toRemove);
    const transitions = {};
    const epsilon = {};
    states.forEach(s => {
      transitions[s] = {};
      nfa.alphabet.forEach(sym => { transitions[s][sym] = (nfa.transitions[s]?.[sym]||[]).filter(t => t!==toRemove); });
      epsilon[s] = (nfa.epsilon[s]||[]).filter(t => t!==toRemove);
    });
    onNFAChange({ ...nfa, states, start:nfa.start===toRemove?states[0]:nfa.start, accept:nfa.accept.filter(s=>s!==toRemove), transitions, epsilon });
  };

  const addSymbol = () => {
    const sym = newSymbol.trim();
    if (!sym || sym==='ε' || nfa.alphabet.includes(sym) || sym.length>3) return;
    const transitions = {};
    nfa.states.forEach(s => { transitions[s] = {...nfa.transitions[s], [sym]:[]}; });
    onNFAChange({ ...nfa, alphabet:[...nfa.alphabet,sym], transitions });
    setNewSymbol('');
  };

  const removeSymbol = (sym) => {
    if (nfa.alphabet.length<=1) return;
    const alphabet = nfa.alphabet.filter(s=>s!==sym);
    const transitions = {};
    nfa.states.forEach(s => { transitions[s]={}; alphabet.forEach(a=>{transitions[s][a]=nfa.transitions[s]?.[a]||[];}); });
    onNFAChange({ ...nfa, alphabet, transitions });
  };

  const commitTransition = useCallback((state, symbol, raw) => {
    const targets = raw.split(',').map(s=>s.trim()).filter(s=>nfa.states.includes(s));
    onNFAChange({ ...nfa, transitions:{...nfa.transitions,[state]:{...nfa.transitions[state],[symbol]:targets}} });
  }, [nfa, onNFAChange]);

  const commitEpsilon = useCallback((state, raw) => {
    const targets = raw.split(',').map(s=>s.trim()).filter(s=>nfa.states.includes(s));
    onNFAChange({ ...nfa, epsilon:{...nfa.epsilon,[state]:targets} });
  }, [nfa, onNFAChange]);

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', overflowY:'auto' }}>
      {/* Header */}
      <div style={{ padding:'14px 16px 12px', borderBottom:'1px solid var(--color-border)', flexShrink:0 }}>
        <div style={{ fontSize:'13px', fontWeight:600, color:'var(--color-text-primary)' }}>NFA Builder</div>
        <div style={{ fontSize:'11px', color:'var(--color-text-tertiary)', marginTop:'2px' }}>Define your automaton interactively</div>
      </div>

      <div style={{ flex:1, overflowY:'auto', padding:'14px 16px', display:'flex', flexDirection:'column', gap:'20px' }}>

        {/* Preset */}
        <div>
          <label style={S.label}>Load Preset</label>
          <select
            defaultValue=""
            onChange={e => { if(PRESETS[e.target.value]) onNFAChange(PRESETS[e.target.value].nfa); e.target.value=''; }}
            style={{ ...S.input, width:'100%', cursor:'pointer', appearance:'none' }}
          >
            <option value="" disabled>— Select a preset —</option>
            {Object.entries(PRESETS).map(([key,{label}]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>

        {/* States */}
        <div>
          <label style={S.label}>States (Q)</label>
          <div style={{ display:'flex', flexWrap:'wrap', gap:'5px' }}>
            {nfa.states.map(s => (
              <span key={s} style={S.chip('accent',true)}>
                {s}
                <button onClick={() => removeState(s)} style={{ background:'none',border:'none',cursor:'pointer',color:'var(--color-text-tertiary)',padding:0,lineHeight:1,display:'flex' }}>
                  <X size={10}/>
                </button>
              </span>
            ))}
          </div>
          <div style={S.addRow}>
            <input value={newState} onChange={e=>setNewState(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addState()} placeholder="e.g. q3" style={S.input}/>
            <button onClick={addState} style={S.addBtn('accent')}><Plus size={14}/></button>
          </div>
        </div>

        {/* Alphabet */}
        <div>
          <label style={S.label}>Alphabet (Σ)</label>
          <div style={{ display:'flex', flexWrap:'wrap', gap:'5px' }}>
            {nfa.alphabet.map(sym => (
              <span key={sym} style={S.chip('success',true)}>
                {sym}
                <button onClick={() => removeSymbol(sym)} style={{ background:'none',border:'none',cursor:'pointer',color:'var(--color-text-tertiary)',padding:0,lineHeight:1,display:'flex' }}>
                  <X size={10}/>
                </button>
              </span>
            ))}
          </div>
          <div style={S.addRow}>
            <input value={newSymbol} onChange={e=>setNewSymbol(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addSymbol()} placeholder="e.g. c" style={S.input}/>
            <button onClick={addSymbol} style={S.addBtn('success')}><Plus size={14}/></button>
          </div>
        </div>

        {/* Start & Accept */}
        <div>
          <label style={S.label}>Start & Accept States</label>
          <div style={{ backgroundColor:'var(--color-overlay)', borderRadius:'var(--radius)', border:'1px solid var(--color-border)', overflow:'hidden' }}>
            <table style={S.table}>
              <thead>
                <tr>
                  <th style={S.th}>State</th>
                  <th style={{...S.th,textAlign:'center'}}>Start</th>
                  <th style={{...S.th,textAlign:'center'}}>Accept</th>
                </tr>
              </thead>
              <tbody>
                {nfa.states.map(s => (
                  <tr key={s} style={{ transition:'background 0.1s' }}>
                    <td style={{...S.td, fontWeight:600, color:'var(--color-text-primary)'}}>
                      {s}
                      {nfa.start===s && <span style={{color:'var(--color-accent-text)',fontSize:'10px',marginLeft:'4px'}}>start</span>}
                      {nfa.accept.includes(s) && <span style={{color:'var(--color-success-text)',fontSize:'10px',marginLeft:'4px'}}>accept</span>}
                    </td>
                    <td style={{...S.td,textAlign:'center'}}>
                      <input type="radio" name="start" checked={nfa.start===s} onChange={()=>onNFAChange({...nfa,start:s})} style={{accentColor:'var(--color-accent)',width:'14px',height:'14px',cursor:'pointer'}}/>
                    </td>
                    <td style={{...S.td,textAlign:'center'}}>
                      <input type="checkbox" checked={nfa.accept.includes(s)} onChange={()=>onNFAChange({...nfa,accept:nfa.accept.includes(s)?nfa.accept.filter(x=>x!==s):[...nfa.accept,s]})} style={{accentColor:'var(--color-success)',width:'14px',height:'14px',cursor:'pointer'}}/>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Transitions */}
        <div style={{paddingBottom:'80px'}}>
          <label style={S.label}>Transition Function (δ)</label>
          <div style={{ fontSize:'10px', color:'var(--color-text-tertiary)', fontFamily:'var(--font-mono)', marginBottom:'8px' }}>
            Comma-separate states. Press Enter or click away to save.
          </div>
          <div style={{ backgroundColor:'var(--color-overlay)', borderRadius:'var(--radius)', border:'1px solid var(--color-border)', overflow:'auto' }}>
            <table style={S.table}>
              <thead>
                <tr>
                  <th style={{...S.th,minWidth:'50px'}}>δ</th>
                  {nfa.alphabet.map(sym=><th key={sym} style={{...S.th,textAlign:'center',color:'var(--color-accent-text)'}}>{sym}</th>)}
                  <th style={{...S.th,textAlign:'center',color:'var(--color-purple-text)'}}>ε</th>
                </tr>
              </thead>
              <tbody>
                {nfa.states.map(state=>(
                  <tr key={state}>
                    <td style={{...S.td,fontWeight:700,color:'var(--color-text-primary)',whiteSpace:'nowrap'}}>
                      {state}
                      {state===nfa.start&&<span style={{color:'var(--color-accent-text)',marginLeft:'3px',fontSize:'9px'}}>→</span>}
                      {nfa.accept.includes(state)&&<span style={{color:'var(--color-success-text)',marginLeft:'2px',fontSize:'9px'}}>*</span>}
                    </td>
                    {nfa.alphabet.map(sym=>(
                      <td key={sym} style={{...S.td,padding:'4px 5px'}}>
                        <TransitionCell
                          key={`${state}-${sym}-${(nfa.transitions[state]?.[sym]||[]).join(',')}`}
                          value={(nfa.transitions[state]?.[sym]||[]).join(',')}
                          onCommit={raw=>commitTransition(state,sym,raw)}
                        />
                      </td>
                    ))}
                    <td style={{...S.td,padding:'4px 5px'}}>
                      <TransitionCell
                        key={`${state}-eps-${(nfa.epsilon[state]||[]).join(',')}`}
                        value={(nfa.epsilon[state]||[]).join(',')}
                        onCommit={raw=>commitEpsilon(state,raw)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Dynamic action CTA */}
      <div style={{ padding:'12px 16px', borderTop:'1px solid var(--color-border)', flexShrink:0, backgroundColor:'var(--color-panel)' }}>
        <button
          onClick={nextAction?.action || undefined}
          disabled={!nextAction?.action}
          style={{
            width:'100%', height:'36px',
            backgroundColor: nextAction?.action ? (actionColor?.bg || 'var(--color-accent)') : 'var(--color-overlay)',
            color: nextAction?.action ? 'white' : 'var(--color-text-tertiary)',
            border:'none', borderRadius:'var(--radius)', fontSize:'13px', fontWeight:600,
            cursor: nextAction?.action ? 'pointer' : 'not-allowed',
            display:'flex', alignItems:'center', justifyContent:'center', gap:'8px',
            transition:'background 0.15s',
          }}
          onMouseEnter={e => { if(nextAction?.action) e.currentTarget.style.backgroundColor = actionColor?.hover || 'var(--color-accent-hover)'; }}
          onMouseLeave={e => { e.currentTarget.style.backgroundColor = nextAction?.action ? (actionColor?.bg || 'var(--color-accent)') : 'var(--color-overlay)'; }}
        >
          {nextAction?.icon && <nextAction.icon size={14}/>}
          {nextAction?.label || 'Convert NFA → DFA'}
        </button>
      </div>
    </div>
  );
}
