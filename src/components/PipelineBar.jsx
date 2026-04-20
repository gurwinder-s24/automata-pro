import { ChevronRight, Check } from 'lucide-react';

export default function PipelineBar({ stages, activeStage, onStageClick }) {
  return (
    <div style={{
      flexShrink: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '2px',
      padding: '0 24px',
      height: '40px',
      backgroundColor: 'var(--color-surface)',
      borderBottom: '1px solid var(--color-border)',
      overflowX: 'auto',
    }}>
      {stages.map((stage, i) => {
        const isActive = activeStage === stage.id;
        const isClickable = stage.available;

        return (
          <div key={stage.id} style={{ display: 'flex', alignItems: 'center' }}>
            <button
              onClick={() => isClickable && onStageClick(stage.id)}
              disabled={!isClickable}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                height: '26px',
                padding: '0 10px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: 500,
                fontFamily: 'var(--font-sans)',
                cursor: isClickable ? 'pointer' : 'not-allowed',
                transition: 'all 0.15s ease',
                border: 'none',
                whiteSpace: 'nowrap',
                backgroundColor: isActive
                  ? 'var(--color-accent-soft)'
                  : 'transparent',
                color: isActive
                  ? 'var(--color-accent-text)'
                  : stage.done
                  ? 'var(--color-success-text)'
                  : isClickable
                  ? 'var(--color-text-secondary)'
                  : 'var(--color-text-tertiary)',
                opacity: isClickable ? 1 : 0.5,
              }}
            >
              {/* Step indicator */}
              <span style={{
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '9px',
                fontWeight: 700,
                flexShrink: 0,
                backgroundColor: isActive
                  ? 'var(--color-accent)'
                  : stage.done
                  ? 'var(--color-success-muted)'
                  : 'var(--color-overlay)',
                border: stage.done && !isActive ? '1px solid var(--color-success)/30' : 'none',
                color: isActive
                  ? 'white'
                  : stage.done
                  ? 'var(--color-success-text)'
                  : 'var(--color-text-tertiary)',
              }}>
                {stage.done ? <Check size={8} strokeWidth={3} /> : i + 1}
              </span>
              {stage.label}
            </button>

            {i < stages.length - 1 && (
              <ChevronRight
                size={12}
                style={{
                  color: stage.done ? 'var(--color-success-text)' : 'var(--color-text-tertiary)',
                  opacity: stage.done ? 0.6 : 0.3,
                  margin: '0 1px',
                  flexShrink: 0,
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
