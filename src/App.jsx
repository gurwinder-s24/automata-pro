import React, { useMemo, useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Minimize2, ChevronRight, ChevronLeft, Play, Copy, Check, RotateCcw } from 'lucide-react';

import { useAutomatonStore } from './store/useAutomatonStore';
import { Header } from './components/layout/Header';
import { Button } from './components/ui/button';

import NFABuilder from './components/NFABuilder';
import RegexInput from './components/RegexInput';
import GraphView from './components/GraphView';
import StepPanel from './components/StepPanel';
import MinStepPanel from './components/MinStepPanel';
import StringTester from './components/StringTester';

import { nfaToFlowData, dfaToFlowData } from './utils/graphLayout';
import { nfaToRegex } from './utils/nfaToRegex';

export default function App() {
  const store = useAutomatonStore();
  const {
    inputMode, nfa, enfa, nfaClean, dfa, minDfa,
    activeTab, currentStep, minStep, highlightedNodes, pathNodes, builtRegex,
    setActiveTab, setCurrentStep, setMinStep, setHighlightedNodes, setPathNodes,
    handleBuildFromRegex, handleConvert, handleMinimize,
    resetAll, resetRegexCanvas, resetBuilderCanvas,
  } = store;

  // ── Theme ──────────────────────────────────────────────────────────
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);
  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');

  // ── Sidebar open/close state ───────────────────────────────────────
  const [leftOpen,  setLeftOpen]  = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  // ── Graph data ─────────────────────────────────────────────────────
  const enfaFlow   = useMemo(() => enfa    ? nfaToFlowData(enfa)  : null, [enfa]);
  const nfaFlow    = useMemo(() => { const s = inputMode === 'regex' ? nfaClean : nfa; return s ? nfaToFlowData(s) : null; }, [nfa, nfaClean, inputMode]);
  const dfaFlow    = useMemo(() => dfa    ? dfaToFlowData(dfa, highlightedNodes, pathNodes) : null, [dfa, highlightedNodes, pathNodes]);
  const minDfaFlow = useMemo(() => minDfa ? dfaToFlowData(minDfa, [], pathNodes) : null, [minDfa, pathNodes]);

  const currentFlow = () => ({ enfa: enfaFlow, nfa: nfaFlow, dfa: dfaFlow, minDfa: minDfaFlow, builder: nfaFlow }[activeTab] ?? nfaFlow);
  const { nodes, edges } = currentFlow() || { nodes: [], edges: [] };

  // ── Pipeline ───────────────────────────────────────────────────────
  const pipelineStages = [
    ...(inputMode === 'regex' ? [{ id: 'enfa',   label: 'ε-NFA',   available: !!enfa,   done: !!enfa   }] : []),
    { id: 'nfa',    label: inputMode === 'regex' ? 'NFA' : 'Builder', available: true,     done: inputMode === 'regex' ? !!nfaClean : true },
    { id: 'dfa',    label: 'DFA',    available: !!dfa,    done: !!dfa    },
    { id: 'minDfa', label: 'Min-DFA',available: !!minDfa, done: !!minDfa },
  ];
  const handlePipelineClick = (id) => {
    if (id === 'nfa') setActiveTab(inputMode === 'regex' ? 'nfa' : 'builder');
    else setActiveTab(id);
  };

  // ── Step / path handlers ───────────────────────────────────────────
  const handleStepChange = (idx) => {
    setCurrentStep(idx);
    setPathNodes([]);
    if (dfa && idx >= 0) setHighlightedNodes([dfa.steps[idx].from, dfa.steps[idx].to]);
    else setHighlightedNodes([]);
  };
  const handleMinStepChange = (idx) => { setMinStep(idx); setHighlightedNodes([]); setPathNodes([]); };
  const handlePathChange    = (path) => { setPathNodes(path); setHighlightedNodes([]); if (path.length > 0) setCurrentStep(-1); };

  const activeDFA = activeTab === 'minDfa' ? minDfa : dfa;
  const dfaStats  = dfa    ? { states: dfa.states.length } : null;
  const minStats  = minDfa ? { original: minDfa.originalStateCount, minimized: minDfa.minimizedStateCount } : null;

  // ── Dynamic "next step" action ──────────────────────────────────────
  const nextAction = useMemo(() => {
    if (inputMode === 'regex') {
      if (!enfa)
        return { label: 'Build ε-NFA',    icon: Play,         color: 'accent',  action: null };
      if (!nfaClean || activeTab === 'enfa')
        return { label: 'ε-NFA → NFA',    icon: ChevronRight, color: 'purple',  action: () => setActiveTab('nfa') };
      if (!dfa || activeTab === 'nfa')
        return { label: 'NFA → DFA',      icon: Zap,          color: 'accent',  action: handleConvert };
      if (!minDfa || activeTab === 'dfa')
        return { label: 'DFA → Min-DFA',  icon: Minimize2,    color: 'warning', action: handleMinimize };
      return   { label: '✓ Minimized',    icon: null,         color: 'success', action: null };
    } else {
      if (!dfa || activeTab === 'builder')
        return { label: 'Convert NFA → DFA', icon: Zap,       color: 'accent',  action: handleConvert };
      if (!minDfa || activeTab === 'dfa')
        return { label: 'DFA → Min-DFA',  icon: Minimize2,    color: 'warning', action: handleMinimize };
      return   { label: '✓ Minimized',    icon: null,         color: 'success', action: null };
    }
  }, [inputMode, enfa, nfaClean, dfa, minDfa, activeTab]);

  const btnColor = {
    accent:  { bg: 'var(--color-accent)',  hover: 'var(--color-accent-hover)' },
    purple:  { bg: 'var(--color-purple)',  hover: '#7c3aed'                   },
    warning: { bg: 'var(--color-warning)', hover: '#d97706'                   },
    success: { bg: 'var(--color-success)', hover: 'var(--color-success)'      },
  };
  const actionColor = btnColor[nextAction.color] || btnColor.accent;

  // ── Sidebar toggle button (reusable) ──────────────────────────────
  const SideToggle = ({ side, open, onToggle }) => (
    <button
      onClick={onToggle}
      title={open ? `Collapse ${side} panel` : `Open ${side} panel`}
      style={{
        position: 'absolute',
        [side === 'left' ? 'right' : 'left']: -20,
        top: '50%',
        transform: 'translateY(-50%)',
        zIndex: 30,
        width: 20,
        height: 48,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--color-panel)',
        border: '1px solid var(--color-border)',
        borderLeft:  side === 'right' ? 'none' : undefined,
        borderRight: side === 'left'  ? 'none' : undefined,
        borderRadius: side === 'left' ? '0 6px 6px 0' : '6px 0 0 6px',
        cursor: 'pointer',
        color: 'var(--color-text-tertiary)',
        transition: 'color 0.15s, background 0.15s',
      }}
      onMouseEnter={e => { e.currentTarget.style.color = 'var(--color-text-primary)'; e.currentTarget.style.backgroundColor = 'var(--color-elevated)'; }}
      onMouseLeave={e => { e.currentTarget.style.color = 'var(--color-text-tertiary)'; e.currentTarget.style.backgroundColor = 'var(--color-panel)'; }}
    >
      {side === 'left'
        ? (open ? <ChevronLeft size={12}/> : <ChevronRight size={12}/>)
        : (open ? <ChevronRight size={12}/> : <ChevronLeft size={12}/>)
      }
    </button>
  );

  return (
    <div
      data-theme={theme}
      style={{ height: '100vh', width: '100vw', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--color-surface)', color: 'var(--color-text-primary)', overflow: 'hidden' }}
    >
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--color-overlay)', color: 'var(--color-text-primary)',
            border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)',
            fontSize: '12px', fontFamily: 'var(--font-sans)', padding: '10px 14px', boxShadow: 'var(--shadow-lg)',
          },
          success: { iconTheme: { primary: 'var(--color-success)', secondary: 'transparent' } },
          error:   { iconTheme: { primary: 'var(--color-danger)',  secondary: 'transparent' } },
        }}
      />

      <Header theme={theme} onToggleTheme={toggleTheme} />
      <RegexDisplayBar
        inputMode={inputMode}
        builtRegex={builtRegex}
        nfa={nfa}
      />

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>

        {/* ── LEFT SIDEBAR (collapsible) ── */}
        <div style={{ display: 'flex', flexShrink: 0, position: 'relative' }}>
          <AnimatePresence initial={false}>
            {leftOpen && (
              <motion.div
                key="left-panel"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 300, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: 'easeInOut' }}
                style={{ overflow: 'hidden', backgroundColor: 'var(--color-panel)', borderRight: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', zIndex: 10 }}
              >
                <div style={{ width: 300, display: 'flex', flexDirection: 'column', height: '100%' }}>
                  {inputMode === 'builder'
                    ? <NFABuilder nfa={nfa} onNFAChange={(n) => { store.setNfa(n); store.resetFrom('nfa'); }} nextAction={nextAction} actionColor={actionColor} />
                    : <RegexInput
                        onBuild={handleBuildFromRegex}
                        onReset={resetAll}
                        nextAction={nextAction}
                        actionColor={actionColor}
                        isPipelineActive={!!enfa}
                        builtRegex={builtRegex}
                      />
                  }
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <SideToggle side="left" open={leftOpen} onToggle={() => setLeftOpen(o => !o)} />
        </div>

        {/* ── CENTER CANVAS ── */}
        <div style={{ flex: 1, position: 'relative', backgroundColor: 'var(--color-base)', minWidth: 0 }}>

          {/* Floating tab bar */}
          <div style={{
            position: 'absolute', top: '14px', left: '50%', transform: 'translateX(-50%)',
            zIndex: 20, display: 'flex', alignItems: 'center', gap: '4px',
            backgroundColor: 'var(--color-panel)', border: '1px solid var(--color-border)',
            borderRadius: '999px', padding: '4px', boxShadow: 'var(--shadow-lg)',
            maxWidth: 'calc(100% - 40px)',
          }}>
            {inputMode === 'regex' && (
              <CanvasTab id="enfa" active={activeTab} label="ε-NFA" badge={enfa?.states?.length} available={!!enfa} color="purple" onClick={() => enfa && setActiveTab('enfa')} />
            )}
            <CanvasTab id={inputMode === 'regex' ? 'nfa' : 'builder'} active={activeTab} label="NFA" badge={inputMode === 'regex' ? nfaClean?.states?.length : nfa.states.length} available={true} color="accent" onClick={() => setActiveTab(inputMode === 'regex' ? 'nfa' : 'builder')} />
            <CanvasTab id="dfa"    active={activeTab} label="DFA"     badge={dfaStats?.states}       available={!!dfa}    color="success" onClick={() => dfa    && setActiveTab('dfa')}    />
            <CanvasTab id="minDfa" active={activeTab} label="Min-DFA" badge={minDfa?.states?.length} available={!!minDfa} color="warning" onClick={() => minDfa && setActiveTab('minDfa')} />

            {nextAction.action && (
              <>
                <div style={{ width: '1px', height: '20px', backgroundColor: 'var(--color-border)', margin: '0 2px', flexShrink: 0 }} />
                <button
                  onClick={nextAction.action}
                  style={{
                    background: actionColor.bg, color: 'white', height: '28px',
                    padding: '0 14px', borderRadius: '999px', fontSize: '12px', fontWeight: 600,
                    border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center',
                    gap: '6px', flexShrink: 0, transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = actionColor.hover}
                  onMouseLeave={e => e.currentTarget.style.background = actionColor.bg}
                >
                  {nextAction.icon && <nextAction.icon size={12} />}
                  <span style={{ whiteSpace: 'nowrap' }}>{nextAction.label}</span>
                </button>
              </>
            )}

            {/* Reset Canvas — mode-specific, always visible */}
            <div style={{ width: '1px', height: '20px', backgroundColor: 'var(--color-border)', margin: '0 2px', flexShrink: 0 }} />
            <button
              onClick={() => inputMode === 'regex' ? resetRegexCanvas() : resetBuilderCanvas()}
              title={inputMode === 'regex' ? 'Reset regex pipeline' : 'Reset builder pipeline'}
              style={{
                width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: '999px', border: 'none', cursor: 'pointer', flexShrink: 0,
                background: 'transparent', color: 'var(--color-text-tertiary)', transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--color-danger-muted)'; e.currentTarget.style.color = 'var(--color-danger-text)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--color-text-tertiary)'; }}
            >
              <RotateCcw size={13} />
            </button>
          </div>

          {/* Graph */}
          <div style={{ width: '100%', height: '100%', minHeight: 0 }}>
            {nodes.length > 0
              ? <GraphView nodes={nodes} edges={edges} />
              : <EmptyState activeTab={activeTab} inputMode={inputMode} />
            }
          </div>
        </div>

        {/* ── RIGHT SIDEBAR (collapsible) ── */}
        <div style={{ display: 'flex', flexShrink: 0, position: 'relative' }}>
          <SideToggle side="right" open={rightOpen} onToggle={() => setRightOpen(o => !o)} />

          <AnimatePresence initial={false}>
            {rightOpen && (
              <motion.div
                key="right-panel"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 300, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: 'easeInOut' }}
                style={{ overflow: 'hidden', backgroundColor: 'var(--color-panel)', borderLeft: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', zIndex: 10 }}
              >
                <div style={{ width: 300, display: 'flex', flexDirection: 'column', height: '100%' }}>
                  {/* Steps panel */}
                  <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', borderBottom: '1px solid var(--color-border)' }}>
                    {activeTab === 'minDfa'
                      ? <MinStepPanel steps={minDfa?.steps || []} currentStep={minStep} onStepChange={handleMinStepChange} partitionMap={minDfa?.partitionMap} stats={minStats} />
                      : <StepPanel steps={dfa?.steps || []} currentStep={currentStep} onStepChange={handleStepChange} />
                    }
                  </div>
                  {/* String tester */}
                  <div style={{ flexShrink: 0 }}>
                    <StringTester
                      dfa={activeDFA ? { ...activeDFA, alphabet: (inputMode === 'regex' ? enfa?.alphabet : nfa.alphabet) || [] } : null}
                      onPathChange={handlePathChange}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}

/* ── Canvas Tab ───────────────────────────────────────────────────── */
function CanvasTab({ id, active, label, badge, available, color, onClick }) {
  const isActive = active === id;
  const colorMap = {
    purple:  { bg: 'var(--color-purple-muted)',  text: 'var(--color-purple-text)',  badge: 'var(--color-purple-muted)',  badgeT: 'var(--color-purple-text)'  },
    accent:  { bg: 'var(--color-accent-muted)',  text: 'var(--color-accent-text)',  badge: 'var(--color-accent-soft)',   badgeT: 'var(--color-accent-text)'  },
    success: { bg: 'var(--color-success-muted)', text: 'var(--color-success-text)', badge: 'var(--color-success-muted)', badgeT: 'var(--color-success-text)' },
    warning: { bg: 'var(--color-warning-muted)', text: 'var(--color-warning-text)', badge: 'var(--color-warning-muted)', badgeT: 'var(--color-warning-text)' },
  };
  const c = colorMap[color];
  return (
    <button
      onClick={onClick}
      disabled={!available}
      style={{
        display: 'flex', alignItems: 'center', gap: '5px',
        height: '28px', padding: '0 10px', borderRadius: '999px',
        fontSize: '12px', fontWeight: 500, cursor: available ? 'pointer' : 'not-allowed',
        border: 'none', whiteSpace: 'nowrap', transition: 'all 0.15s ease',
        opacity: available ? 1 : 0.35, flexShrink: 0,
        backgroundColor: isActive ? c.bg   : 'transparent',
        color:           isActive ? c.text : 'var(--color-text-secondary)',
      }}
    >
      {label}
      {badge !== undefined && (
        <span style={{
          backgroundColor: c.badge, color: isActive ? c.badgeT : 'var(--color-text-tertiary)',
          fontSize: '10px', fontWeight: 700, fontFamily: 'var(--font-mono)',
          padding: '0 5px', borderRadius: '999px', lineHeight: '16px',
          display: 'inline-flex', alignItems: 'center',
        }}>{badge}</span>
      )}
    </button>
  );
}

/* ── Empty State ──────────────────────────────────────────────────── */
function EmptyState({ activeTab, inputMode }) {
  const messages = {
    enfa:    'Enter a regex and click Build ε-NFA',
    nfa:     inputMode === 'regex' ? 'Build ε-NFA first' : 'Your NFA graph will appear here',
    builder: 'Your NFA graph will appear here',
    dfa:     'Click Convert to run subset construction',
    minDfa:  'Click Minimize on the DFA view',
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '14px', color: 'var(--color-text-tertiary)' }}>
      <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: 'var(--color-overlay)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="5" cy="12" r="3"/><circle cx="19" cy="5" r="3"/><circle cx="19" cy="19" r="3"/>
          <path d="M8 11.5l8-5M8 12.5l8 5"/>
        </svg>
      </div>
      <p style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', textAlign: 'center', maxWidth: '220px', lineHeight: 1.6 }}>
        {messages[activeTab] || messages.builder}
      </p>
    </div>
  );
}

/* ── RegexDisplayBar ──────────────────────────────────────────────── */
/**
 * Replaces the old PipelineBar. Shows the regex currently in use:
 *  - Regex mode: the user's input regex (stored as builtRegex)
 *  - Builder mode: derives regex from the NFA via state elimination
 */
function RegexDisplayBar({ inputMode, builtRegex, nfa }) {
  const [copied, setCopied] = useState(false);

  // For builder mode, derive regex from the NFA (memoized by nfa reference)
  const derivedRegex = useMemo(() => {
    if (inputMode !== 'builder') return null;
    try { return nfaToRegex(nfa); }
    catch { return null; }
  }, [inputMode, nfa]);

  const displayRegex = inputMode === 'regex' ? builtRegex : derivedRegex;
  const label        = inputMode === 'regex' ? 'Regex in use' : 'Equivalent Regex';

  const handleCopy = () => {
    if (!displayRegex) return;
    navigator.clipboard.writeText(displayRegex).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div style={{
      flexShrink: 0,
      height: 36,
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      padding: '0 20px',
      backgroundColor: 'var(--color-panel)',
      borderBottom: '1px solid var(--color-border)',
      overflow: 'hidden',
    }}>
      {/* Label */}
      <span style={{
        fontSize: 10, fontWeight: 600, letterSpacing: '0.08em',
        textTransform: 'uppercase', color: 'var(--color-text-tertiary)',
        flexShrink: 0,
      }}>
        {label}
      </span>

      {/* Divider */}
      <span style={{ width: 1, height: 16, backgroundColor: 'var(--color-border)', flexShrink: 0 }} />

      {/* Regex pill */}
      {displayRegex ? (
        <>
          <code style={{
            flex: 1,
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--color-accent-text)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>
            {displayRegex}
          </code>

          {/* Copy button */}
          <button
            onClick={handleCopy}
            title="Copy regex"
            style={{
              flexShrink: 0,
              width: 24, height: 24,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'none', border: 'none', cursor: 'pointer',
              color: copied ? 'var(--color-success)' : 'var(--color-text-tertiary)',
              borderRadius: 4,
              transition: 'color 0.15s',
            }}
            onMouseEnter={e => { if (!copied) e.currentTarget.style.color = 'var(--color-text-primary)'; }}
            onMouseLeave={e => { if (!copied) e.currentTarget.style.color = 'var(--color-text-tertiary)'; }}
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
          </button>
        </>
      ) : (
        <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)', fontFamily: 'var(--font-mono)', fontStyle: 'italic' }}>
          {inputMode === 'regex' ? 'Build ε-NFA to see regex' : 'Deriving…'}
        </span>
      )}
    </div>
  );
}
