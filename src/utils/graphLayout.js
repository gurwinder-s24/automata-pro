import { MarkerType } from '@xyflow/react';
import { computeLayout, labelToSize } from './dagreLayout';

/**
 * Group transitions by (from, to) pairs and collect all labels.
 * Sorts labels so display is deterministic.
 */
function buildEdgeMap(states, getTransitions) {
  const edgeMap = {};
  states.forEach(from => {
    getTransitions(from).forEach(({ to, label }) => {
      const key = `${from}|||${to}`;
      if (!edgeMap[key]) edgeMap[key] = { from, to, labels: new Set() };
      edgeMap[key].labels.add(label);
    });
  });
  // Convert sets to sorted arrays
  return Object.fromEntries(
    Object.entries(edgeMap).map(([k, v]) => [k, { ...v, labels: [...v.labels].sort() }])
  );
}

/**
 * Build a single ReactFlow edge object.
 *
 * Key decisions:
 *  - Self-loops: type='selfloop' (custom), handles pinned to top of node.
 *    We do NOT set the `label` prop — SelfLoopEdge renders its own label
 *    via EdgeLabelRenderer to avoid React Flow double-rendering.
 *  - Regular edges: type='default' (React Flow bezier). The `label` prop
 *    IS rendered natively by React Flow with labelStyle/labelBgStyle.
 *  - epsilon (ε) transitions: rendered with a dashed stroke to visually
 *    distinguish them from regular symbol transitions.
 */
function makeEdge(id, from, to, labels, stroke, strokeWidth = 2, isEpsilonOnly = false) {
  const isSelf = from === to;

  const edgeBase = {
    id,
    source: from,
    target: to,
    type: isSelf ? 'selfloop' : 'default',
    ...(isSelf
      ? { sourceHandle: 'self-src', targetHandle: 'self-tgt' }
      : { sourceHandle: 'r',        targetHandle: 'l'        }),
    data: { label: labels.join(', '), isEpsilon: isEpsilonOnly },
    style: {
      stroke,
      strokeWidth,
      ...(isEpsilonOnly ? { strokeDasharray: '5,4' } : {}),
    },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: stroke,
      width: 14,
      height: 14,
    },
  };

  // For regular (non-self) edges, use React Flow's native label rendering.
  // CSS custom properties work in SVG fill values — theme-aware automatically.
  if (!isSelf) {
    Object.assign(edgeBase, {
      label: labels.join(', '),
      labelStyle: {
        fill: 'var(--color-edge-label-text)',
        fontWeight: 700,
        fontSize: 11,
        fontFamily: '"JetBrains Mono", monospace',
      },
      labelBgStyle:        { fill: 'var(--color-edge-label-bg)', fillOpacity: 0.95 },
      labelBgPadding:      [4, 8],
      labelBgBorderRadius: 4,
    });
  }
  // Self-loops: NO label prop — SelfLoopEdge draws it via EdgeLabelRenderer

  return edgeBase;
}

/* ───────────────────────────────────────────────────────────
   NFA → ReactFlow nodes & edges
─────────────────────────────────────────────────────────── */
export function nfaToFlowData(nfa) {
  const { states, alphabet, start, accept, transitions, epsilon } = nfa;

  const getTransitions = from => {
    const result = [];
    // Regular symbol transitions
    alphabet.forEach(sym =>
      (transitions[from]?.[sym] ?? []).forEach(to => result.push({ to, label: sym }))
    );
    // Epsilon transitions
    (epsilon[from] ?? []).forEach(to => result.push({ to, label: 'ε' }));
    return result;
  };

  const edgeMap = buildEdgeMap(states, getTransitions);

  const nodes = states.map(state => {
    const size = labelToSize(state);
    return {
      id:   state,
      type: 'custom',
      position: { x: 0, y: 0 },
      data: {
        label:         state,
        isAccept:      accept.includes(state),
        isStart:       state === start,
        isHighlighted: false,
        isPath:        false,
        isDead:        false,
        size,
      },
    };
  });

  const edges = Object.entries(edgeMap).map(([key, { from, to, labels }]) => {
    // Edge is epsilon-only if every label is ε
    const epsilonOnly = labels.every(l => l === 'ε');
    const stroke = epsilonOnly ? '#a78bfa' : '#818cf8'; // purple for ε, indigo for regular
    return makeEdge(`nfa-${key}`, from, to, labels, stroke, 2, epsilonOnly);
  });

  const positions = computeLayout(nodes, edges);
  nodes.forEach(n => { n.position = positions[n.id] ?? { x: 0, y: 0 }; });

  return { nodes, edges };
}

/* ───────────────────────────────────────────────────────────
   DFA → ReactFlow nodes & edges  (with highlight / path support)
─────────────────────────────────────────────────────────── */
export function dfaToFlowData(dfa, highlightedNodes = [], pathNodes = []) {
  const { states, transitions, start, accept } = dfa;

  const getTransitions = from =>
    Object.entries(transitions[from] ?? {}).map(([label, to]) => ({ to, label }));

  const edgeMap = buildEdgeMap(states, getTransitions);

  const nodes = states.map(state => {
    const displayLabel = state === '∅' ? '∅' : `{${state}}`;
    const size = labelToSize(displayLabel);
    return {
      id:   state,
      type: 'custom',
      position: { x: 0, y: 0 },
      data: {
        label:         displayLabel,
        isAccept:      accept.includes(state),
        isStart:       state === start,
        isHighlighted: highlightedNodes.includes(state),
        isPath:        pathNodes.includes(state),
        isDead:        state === '∅',
        size,
      },
    };
  });

  const edges = Object.entries(edgeMap).map(([key, { from, to, labels }]) => {
    const isHighlighted = highlightedNodes.includes(from) && highlightedNodes.includes(to);
    const isOnPath      = pathNodes.includes(from)        && pathNodes.includes(to);
    const stroke  = isOnPath ? '#fbbf24' : isHighlighted ? '#a78bfa' : '#34d399';
    const width   = isHighlighted || isOnPath ? 3 : 2;
    return makeEdge(`dfa-${key}`, from, to, labels, stroke, width, false);
  });

  const positions = computeLayout(nodes, edges);
  nodes.forEach(n => { n.position = positions[n.id] ?? { x: 0, y: 0 }; });

  return { nodes, edges };
}
