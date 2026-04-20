import { useState } from 'react';
import { validateRegex } from '../utils/regexToENFA';
import { Play, ChevronRight, Zap, Minimize2, RotateCcw } from 'lucide-react';

const EXAMPLES = [
  { label: 'Ends with ab',       regex: '(a|b)*ab'        },
  { label: 'Contains 00',        regex: '(0|1)*00(0|1)*'  },
  { label: 'Starts with a',      regex: 'a(a|b)*'         },
  { label: 'Even length',        regex: '((a|b)(a|b))*'   },
  { label: 'a?b+ demo',          regex: 'a?b+'            },
];

const OPS = [
  ['a',    'Literal symbol'],
  ['a|b',  'Union (OR)'],
  ['ab',   'Concatenation'],
  ['a*',   'Kleene star (0+)'],
  ['a+',   'Plus (1+)'],
  ['a?',   'Optional (0 or 1)'],
  ['(…)',  'Grouping'],
];

const inputStyle = (error) => ({
  width: '100%',
  backgroundColor: 'var(--color-overlay)',
  border: `1px solid ${error ? 'var(--color-danger)' : 'var(--color-border)'}`,
  borderRadius: 'var(--radius)',
  padding: '8px 12px',
  fontSize: '13px',
  fontFamily: 'var(--font-mono)',
  color: 'var(--color-text-primary)',
  outline: 'none',
  transition: 'border-color 0.15s, box-shadow 0.15s',
  boxShadow: error ? '0 0 0 3px var(--color-danger-muted)' : 'none',
});

/**
 * RegexInput
 *
 * Props:
 *  onBuild(regex)   — called when user builds ε-NFA from current input
 *  onReset()        — called when user wants to clear pipeline + rebuild
 *  nextAction       — { label, icon, color, action } from App
 *  actionColor      — { bg, hover }
 *  isPipelineActive — true when ε-NFA is already built (pipeline in progress)
 */
export default function RegexInput({ onBuild, onReset, nextAction, actionColor, isPipelineActive, builtRegex }) {
  const [regex, setRegex] = useState(builtRegex || '');
  const [error, setError] = useState(null);

  // Show reset banner only when pipeline is active AND current input differs from what was built
  const showResetBanner = isPipelineActive && regex.trim() && regex.trim() !== (builtRegex ?? '').trim();

  const handleBuild = () => {
    const err = validateRegex(regex);
    if (err) { setError(err); return; }
    setError(null);
    try { onBuild(regex.trim()); }
    catch (e) { setError(e.message); }
  };

  const handleReset = () => {
    setError(null);
    onReset?.();
    if (regex.trim()) {
      const err = validateRegex(regex);
      if (!err) {
        try { onBuild(regex.trim()); }
        catch (e) { setError(e.message); }
      }
    }
  };

  const handleRegexChange = (val) => { setRegex(val); setError(null); };
  const handleExampleClick = (r)  => { setRegex(r);   setError(null); };

  const detectedAlpha = regex
    ? [...new Set(regex.split('').filter(c => !'()|*+?\\·'.includes(c)))].sort()
    : [];


  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div style={{ padding: '14px 16px 12px', borderBottom: '1px solid var(--color-border)', flexShrink: 0 }}>
        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)' }}>Regex Builder</div>
        <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>Thompson's Construction</div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

        {/* Operator reference */}
        <div>
          <div style={{ fontSize: '10px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-text-tertiary)', marginBottom: '8px' }}>
            Supported Operators
          </div>
          <div style={{ backgroundColor: 'var(--color-overlay)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            {OPS.map(([op, desc], i) => (
              <div key={op} style={{
                display: 'flex', alignItems: 'center', padding: '7px 12px', gap: '12px',
                borderBottom: i < OPS.length - 1 ? '1px solid var(--color-border)' : 'none',
              }}>
                <code style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--color-accent-text)', minWidth: '40px', flexShrink: 0 }}>{op}</code>
                <span style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>{desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Examples */}
        <div>
          <div style={{ fontSize: '10px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-text-tertiary)', marginBottom: '8px' }}>
            Quick Examples
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {EXAMPLES.map(({ label, regex: r }) => (
              <button
                key={r}
                onClick={() => handleExampleClick(r)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '8px 12px', backgroundColor: 'var(--color-overlay)',
                  border: '1px solid var(--color-border)', borderRadius: 'var(--radius)',
                  cursor: 'pointer', transition: 'all 0.15s', textAlign: 'left',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--color-accent)'; e.currentTarget.style.backgroundColor = 'var(--color-accent-muted)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.backgroundColor = 'var(--color-overlay)'; }}
              >
                <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>{label}</span>
                <code style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--color-accent-text)' }}>{r}</code>
              </button>
            ))}
          </div>
        </div>

        {/* Input + reset banner */}
        <div style={{ paddingBottom: showResetBanner ? '0' : '80px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '10px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-text-tertiary)', marginBottom: '0' }}>
            Enter Regex
          </div>
          <input
            value={regex}
            onChange={e => handleRegexChange(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && (showResetBanner ? handleReset() : handleBuild())}
            placeholder="e.g. (a|b)*ab"
            spellCheck={false}
            style={inputStyle(error)}
            onFocus={e => { if (!error) e.target.style.boxShadow = '0 0 0 3px var(--color-accent-muted)'; e.target.style.borderColor = 'var(--color-accent)'; }}
            onBlur={e => { if (!error) { e.target.style.boxShadow = 'none'; e.target.style.borderColor = 'var(--color-border)'; } }}
          />

          {error && (
            <div style={{ padding: '8px 10px', backgroundColor: 'var(--color-danger-muted)', border: '1px solid var(--color-danger-text)', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: 'var(--color-danger-text)', fontFamily: 'var(--font-mono)' }}>
              ⚠ {error}
            </div>
          )}
          {detectedAlpha.length > 0 && !error && (
            <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', fontFamily: 'var(--font-mono)' }}>
              Alphabet: {'{'}{detectedAlpha.join(', ')}{'}'}
            </div>
          )}

          {/* ── Reset banner — shown when pipeline is active and regex changed ── */}
          {showResetBanner && (
            <div style={{
              marginTop: '4px',
              padding: '10px 12px',
              backgroundColor: 'var(--color-warning-muted)',
              border: '1px solid var(--color-warning)',
              borderRadius: 'var(--radius)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}>
              <p style={{ fontSize: '11px', color: 'var(--color-warning-text)', lineHeight: 1.5, margin: 0 }}>
                ⚠ Pipeline already built for a previous regex. Reset to start fresh with the new input.
              </p>
              <button
                onClick={handleReset}
                style={{
                  width: '100%', height: '34px',
                  backgroundColor: 'var(--color-warning)',
                  color: '#fff',
                  border: 'none', borderRadius: 'var(--radius-sm)',
                  fontSize: '12px', fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px',
                  transition: 'opacity 0.15s',
                }}
                onMouseEnter={e => e.currentTarget.style.opacity = '0.88'}
                onMouseLeave={e => e.currentTarget.style.opacity = '1'}
              >
                <RotateCcw size={13} />
                Reset &amp; Build ε-NFA
              </button>
            </div>
          )}
        </div>

      </div>

      {/* ── Primary CTA (bottom) ── */}
      <div style={{ padding: '12px 16px', borderTop: '1px solid var(--color-border)', flexShrink: 0, backgroundColor: 'var(--color-panel)' }}>
        {/* Pipeline complete — show disabled completion badge */}
        {!nextAction?.action && isPipelineActive ? (
          <button
            disabled
            style={{
              width: '100%', height: '36px',
              backgroundColor: 'var(--color-success-muted)',
              color: 'var(--color-success-text)',
              border: '1px solid var(--color-success-muted)',
              borderRadius: 'var(--radius)', fontSize: '13px', fontWeight: 600,
              cursor: 'not-allowed', opacity: 0.75,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            }}
          >
            {nextAction?.label || '✓ Complete'}
          </button>

        /* Initial state — no pipeline built yet, show Build button */
        ) : !nextAction?.action ? (
          <button
            onClick={handleBuild}
            disabled={!regex.trim()}
            style={{
              width: '100%', height: '36px',
              backgroundColor: regex.trim() ? 'var(--color-accent)' : 'var(--color-overlay)',
              color: regex.trim() ? 'white' : 'var(--color-text-tertiary)',
              border: 'none', borderRadius: 'var(--radius)', fontSize: '13px', fontWeight: 600,
              cursor: regex.trim() ? 'pointer' : 'not-allowed',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
              transition: 'background 0.15s',
            }}
          >
            <Play size={13} />
            Build ε-NFA
          </button>
        ) : (
          <button
            onClick={nextAction.action}
            style={{
              width: '100%', height: '36px',
              backgroundColor: actionColor?.bg || 'var(--color-accent)',
              color: 'white',
              border: 'none', borderRadius: 'var(--radius)', fontSize: '13px', fontWeight: 600,
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
              transition: 'background 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.backgroundColor = actionColor?.hover || 'var(--color-accent-hover)'}
            onMouseLeave={e => e.currentTarget.style.backgroundColor = actionColor?.bg || 'var(--color-accent)'}
          >
            {nextAction.icon && <nextAction.icon size={13} />}
            {nextAction.label}
          </button>
        )}
      </div>
    </div>
  );
}
