/**
 * NFA → Regular Expression
 * Algorithm: GNFA State Elimination (Sipser §1.3)
 *
 * Returns a regex string that is language-equivalent to the input NFA.
 */

/* ── String helpers ─────────────────────────────────────────────── */

/** True if `r` contains a top-level | (needs parens in concatenation) */
function hasTopLevelUnion(r) {
  let depth = 0;
  for (const c of r) {
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === '|' && depth === 0) return true;
  }
  return false;
}

/** Wrap in parens if it contains a top-level | */
function concatWrap(r) {
  if (!r || r === 'ε') return r;
  return hasTopLevelUnion(r) ? `(${r})` : r;
}

function regexUnion(a, b) {
  if (!a) return b;
  if (!b) return a;
  if (a === b) return a;
  return `${a}|${b}`;
}

/** Concatenate two regex strings, handling ε correctly */
function regexConcat(a, b) {
  if (!a || a === 'ε') return b;
  if (!b || b === 'ε') return a;
  return `${concatWrap(a)}${concatWrap(b)}`;
}

/** Apply Kleene star to a regex string */
function regexStar(r) {
  if (!r || r === 'ε') return 'ε';
  // Single character or already grouped — just append *
  if (r.length === 1 || (r.startsWith('(') && r.endsWith(')'))) return `${r}*`;
  return `(${r})*`;
}

/* ── Main algorithm ─────────────────────────────────────────────── */
export function nfaToRegex(nfa) {
  const { states, alphabet = [], start, accept, transitions = {}, epsilon = {} } = nfa;

  if (!states || states.length === 0) return '∅';

  const NEW_S = '__gnfa_start__';
  const NEW_F = '__gnfa_accept__';

  // ── Build GNFA transition table R[qi][qj] = regex | null ──────────
  const all = [NEW_S, ...states, NEW_F];
  // Use plain object for speed
  const R = {};
  for (const s of all) { R[s] = {}; for (const t of all) R[s][t] = null; }

  // New start → original start (ε)
  R[NEW_S][start] = 'ε';

  // All original accepts → new accept (ε)
  for (const a of accept) {
    R[a][NEW_F] = regexUnion(R[a][NEW_F], 'ε');
  }

  // Copy symbol transitions
  for (const from of states) {
    for (const sym of alphabet) {
      for (const to of (transitions[from]?.[sym] ?? [])) {
        R[from][to] = regexUnion(R[from][to], sym);
      }
    }
    // ε-transitions
    for (const to of (epsilon[from] ?? [])) {
      R[from][to] = regexUnion(R[from][to], 'ε');
    }
  }

  // ── State elimination ─────────────────────────────────────────────
  // Heuristic: eliminate the state with the fewest (in × out) path products
  // first — this keeps intermediate expressions shorter.
  let remaining = [...states];

  while (remaining.length > 0) {
    // Pick the state with minimum (in-degree × out-degree) among remaining
    const qr = remaining.reduce((best, s) => {
      const preds = [NEW_S, ...remaining].filter(q => q !== s && R[q][s]);
      const succs = [...remaining, NEW_F].filter(q => q !== s && R[s][q]);
      const bpreds = [NEW_S, ...remaining].filter(q => q !== best && R[q][best]);
      const bsuccs = [...remaining, NEW_F].filter(q => q !== best && R[best][q]);
      return preds.length * succs.length < bpreds.length * bsuccs.length ? s : best;
    }, remaining[0]);

    remaining = remaining.filter(s => s !== qr);

    const preds = [NEW_S, ...remaining]; // states that can precede qr (after removing qr)
    const succs = [...remaining, NEW_F]; // states that can follow  qr

    const loop = R[qr][qr]; // self-loop regex on qr (possibly null)

    for (const qi of preds) {
      if (!R[qi][qr]) continue;       // no path qi → qr
      for (const qj of succs) {
        if (!R[qr][qj]) continue;     // no path qr → qj

        // New path: qi --R(qi,qr)--> [qr --loop*-->] qr --R(qr,qj)--> qj
        const through = loop
          ? regexConcat(regexConcat(R[qi][qr], regexStar(loop)), R[qr][qj])
          : regexConcat(R[qi][qr], R[qr][qj]);

        R[qi][qj] = regexUnion(R[qi][qj], through);
      }
    }
  }

  // Final result is the label on NEW_S → NEW_F
  const result = R[NEW_S][NEW_F];
  if (!result || result === 'ε') return result || 'ε';

  // Strip outer parens if the whole thing is wrapped
  if (result.startsWith('(') && result.endsWith(')')) {
    // Verify they actually match (not something like "(a)|(b)")
    let d = 0;
    let matched = true;
    for (let i = 0; i < result.length - 1; i++) {
      if (result[i] === '(') d++;
      else if (result[i] === ')') { d--; if (d === 0) { matched = false; break; } }
    }
    if (matched) return result.slice(1, -1);
  }
  return result;
}
