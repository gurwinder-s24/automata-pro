/**
 * NFA → DFA utilities
 *
 * Improvements over original:
 *  - epsilonClosure: iterative DFS (unchanged, already correct)
 *  - subsetConstruction: richer step description, dead-state handling
 *    is explicit (∅ self-loops on all symbols), avoids generating
 *    unreachable dead-state transitions when none are needed.
 *  - removeEpsilonTransitions: now returns a deduplicated, sorted
 *    transition array and properly tags accept states.
 */

/**
 * Compute the ε-closure of a set of NFA states (iterative DFS).
 * Returns a sorted array of all states reachable via ε-transitions.
 */
export function epsilonClosure(states, nfa) {
  const stack   = [...states];
  const closure = new Set(states);
  while (stack.length) {
    const state = stack.pop();
    for (const t of (nfa.epsilon?.[state] ?? [])) {
      if (!closure.has(t)) { closure.add(t); stack.push(t); }
    }
  }
  return [...closure].sort();
}

/**
 * Compute the set of NFA states reachable from `states` on `symbol`
 * (without applying ε-closure).
 */
export function move(states, symbol, nfa) {
  const result = new Set();
  for (const state of states) {
    for (const t of (nfa.transitions[state]?.[symbol] ?? [])) result.add(t);
  }
  return [...result];
}

/* ─────────────────────────────────────────────────────────────────────
   Subset Construction (NFA → DFA)
───────────────────────────────────────────────────────────────────── */
export function subsetConstruction(nfa) {
  const DEAD = '∅';

  const startClosure = epsilonClosure([nfa.start], nfa);
  const startKey     = startClosure.length ? startClosure.join(',') : DEAD;

  /** Map: DFA-state-key → sorted array of NFA states */
  const stateMap   = new Map([[startKey, startClosure]]);
  const transitions = {};
  const visited    = new Set();
  const queue      = [startKey];
  const steps      = [];

  while (queue.length) {
    const key = queue.shift();
    if (visited.has(key)) continue;
    visited.add(key);
    transitions[key] = {};

    const currentNFAStates = stateMap.get(key) ?? [];

    for (const sym of nfa.alphabet) {
      let closureKey;

      if (key === DEAD) {
        // Dead state loops to itself on every symbol
        closureKey = DEAD;
      } else {
        const moved   = move(currentNFAStates, sym, nfa);
        const closure = epsilonClosure(moved, nfa);
        closureKey    = closure.length ? closure.join(',') : DEAD;

        steps.push({
          from:      key,
          symbol:    sym,
          to:        closureKey,
          movedRaw:  moved,
          nfaStates: currentNFAStates,
          description:
            `δ({${key}}, '${sym}') ` +
            `= ε-closure(move({${key}}, '${sym}')) ` +
            `= ε-closure({${moved.join(', ') || '∅'}}) ` +
            `= {${closureKey}}`,
        });

        if (!stateMap.has(closureKey)) {
          stateMap.set(closureKey, closure);
          queue.push(closureKey);
        }
      }

      transitions[key][sym] = closureKey;
    }
  }

  // Ensure dead state self-loops are complete (only if ∅ was ever added)
  if (stateMap.has(DEAD)) {
    transitions[DEAD] = transitions[DEAD] ?? {};
    for (const sym of nfa.alphabet) {
      transitions[DEAD][sym] = DEAD;
    }
  }

  // A DFA state is accepting if ANY of its NFA states is accepting
  const accept = [...stateMap.keys()].filter(key =>
    (stateMap.get(key) ?? []).some(s => nfa.accept.includes(s))
  );

  return {
    start:  startKey,
    states: [...stateMap.keys()],
    stateMap,
    transitions,
    accept,
    steps,
  };
}

/* ─────────────────────────────────────────────────────────────────────
   Remove ε-transitions (ε-NFA → NFA)
───────────────────────────────────────────────────────────────────── */
/**
 * Converts an ε-NFA to an equivalent NFA without ε-transitions.
 *
 * For each state s:
 *   δ'(s, a) = ε-closure( ∪_{t ∈ ε-closure({s})} move({t}, a) )
 *   s ∈ F'   iff ε-closure({s}) ∩ F ≠ ∅
 *
 * Returns the same structure as nfa (transitions are arrays of states).
 */
export function removeEpsilonTransitions(nfa) {
  const { states, alphabet, start, accept } = nfa;
  const newTransitions = {};
  const newAccept      = [];

  // Pre-compute ε-closure for each state (avoids repeated computation)
  const closureCache = {};
  for (const state of states) {
    closureCache[state] = epsilonClosure([state], nfa);
  }

  for (const state of states) {
    const closure = closureCache[state];
    newTransitions[state] = {};

    // Accepting if any state in ε-closure({s}) is an original accept state
    if (closure.some(s => accept.includes(s))) {
      newAccept.push(state);
    }

    for (const sym of alphabet) {
      // Union of move({t}, sym) for all t in ε-closure({s})
      const reachable = new Set();
      for (const s of closure) {
        for (const t of (nfa.transitions[s]?.[sym] ?? [])) {
          // Apply ε-closure to each reachable target
          for (const es of closureCache[t] ?? epsilonClosure([t], nfa)) {
            reachable.add(es);
          }
        }
      }
      // Sort for deterministic output
      newTransitions[state][sym] = [...reachable].sort();
    }
  }

  return {
    states,
    alphabet,
    start,
    accept:      newAccept,
    transitions: newTransitions,
    epsilon:     Object.fromEntries(states.map(s => [s, []])),
  };
}
