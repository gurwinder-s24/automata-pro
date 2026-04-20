import { useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function StepPanel({ steps, currentStep, onStepChange }) {
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current && currentStep >= 0) {
      listRef.current.children[currentStep]?.scrollIntoView({ behavior:'smooth', block:'nearest' });
    }
  }, [currentStep]);

  if (!steps || steps.length === 0) {
    return (
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'100%', gap:'10px', color:'var(--color-text-tertiary)' }}>
        <div style={{ fontSize:'22px', lineHeight:1 }}>∅</div>
        <div style={{ fontSize:'11px', fontFamily:'var(--font-mono)', textAlign:'center', lineHeight:1.5 }}>Convert NFA to DFA<br/>to see construction steps</div>
      </div>
    );
  }

  const progress = currentStep >= 0 ? ((currentStep + 1) / steps.length) * 100 : 0;

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%' }}>
      {/* Header */}
      <div style={{ padding:'12px 14px', borderBottom:'1px solid var(--color-border)', flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'8px' }}>
          <span style={{ fontSize:'10px', fontWeight:600, letterSpacing:'0.08em', textTransform:'uppercase', color:'var(--color-text-tertiary)' }}>
            Construction Steps
          </span>
          <span style={{ fontSize:'11px', fontFamily:'var(--font-mono)', color:'var(--color-text-secondary)', backgroundColor:'var(--color-overlay)', border:'1px solid var(--color-border)', padding:'1px 8px', borderRadius:'999px' }}>
            {currentStep >= 0 ? currentStep + 1 : 0} / {steps.length}
          </span>
        </div>
        {/* Progress bar */}
        <div style={{ height:'3px', backgroundColor:'var(--color-overlay)', borderRadius:'999px', overflow:'hidden' }}>
          <div style={{ height:'100%', width:`${progress}%`, backgroundColor:'var(--color-accent)', borderRadius:'999px', transition:'width 0.4s ease' }}/>
        </div>
      </div>

      {/* Nav */}
      <div style={{ display:'flex', gap:'6px', padding:'8px 14px', borderBottom:'1px solid var(--color-border)', flexShrink:0 }}>
        <button
          onClick={() => onStepChange(Math.max(0, currentStep - 1))}
          disabled={currentStep <= 0}
          style={{
            flex:1, height:'28px', display:'flex', alignItems:'center', justifyContent:'center', gap:'4px',
            backgroundColor:'var(--color-overlay)', border:'1px solid var(--color-border)', borderRadius:'var(--radius-sm)',
            color: currentStep <= 0 ? 'var(--color-text-tertiary)' : 'var(--color-text-secondary)',
            fontSize:'11px', fontWeight:500, cursor: currentStep <= 0 ? 'not-allowed':'pointer',
            opacity: currentStep <= 0 ? 0.4 : 1, transition:'all 0.15s',
          }}
        >
          <ChevronLeft size={13}/> Prev
        </button>
        <button
          onClick={() => onStepChange(currentStep === -1 ? 0 : Math.min(steps.length - 1, currentStep + 1))}
          disabled={currentStep >= steps.length - 1}
          style={{
            flex:1, height:'28px', display:'flex', alignItems:'center', justifyContent:'center', gap:'4px',
            backgroundColor: currentStep < steps.length-1 ? 'var(--color-accent)' : 'var(--color-overlay)',
            border:'1px solid var(--color-border)', borderRadius:'var(--radius-sm)',
            color: currentStep >= steps.length-1 ? 'var(--color-text-tertiary)' : 'white',
            fontSize:'11px', fontWeight:500, cursor: currentStep >= steps.length-1 ? 'not-allowed':'pointer',
            opacity: currentStep >= steps.length-1 ? 0.4 : 1, transition:'all 0.15s',
          }}
        >
          Next <ChevronRight size={13}/>
        </button>
      </div>

      {/* Steps list */}
      <div ref={listRef} style={{ flex:1, overflowY:'auto' }}>
        {steps.map((step, i) => {
          const isActive = i === currentStep;
          const isDone   = i < currentStep;
          return (
            <div
              key={i}
              onClick={() => onStepChange(i)}
              style={{
                padding:'10px 14px',
                borderBottom:'1px solid var(--color-border)',
                cursor:'pointer',
                transition:'background 0.1s',
                backgroundColor: isActive ? 'var(--color-accent-muted)' : 'transparent',
                borderLeft: `2px solid ${isActive ? 'var(--color-accent)' : 'transparent'}`,
              }}
              onMouseEnter={e => { if(!isActive) e.currentTarget.style.backgroundColor='var(--color-overlay)'; }}
              onMouseLeave={e => { if(!isActive) e.currentTarget.style.backgroundColor='transparent'; }}
            >
              <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                {/* Indicator */}
                <div style={{
                  width:'18px', height:'18px', borderRadius:'50%', flexShrink:0,
                  display:'flex', alignItems:'center', justifyContent:'center',
                  fontSize:'9px', fontWeight:700, fontFamily:'var(--font-mono)',
                  backgroundColor: isActive ? 'var(--color-accent)' : isDone ? 'var(--color-success-muted)' : 'var(--color-overlay)',
                  border: `1px solid ${isActive ? 'transparent' : isDone ? 'var(--color-success)/30' : 'var(--color-border)'}`,
                  color: isActive ? 'white' : isDone ? 'var(--color-success-text)' : 'var(--color-text-tertiary)',
                }}>
                  {isDone ? '✓' : i + 1}
                </div>

                {/* Transition */}
                <code style={{ fontSize:'11px', fontFamily:'var(--font-mono)', color: isActive ? 'var(--color-text-primary)' : 'var(--color-text-secondary)' }}>
                  <span style={{ color:'var(--color-accent-text)' }}>{`{${step.from}}`}</span>
                  <span style={{ color:'var(--color-text-tertiary)', margin:'0 4px' }}>—</span>
                  <span style={{ color:'var(--color-warning-text)', fontWeight:700 }}>{step.symbol}</span>
                  <span style={{ color:'var(--color-text-tertiary)', margin:'0 4px' }}>→</span>
                  <span style={{ color:'var(--color-success-text)' }}>{`{${step.to}}`}</span>
                </code>
              </div>

              {isActive && (
                <div style={{
                  marginTop:'8px', marginLeft:'26px', fontSize:'11px', fontFamily:'var(--font-mono)',
                  color:'var(--color-text-secondary)', backgroundColor:'var(--color-base)',
                  border:'1px solid var(--color-border)', borderRadius:'var(--radius-sm)',
                  padding:'7px 10px', lineHeight:1.6,
                }}>
                  {step.description}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
