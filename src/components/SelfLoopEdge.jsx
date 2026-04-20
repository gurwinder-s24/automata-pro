import { EdgeLabelRenderer } from '@xyflow/react';

/**
 * SelfLoopEdge
 *
 * Self-loops use the top handle ('self-src' / 'self-tgt') so both
 * sourceX ≈ targetX and sourceY ≈ targetY at the node's top-centre.
 *
 * The cubic bezier starts slightly left of centre (FOOT offset),
 * arcs above the node, and ends slightly right — forming a closed oval.
 * The arrowhead at the right foot points back downward into the node.
 *
 * Label uses var(--color-edge-label-bg) / var(--color-edge-label-text)
 * so it adapts automatically to dark/light themes.
 */
export default function SelfLoopEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  markerEnd,
  style,
}) {
  // Centre of the two coincident top handles
  const cx  = (sourceX + targetX) / 2;
  const cy  = (sourceY + targetY) / 2;

  // Loop geometry
  const FOOT   = 12;   // half-spread at the node top
  const LOOP_W = 44;   // control-point horizontal spread
  const LOOP_H = 72;   // loop height above node

  const startX = cx - FOOT;
  const endX   = cx + FOOT;

  const cp1x = cx - LOOP_W * 2;
  const cp1y = cy - LOOP_H;
  const cp2x = cx + LOOP_W * 2;
  const cp2y = cy - LOOP_H;

  const d = `M ${startX} ${cy} C ${cp1x} ${cp1y} ${cp2x} ${cp2y} ${endX} ${cy}`;

  // Label centred above the peak of the arc
  const labelX = cx;
  const labelY = cy - LOOP_H - 18;

  const strokeColor = style?.stroke || '#818cf8';

  return (
    <>
      <path
        id={id}
        className="react-flow__edge-path"
        d={d}
        fill="none"
        style={{ ...style, strokeLinecap: 'round', strokeLinejoin: 'round' }}
        markerEnd={markerEnd}
      />

      {data?.label && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan"
            style={{
              position:      'absolute',
              transform:     `translate(-50%, -100%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'all',

              /* Theme-aware label box */
              background:   'var(--color-edge-label-bg)',
              color:         strokeColor,
              border:       `1px solid ${strokeColor}44`,
              padding:       '3px 8px',
              borderRadius:  4,
              fontSize:      11,
              fontFamily:    '"JetBrains Mono", monospace',
              fontWeight:    700,
              whiteSpace:    'nowrap',
              boxShadow:    `0 2px 8px ${strokeColor}22`,
            }}
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
