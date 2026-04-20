import React, { useRef } from 'react';
import { Settings2, Regex, Sun, Moon } from 'lucide-react';
import { useAutomatonStore } from '../../store/useAutomatonStore';

export function Header({ theme, onToggleTheme }) {
  const { inputMode, setInputMode, setActiveTab, activeTab, enfa, dfa, minDfa } = useAutomatonStore();

  // Remember the last active tab for each mode so we can restore it on switch-back
  const lastTab = useRef({ builder: 'builder', regex: 'enfa' });

  const handleModeChange = (mode) => {
    if (mode === inputMode) return; // already in this mode, no-op

    // Save current tab for the mode we're leaving
    lastTab.current[inputMode] = activeTab;

    // Switch mode
    setInputMode(mode);

    // Restore the tab this mode was last on (fall back to sensible defaults)
    const remembered = lastTab.current[mode];
    if (mode === 'builder') {
      setActiveTab(remembered || 'builder');
    } else {
      // regex mode: only restore if the tab makes sense given current state
      const validRegexTabs = ['enfa', 'nfa', 'dfa', 'minDfa'];
      setActiveTab(validRegexTabs.includes(remembered) ? remembered : (enfa ? 'enfa' : 'builder'));
    }
  };

  return (
    <header style={{
      height: '52px',
      flexShrink: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingLeft: '20px',
      paddingRight: '16px',
      backgroundColor: 'var(--color-panel)',
      borderBottom: '1px solid var(--color-border)',
      zIndex: 30,
      gap: '12px',
    }}>
      {/* ── Brand ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
        <div style={{
          width: '28px', height: '28px', borderRadius: '7px',
          background: 'linear-gradient(135deg, var(--color-accent) 0%, #8b5cf6 100%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          boxShadow: '0 2px 8px var(--color-accent-soft)',
        }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="3" cy="7" r="2.5" stroke="white" strokeWidth="1.5"/>
            <circle cx="11" cy="3" r="2.5" stroke="white" strokeWidth="1.5"/>
            <circle cx="11" cy="11" r="2.5" stroke="white" strokeWidth="1.5"/>
            <path d="M5.5 6L9 4M5.5 8L9 10" stroke="white" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
        </div>
        <div>
          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-primary)', lineHeight: 1.2, letterSpacing: '-0.01em' }}>
            Automata Pro
          </div>
          <div style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', fontFamily: 'var(--font-mono)', lineHeight: 1.2, marginTop: '1px' }}>
            NFA · DFA · Minimization
          </div>
        </div>
      </div>

      {/* ── Right side: Mode switcher + theme toggle ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>

        {/* Builder / Regex toggle */}
        <div style={{
          display: 'flex', alignItems: 'center',
          backgroundColor: 'var(--color-overlay)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius)',
          padding: '3px', gap: '2px',
        }}>
          {[
            { id: 'builder', label: 'Builder', Icon: Settings2 },
            { id: 'regex',   label: 'Regex',   Icon: Regex   },
          ].map(({ id, label, Icon }) => {
            const isActive = inputMode === id;
            return (
              <button
                key={id}
                onClick={() => handleModeChange(id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  height: '28px', padding: '0 12px',
                  borderRadius: 'calc(var(--radius) - 2px)',
                  fontSize: '12px', fontWeight: 500,
                  fontFamily: 'var(--font-sans)',
                  cursor: 'pointer', transition: 'all 0.15s ease', border: 'none',
                  backgroundColor: isActive ? 'var(--color-accent)' : 'transparent',
                  color: isActive ? 'white' : 'var(--color-text-secondary)',
                  boxShadow: isActive ? 'var(--shadow-sm)' : 'none',
                }}
              >
                <Icon size={12} />
                <span className="hide-on-mobile">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Dark / Light theme toggle */}
        <button
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          style={{
            width: '34px', height: '34px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backgroundColor: 'var(--color-overlay)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius)',
            color: 'var(--color-text-secondary)',
            cursor: 'pointer', transition: 'all 0.15s ease', flexShrink: 0,
          }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--color-text-primary)'; e.currentTarget.style.backgroundColor = 'var(--color-elevated)'; }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--color-text-secondary)'; e.currentTarget.style.backgroundColor = 'var(--color-overlay)'; }}
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>
    </header>
  );
}
