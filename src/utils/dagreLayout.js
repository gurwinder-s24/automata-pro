import dagre from 'dagre';

/**
 * Compute circle diameter needed to comfortably fit a label.
 * Used by both dagreLayout (node sizing) and CustomNode (rendering).
 */
export function labelToSize(label) {
  const len = (label || '').replace(/\{|\}/g, '').length; // ignore { } in DFA labels
  if (len <= 2)  return 60;
  if (len <= 4)  return 68;
  if (len <= 8)  return 88;
  if (len <= 14) return 108;
  if (len <= 20) return 128;
  return 148;
}

/**
 * Run dagre LR layout on nodes/edges.
 * Self-loop edges are excluded (they don't influence rank assignment).
 * Returns map: nodeId → { x, y }  (top-left corner for ReactFlow).
 */
export function computeLayout(nodes, edges) {
  const g = new dagre.graphlib.Graph({ multigraph: true, compound: false });

  g.setGraph({
    rankdir:  'LR',     // left-to-right (natural automata direction)
    ranksep:  120,       // horizontal gap between rank columns
    nodesep:  80,        // vertical gap between nodes in same column
    edgesep:  25,        // gap between parallel edges
    marginx:  60,
    marginy:  60,
    ranker:   'network-simplex', // best general-purpose ranker for automata
  });

  g.setDefaultEdgeLabel(() => ({}));

  // Register nodes with their visual size
  const nodeSizes = {};
  nodes.forEach(n => {
    const s = n.data?.size ?? labelToSize(n.data?.label ?? n.id);
    nodeSizes[n.id] = s;
    g.setNode(n.id, { width: s, height: s });
  });

  // Only add non-self edges (self-loops don't affect rank)
  edges.forEach(e => {
    if (e.source !== e.target) {
      // multigraph: use edge id as the key so parallel edges don't collapse
      g.setEdge(e.source, e.target, { minlen: 1 }, e.id);
    }
  });

  dagre.layout(g);

  const positions = {};
  g.nodes().forEach(id => {
    const node = g.node(id);
    const s    = nodeSizes[id] ?? 68;
    if (node) {
      positions[id] = { x: node.x - s / 2, y: node.y - s / 2 };
    }
  });

  // Fallback for any disconnected nodes dagre didn't place
  let xOff = 0;
  nodes.forEach(n => {
    if (!positions[n.id]) {
      positions[n.id] = { x: 700 + xOff, y: 100 };
      xOff += 200;
    }
  });

  return positions;
}
