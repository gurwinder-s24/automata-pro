import { useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function MinStepPanel({ steps, currentStep, onStepChange, partitionMap, stats }) {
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
        <div style={{ fontSize:'11px', fontFamily:'var(--font-mono)', textAlign:'center', lineHeight:1.5 }}>Run DFA minimization<br/>to see Hopcroft steps</div>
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
            Hopcroft's Algorithm
          </span>
          <span style={{ fontSize:'11px', fontFamily:'var(--font-mono)', color:'var(--color-text-secondary)', backgroundColor:'var(--color-overlay)', border:'1px solid var(--color-border)', padding:'1px 8px', borderRadius:'999px' }}>
            {currentStep >= 0 ? currentStep + 1 : 0} / {steps.length}
          </span>
        </div>
        {/* Progress */}
        <div style={{ height:'3px', backgroundColor:'var(--color-overlay)', borderRadius:'999px', overflow:'hidden', marginBottom: stats ? '8px' : '0' }}>
          <div style={{ height:'100%', width:`${progress}%`, backgroundColor:'var(--color-purple)', borderRadius:'999px', transition:'width 0.4s ease' }}/>
        </div>
        {/* Stats */}
        {stats && (
          <div style={{ display:'flex', alignItems:'center', gap:'6px' }}>
            <span style={{ fontSize:'11px', fontFamily:'var(--font-mono)', color:'var(--color-text-secondary)', backgroundColor:'var(--color-overlay)', border:'1px solid var(--color-border)', padding:'2px 8px', borderRadius:'999px' }}>
              {stats.original} → <span style={{ color:'var(--color-purple-text)', fontWeight:700 }}>{stats.minimized}</span> states
            </span>
            {stats.original > stats.minimized && (
              <span style={{ fontSize:'11px', fontFamily:'var(--font-mono)', color:'var(--color-success-text)', backgroundColor:'var(--color-success-muted)', border:'1px solid var(--color-success)/20', padding:'2px 8px', borderRadius:'999px' }}>
                −{stats.original - stats.minimized} removed
              </span>
            )}
          </div>
        )}
      </div>

      {/* Nav */}
      <div style={{ display:'flex', gap:'6px', padding:'8px 14px', borderBottom:'1px solid var(--color-border)', flexShrink:0 }}>
        <button
          onClick={() => onStepChange(Math.max(0, currentStep - 1))}
          disabled={currentStep <= 0}
          style={{ flex:1, height:'28px', display:'flex', alignItems:'center', justifyContent:'center', gap:'4px', backgroundColor:'var(--color-overlay)', border:'1px solid var(--color-border)', borderRadius:'var(--radius-sm)', color: currentStep<=0?'var(--color-text-tertiary)':'var(--color-text-secondary)', fontSize:'11px', fontWeight:500, cursor:currentStep<=0?'not-allowed':'pointer', opacity:currentStep<=0?0.4:1, transition:'all 0.15s' }}
        >
          <ChevronLeft size={13}/> Prev
        </button>
        <button
          onClick={() => onStepChange(currentStep === -1 ? 0 : Math.min(steps.length - 1, currentStep + 1))}
          disabled={currentStep >= steps.length - 1}
          style={{ flex:1, height:'28px', display:'flex', alignItems:'center', justifyContent:'center', gap:'4px', backgroundColor:currentStep<steps.length-1?'var(--color-purple)':'var(--color-overlay)', border:'1px solid var(--color-border)', borderRadius:'var(--radius-sm)', color:currentStep>=steps.length-1?'var(--color-text-tertiary)':'white', fontSize:'11px', fontWeight:500, cursor:currentStep>=steps.length-1?'not-allowed':'pointer', opacity:currentStep>=steps.length-1?0.4:1, transition:'all 0.15s' }}
        >
          Next <ChevronRight size={13}/>
        </button>
      </div>

      {/* Partition map */}
      {partitionMap && Object.keys(partitionMap).length > 0 && (
        <div style={{ padding:'10px 14px', borderBottom:'1px solid var(--color-border)', backgroundColor:'var(--color-base)/30', flexShrink:0 }}>
          <div style={{ fontSize:'10px', fontWeight:600, letterSpacing:'0.08em', textTransform:'uppercase', color:'var(--color-text-tertiary)', marginBottom:'6px' }}>
            Equivalence Classes
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:'3px' }}>
            {Object.entries(partitionMap).map(([minState, origStates]) => (
              <div key={minState} style={{ display:'flex', alignItems:'center', gap:'8px', fontSize:'11px', fontFamily:'var(--font-mono)', backgroundColor:'var(--color-overlay)', border:'1px solid var(--color-border)', borderRadius:'var(--radius-sm)', padding:'4px 8px' }}>
                <span style={{ color:'var(--color-purple-text)', fontWeight:700, minWidth:'20px' }}>{minState}</span>
                <span style={{ color:'var(--color-text-tertiary)' }}>=</span>
                <span style={{ color:'var(--color-text-secondary)' }}>{`{${origStates.join(', ')}}`}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Steps */}
      <div ref={listRef} style={{ flex:1, overflowY:'auto' }}>
        {steps.map((step, i) => {
          const isActive = i === currentStep;
          const isDone   = i < currentStep;
          return (
            <div
              key={i}
              onClick={() => onStepChange(i)}
              style={{ padding:'10px 14px', borderBottom:'1px solid var(--color-border)', cursor:'pointer', transition:'background 0.1s', backgroundColor:isActive?'var(--color-purple-muted)':'transparent', borderLeft:`2px solid ${isActive?'var(--color-purple)':'transparent'}` }}
              onMouseEnter={e => { if(!isActive) e.currentTarget.style.backgroundColor='var(--color-overlay)'; }}
              onMouseLeave={e => { if(!isActive) e.currentTarget.style.backgroundColor='transparent'; }}
            >
              <div style={{ display:'flex', alignItems:'flex-start', gap:'8px' }}>
                <div style={{ width:'18px', height:'18px', borderRadius:'50%', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center', marginTop:'1px', fontSize:'9px', fontWeight:700, fontFamily:'var(--font-mono)', backgroundColor:isActive?'var(--color-purple)':isDone?'var(--color-success-muted)':'var(--color-overlay)', border:`1px solid ${isActive?'transparent':isDone?'var(--color-success)/30':'var(--color-border)'}`, color:isActive?'white':isDone?'var(--color-success-text)':'var(--color-text-tertiary)' }}>
                  {isDone ? '✓' : i + 1}
                </div>
                <p style={{ fontSize:'11px', fontFamily:'var(--font-mono)', color:isActive?'var(--color-purple-text)':'var(--color-text-secondary)', lineHeight:1.6, paddingTop:'1px' }}>
                  {step.description}
                </p>
              </div>

              {isActive && step.partitions && (
                <div style={{ marginTop:'8px', marginLeft:'26px', display:'flex', flexDirection:'column', gap:'3px' }}>
                  {step.partitions.map((p, j) => (
                    <div key={j} style={{ fontSize:'11px', fontFamily:'var(--font-mono)', color:'var(--color-text-secondary)', backgroundColor:'var(--color-base)', borderRadius:'var(--radius-sm)', padding:'4px 8px', border:'1px solid var(--color-border)' }}>
                      <span style={{ color:'var(--color-purple-text)', fontWeight:700, marginRight:'6px' }}>P{j+1}</span>
                      {'= {'}{p.join(', ')}{'}'}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
