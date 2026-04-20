import { useState } from 'react';
import { Play, X } from 'lucide-react';

export default function StringTester({ dfa, onPathChange }) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);

  const testString = () => {
    if (!dfa) return;
    let current = dfa.start;
    const path = [current];

    for (const char of input) {
      if (!dfa.alphabet?.includes(char)) {
        setResult({ accepted:false, path, reason:`'${char}' not in Σ = {${dfa.alphabet?.join(', ')}}` });
        onPathChange(path);
        return;
      }
      const next = dfa.transitions[current]?.[char];
      if (!next) {
        setResult({ accepted:false, path, reason:`No transition from {${current}} on '${char}'` });
        onPathChange(path);
        return;
      }
      current = next;
      path.push(current);
    }

    const accepted = dfa.accept.includes(current);
    setResult({ accepted, path, reason: accepted ? `Accepted at {${current}}` : `{${current}} is not an accept state` });
    onPathChange(path);
  };

  const clear = () => { setInput(''); setResult(null); onPathChange([]); };

  return (
    <div style={{ display:'flex', flexDirection:'column', backgroundColor:'var(--color-base)' }}>
      {/* Header */}
      <div style={{ padding:'10px 14px 8px', borderBottom:'1px solid var(--color-border)' }}>
        <div style={{ fontSize:'10px', fontWeight:600, letterSpacing:'0.08em', textTransform:'uppercase', color:'var(--color-text-tertiary)' }}>
          Test String
        </div>
      </div>

      <div style={{ padding:'10px 14px 12px', display:'flex', flexDirection:'column', gap:'10px' }}>
        {/* Input row */}
        <div style={{ display:'flex', gap:'6px' }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && testString()}
            placeholder={dfa ? `e.g. ${dfa.alphabet?.slice(0,3).join('')||'ab'}` : 'Convert NFA first'}
            disabled={!dfa}
            style={{
              flex:1, height:'32px', backgroundColor:'var(--color-overlay)', border:'1px solid var(--color-border)',
              borderRadius:'var(--radius)', padding:'0 10px', fontSize:'12px', fontFamily:'var(--font-mono)',
              color:'var(--color-text-primary)', outline:'none',
              opacity: dfa ? 1 : 0.4,
            }}
            onFocus={e => { e.target.style.borderColor='var(--color-accent)'; e.target.style.boxShadow='0 0 0 3px var(--color-accent-muted)'; }}
            onBlur={e => { e.target.style.borderColor='var(--color-border)'; e.target.style.boxShadow='none'; }}
          />
          <button
            onClick={testString}
            disabled={!dfa}
            style={{
              height:'32px', padding:'0 12px', backgroundColor:dfa?'var(--color-accent)':'var(--color-overlay)',
              border:'1px solid var(--color-border)', borderRadius:'var(--radius)', cursor:dfa?'pointer':'not-allowed',
              color:dfa?'white':'var(--color-text-tertiary)', fontSize:'12px', fontWeight:600,
              display:'flex', alignItems:'center', gap:'5px', flexShrink:0, opacity:dfa?1:0.4,
              transition:'background 0.15s',
            }}
          >
            <Play size={11}/>
            Run
          </button>
        </div>

        {/* Result */}
        {result && (
          <div style={{
            borderRadius:'var(--radius)', overflow:'hidden',
            border:`1px solid ${result.accepted?'var(--color-success)/25':'var(--color-danger)/25'}`,
            backgroundColor: result.accepted ? 'var(--color-success-muted)' : 'var(--color-danger-muted)',
          }}>
            {/* Result header */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'7px 10px', borderBottom:`1px solid ${result.accepted?'var(--color-success)/15':'var(--color-danger)/15'}` }}>
              <span style={{ fontSize:'12px', fontWeight:700, fontFamily:'var(--font-mono)', color:result.accepted?'var(--color-success-text)':'var(--color-danger-text)' }}>
                {result.accepted ? '✓ ACCEPTED' : '✕ REJECTED'}
              </span>
              <button onClick={clear} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--color-text-tertiary)', padding:'2px', display:'flex', lineHeight:1 }}>
                <X size={13}/>
              </button>
            </div>

            {/* Reason */}
            <div style={{ padding:'6px 10px 4px', fontSize:'11px', fontFamily:'var(--font-mono)', color:result.accepted?'var(--color-success-text)':'var(--color-danger-text)', opacity:0.8 }}>
              {result.reason}
            </div>

            {/* Path */}
            <div style={{ padding:'4px 10px 10px', display:'flex', flexWrap:'wrap', alignItems:'center', gap:'3px' }}>
              {result.path.map((state, i) => (
                <span key={i} style={{ display:'inline-flex', alignItems:'center', gap:'3px' }}>
                  <span style={{
                    fontSize:'10px', fontFamily:'var(--font-mono)', fontWeight:700, padding:'2px 7px', borderRadius:'999px',
                    backgroundColor: result.accepted && i===result.path.length-1 ? 'var(--color-success)/25' : 'var(--color-base)/50',
                    border: `1px solid ${result.accepted&&i===result.path.length-1?'var(--color-success)/30':'var(--color-border)'}`,
                    color: result.accepted&&i===result.path.length-1 ? 'var(--color-success-text)' : 'var(--color-text-secondary)',
                  }}>
                    {state}
                  </span>
                  {i < result.path.length-1 && (
                    <span style={{ fontSize:'10px', color:'var(--color-text-tertiary)' }}>→</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
