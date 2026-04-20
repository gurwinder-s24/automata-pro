import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { subsetConstruction, removeEpsilonTransitions } from '../utils/nfaToDfa';
import { regexToENFA } from '../utils/regexToENFA';
import { hopcroftMinimize } from '../utils/minimizeDFA';
import toast from 'react-hot-toast';

// Default NFA shown on first load — "Contains ab anywhere"
const INITIAL_NFA = {
  states: ['q0', 'q1', 'q2'],
  alphabet: ['a', 'b'],
  start: 'q0',
  accept: ['q2'],
  transitions: {
    q0: { a: ['q0', 'q1'], b: ['q0'] },
    q1: { a: [],            b: ['q2'] },
    q2: { a: ['q2'],        b: ['q2'] },
  },
  epsilon: { q0: [], q1: [], q2: [] },
};

// Empty NFA — what the builder resets TO when the user clicks Reset Canvas
const EMPTY_NFA = {
  states: [], alphabet: [], start: '', accept: [],
  transitions: {}, epsilon: {},
};

// ── Default values used by both initial state and per-mode resets ──────
const REGEX_DEFAULTS = {
  enfa: null, nfaClean: null, builtRegex: null,
  activeTab: 'enfa', currentStep: -1, minStep: -1,
  highlightedNodes: [], pathNodes: [],
};

const DFA_PIPELINE_DEFAULTS = {
  dfa: null, minDfa: null,
  currentStep: -1, minStep: -1,
  highlightedNodes: [], pathNodes: [],
};

// Snapshot shape saved per mode
const EMPTY_MODE_SNAPSHOT = {
  dfa: null, minDfa: null,
  activeTab: null,   // null means "use the mode's own default tab"
  currentStep: -1, minStep: -1,
};

export const useAutomatonStore = create(
  persist(
    (set, get) => ({
      // ── Persisted state ────────────────────────────────────────────
      inputMode:  'builder',
      nfa:        INITIAL_NFA,      // builder mode NFA
      enfa:       null,             // regex mode: Thompson ε-NFA
      nfaClean:   null,             // regex mode: NFA after ε-removal
      dfa:        null,
      minDfa:     null,
      builtRegex: null,             // the regex string used to build enfa
      activeTab:  'builder',
      currentStep: -1,
      minStep:     -1,

      // ── Per-mode snapshots (saves each mode's pipeline state across switches) ─
      builderSnapshot: { ...EMPTY_MODE_SNAPSHOT },
      regexSnapshot:   { ...EMPTY_MODE_SNAPSHOT },

      // ── Transient UI state (not persisted — see partialize) ────────
      highlightedNodes: [],
      pathNodes:        [],

      // ── Setters ────────────────────────────────────────────────────
      setInputMode:       (inputMode)       => set({ inputMode }),
      setNfa:             (nfa)             => set({ nfa }),
      setActiveTab:       (activeTab)       => set({ activeTab }),
      setCurrentStep:     (currentStep)     => set({ currentStep }),
      setMinStep:         (minStep)         => set({ minStep }),
      setHighlightedNodes:(highlightedNodes)=> set({ highlightedNodes }),
      setPathNodes:       (pathNodes)       => set({ pathNodes }),

      // ── Mode switch — saves current pipeline into a snapshot, restores the target mode's snapshot ──
      switchMode: (newMode) => {
        const state = get();
        if (newMode === state.inputMode) return;

        // Capture departing mode's pipeline state
        const snapshot = {
          dfa:         state.dfa,
          minDfa:      state.minDfa,
          activeTab:   state.activeTab,
          currentStep: state.currentStep,
          minStep:     state.minStep,
        };
        const snapshotKey = state.inputMode === 'builder' ? 'builderSnapshot' : 'regexSnapshot';

        // Load the entering mode's saved snapshot
        const enterKey    = newMode === 'builder' ? 'builderSnapshot' : 'regexSnapshot';
        const saved       = state[enterKey];
        const defaultTab  = newMode === 'builder' ? 'builder' : (state.enfa ? 'enfa' : 'enfa');

        set({
          inputMode: newMode,
          [snapshotKey]: snapshot,          // save departing mode
          dfa:         saved.dfa,
          minDfa:      saved.minDfa,
          activeTab:   saved.activeTab ?? defaultTab,
          currentStep: saved.currentStep,
          minStep:     saved.minStep,
          highlightedNodes: [],
          pathNodes: [],
        });
      },

      // ── Downstream resets ──────────────────────────────────────────
      resetFrom: (stage) => set(() => {
        const updates = { highlightedNodes: [], pathNodes: [] };
        if (stage === 'nfa') { updates.dfa = null; updates.minDfa = null; updates.currentStep = -1; updates.minStep = -1; }
        if (stage === 'dfa') { updates.minDfa = null; updates.minStep = -1; }
        return updates;
      }),

      /**
       * Reset ONLY the regex pipeline.
       * Builder NFA (nfa) is NOT touched.
       * Also clears the regex snapshot so switching back starts fresh.
       */
      resetRegexCanvas: () => set({
        ...REGEX_DEFAULTS,
        ...DFA_PIPELINE_DEFAULTS,
        activeTab: 'enfa',
        regexSnapshot: { ...EMPTY_MODE_SNAPSHOT },
      }),

      /**
       * Reset ONLY the builder pipeline.
       * Clears the NFA to an empty canvas, and wipes DFA/MinDFA.
       * Regex state (enfa, nfaClean, builtRegex) is NOT touched.
       * Also clears the builder snapshot so switching back starts fresh.
       */
      resetBuilderCanvas: () => set({
        nfa: EMPTY_NFA,
        ...DFA_PIPELINE_DEFAULTS,
        activeTab: 'builder',
        builderSnapshot: { ...EMPTY_MODE_SNAPSHOT },
      }),

      /**
       * Full reset — clears everything back to factory defaults.
       * Used internally (e.g. when switching input modes entirely).
       */
      resetAll: () => set({
        ...REGEX_DEFAULTS,
        ...DFA_PIPELINE_DEFAULTS,
        dfa: null, minDfa: null,
        activeTab: 'enfa',
        builderSnapshot: { ...EMPTY_MODE_SNAPSHOT },
        regexSnapshot:   { ...EMPTY_MODE_SNAPSHOT },
      }),

      // ── Pipeline actions ───────────────────────────────────────────
      handleBuildFromRegex: (regex) => {
        try {
          const result = regexToENFA(regex);
          const clean  = removeEpsilonTransitions(result);
          set({ enfa: result, nfaClean: clean, builtRegex: regex });
          get().resetFrom('nfa');
          set({ activeTab: 'enfa' });
          toast.success('ε-NFA built from regex', { id: 'build-enfa' });
        } catch (e) {
          toast.error(e.message || 'Invalid regex expression', { id: 'build-enfa-err' });
        }
      },

      handleConvert: () => {
        const { inputMode, nfa, nfaClean } = get();
        const sourceNFA = inputMode === 'regex' ? nfaClean : nfa;
        if (!sourceNFA) { toast.error('No NFA to convert'); return; }
        try {
          const result = subsetConstruction(sourceNFA);
          set({ dfa: result });
          get().resetFrom('dfa');
          set({ activeTab: 'dfa', currentStep: -1 });
          toast.success(`DFA constructed — ${result.states.length} states`, { id: 'convert' });
        } catch (e) {
          toast.error('Conversion failed', { id: 'convert-err' });
        }
      },

      handleMinimize: () => {
        const { dfa, inputMode, enfa, nfa } = get();
        if (!dfa) { toast.error('No DFA to minimize'); return; }
        try {
          const alphabet = inputMode === 'regex' ? enfa?.alphabet : nfa.alphabet;
          const result   = hopcroftMinimize({ ...dfa, alphabet });
          set({ minDfa: result, minStep: -1, activeTab: 'minDfa', highlightedNodes: [], pathNodes: [] });
          const saved = result.originalStateCount - result.minimizedStateCount;
          toast.success(
            `Minimized: ${result.originalStateCount} → ${result.minimizedStateCount} states${saved > 0 ? ` (−${saved})` : ''}`,
            { id: 'minimize' }
          );
        } catch (e) {
          toast.error('Minimization failed', { id: 'minimize-err' });
        }
      },
    }),

    {
      name: 'automata-pro-v2',   // bumped — adds per-mode snapshots
      version: 2,

      // Only persist the meaningful state — skip transient UI highlights
      partialize: (state) => ({
        inputMode:       state.inputMode,
        nfa:             state.nfa,
        enfa:            state.enfa,
        nfaClean:        state.nfaClean,
        dfa:             state.dfa,
        minDfa:          state.minDfa,
        builtRegex:      state.builtRegex,
        activeTab:       state.activeTab,
        currentStep:     state.currentStep,
        minStep:         state.minStep,
        builderSnapshot: state.builderSnapshot,
        regexSnapshot:   state.regexSnapshot,
      }),
    }
  )
);
