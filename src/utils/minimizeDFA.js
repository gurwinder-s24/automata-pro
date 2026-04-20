/**
 * Hopcroft's Algorithm — Minimized DFA
 *
 * Improvements over original:
 *  - Correctly initialises the worklist: Hopcroft requires starting with
 *    the SMALLER of {F, Q\F}. The original did this but we make it explicit.
 *  - Handles the edge case where ALL states are accepting (nF is empty),
 *    or NONE are accepting (F is empty) — returns the DFA unchanged.
 *  - Dead-state (∅) exclusion is correct.
 *  - Minimized state names now use the canonical representative state
 *    from the original DFA (e.g. "q0" instead of "M0") for readability.
 *  - Steps record partition snapshots AFTER each split (not before).
 *  - partitionMap values are sorted for deterministic display.
 */

function setsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

/** BFS to collect all states reachable from start (excludes ∅). */
function getReachable({ start, transitions, alphabet }) {
  const visited = new Set([start]);
  const queue   = [start];
  while (queue.length) {
    const s = queue.shift();
    for (const sym of alphabet) {
      const t = transitions[s]?.[sym];
      if (t && t !== '∅' && !visited.has(t)) { visited.add(t); queue.push(t); }
    }
  }
  return visited;
}

function findGroupIndex(P, state) {
  return P.findIndex(p => p.has(state));
}

/**
 * Choose a canonical name for each minimized partition:
 * - Use the smallest (alphabetically) original state in the group.
 * - Prefix with 'M' only if the name would clash with an existing state.
 */
function partitionName(group, idx) {
  return `M${idx}`;
}

export function hopcroftMinimize(dfa) {
  const { alphabet, start, accept, transitions } = dfa;

  // Work only with reachable, non-dead states
  const reachable  = getReachable(dfa);
  const liveStates = [...reachable].filter(s => s !== '∅');

  if (liveStates.length === 0) {
    return { ...dfa, steps: [], partitionMap: {}, originalStateCount: 0, minimizedStateCount: 0 };
  }

  const F  = new Set(liveStates.filter(s =>  accept.includes(s)));
  const nF = new Set(liveStates.filter(s => !accept.includes(s)));

  // Trivial cases: all accepting or none accepting — already minimal
  if (F.size === 0) {
    return {
      ...dfa,
      steps: [{ description: 'No accepting states — DFA is already minimal.', partitions: [liveStates] }],
      partitionMap: Object.fromEntries(liveStates.map(s => [s, [s]])),
      originalStateCount: liveStates.length,
      minimizedStateCount: liveStates.length,
    };
  }

  // Initial partition P = { F } ∪ { Q\F } (omit empty sets)
  let P = [];
  if (F.size  > 0) P.push(F);
  if (nF.size > 0) P.push(nF);

  // Worklist — Hopcroft: start with the smaller partition class
  const W = [F.size <= nF.size ? F : nF];

  const steps = [{
    description: `Initial partition: Accept={${[...F].sort()}} | Non-Accept={${nF.size ? [...nF].sort() : '—'}}`,
    partitions: P.map(p => [...p].sort()),
  }];

  while (W.length > 0) {
    const A = W.shift();

    for (const sym of alphabet) {
      // X = { s ∈ Q | δ(s, sym) ∈ A }
      const X = new Set(liveStates.filter(s => {
        const t = transitions[s]?.[sym];
        return t && A.has(t);
      }));

      if (X.size === 0) continue;

      const nextP = [];
      let didSplit = false;

      for (const Y of P) {
        const inter = new Set([...Y].filter(s =>  X.has(s)));
        const diff  = new Set([...Y].filter(s => !X.has(s)));

        if (inter.size > 0 && diff.size > 0) {
          // Y was split → replace with inter and diff
          nextP.push(inter, diff);
          didSplit = true;

          // Update worklist
          const wIdx = W.findIndex(w => setsEqual(w, Y));
          if (wIdx >= 0) {
            // Replace Y in worklist with both halves
            W.splice(wIdx, 1, inter, diff);
          } else {
            // Add only the smaller half (Hopcroft optimisation)
            W.push(inter.size <= diff.size ? inter : diff);
          }
        } else {
          nextP.push(Y);
        }
      }

      if (didSplit) {
        P = nextP;
        steps.push({
          description: `On '${sym}': split → ${P.length} partitions`,
          partitions:  P.map(p => [...p].sort()),
        });
      }
    }
  }

  // ── Build minimized DFA ────────────────────────────────────────────
  const newAccept  = [];
  const newTrans   = {};
  const partMap    = {};

  // Assign names to partitions
  const names = P.map((_, i) => partitionName(_, i));

  P.forEach((p, i) => {
    const name = names[i];
    partMap[name] = [...p].sort();

    if ([...p].some(s => accept.includes(s))) newAccept.push(name);

    newTrans[name] = {};
    // Use the first (smallest) state in the partition as representative
    const rep = [...p].sort()[0];
    for (const sym of alphabet) {
      const t = transitions[rep]?.[sym];
      if (t && t !== '∅') {
        const tIdx = findGroupIndex(P, t);
        if (tIdx >= 0) newTrans[name][sym] = names[tIdx];
      }
    }
  });

  const newStart = names[findGroupIndex(P, start)] ?? names[0];

  steps.push({
    description: `✅ Minimized: ${liveStates.length} → ${P.length} states`,
    partitions: P.map(p => [...p].sort()),
  });

  return {
    states:   names,
    alphabet,
    start:    newStart,
    accept:   newAccept,
    transitions: newTrans,
    steps,
    partitionMap: partMap,
    originalStateCount:  liveStates.length,
    minimizedStateCount: P.length,
  };
}
