import { Handle, Position } from '@xyflow/react';

function getSize(label) {
  const inner = (label || '').replace(/[{}]/g, '');
  const len = inner.length;
  if (len <= 2)  return 60;
  if (len <= 4)  return 68;
  if (len <= 8)  return 88;
  if (len <= 14) return 108;
  if (len <= 20) return 128;
  return 148;
}

function getFontSize(label) {
  const len = (label || '').length;
  if (len <= 3)  return 13;
  if (len <= 5)  return 11;
  if (len <= 8)  return 10;
  if (len <= 12) return 9;
  if (len <= 18) return 8;
  return 7;
}

/**
 * CustomNode — automata state rendered as a circle.
 * ALL colours come from CSS custom properties so both dark and light
 * themes work correctly without any hardcoded hex values.
 *
 *  • Normal state   → single circle
 *  • Accept state   → double-circle (outer accent ring)
 *  • Start state    → ▶ arrow on the left
 *  • Highlighted    → purple glow (subset-construction step)
 *  • Path node      → amber glow (string simulation)
 *  • Dead state (∅) → dimmed, dashed border
 */
export default function CustomNode({ data }) {
  const { label, isAccept, isStart, isHighlighted, isPath, isDead } = data;

  const SIZE     = data.size || getSize(label);
  const fontSize = getFontSize(label);

  // Resolve which CSS variable set to use for this node state
  let bg          = 'var(--color-node-bg)';
  let border      = 'var(--color-node-border)';
  let text        = 'var(--color-node-text)';
  let borderStyle = 'solid';
  let glow        = 'none';
  let borderWidth = '2px';

  if (isDead) {
    bg          = 'var(--color-node-bg-dead)';
    border      = 'var(--color-node-border-dead)';
    text        = 'var(--color-node-text-dead)';
    borderStyle = 'dashed';
  } else if (isPath) {
    bg     = 'var(--color-node-bg-path)';
    border = 'var(--color-node-border-path)';
    text   = 'var(--color-node-text-path)';
    glow   = '0 0 0 4px var(--color-node-glow-path), 0 0 20px var(--color-node-glow-path)';
    borderWidth = '2.5px';
  } else if (isHighlighted) {
    bg     = 'var(--color-node-bg-highlight)';
    border = 'var(--color-node-border-highlight)';
    text   = 'var(--color-node-text-highlight)';
    glow   = '0 0 0 4px var(--color-node-glow-highlight), 0 0 20px var(--color-node-glow-highlight)';
    borderWidth = '2.5px';
  }

  const invisible = {
    opacity: 0, width: 1, height: 1,
    background: 'none', border: 'none',
    minWidth: 0, minHeight: 0,
  };

  return (
    <div style={{
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>

      {/* ── Routing handles ── */}
      <Handle type="target" position={Position.Left}   id="l" style={invisible} />
      <Handle type="source" position={Position.Right}  id="r" style={invisible} />
      <Handle type="source" position={Position.Bottom} id="b" style={invisible} />
      {/* Top handles for self-loops (source + target at same position) */}
      <Handle type="source" position={Position.Top} id="self-src" style={invisible} />
      <Handle type="target" position={Position.Top} id="self-tgt" style={invisible} />

      {/* ── Start arrow ── */}
      {isStart && (
        <div style={{
          position: 'absolute',
          right: '100%',
          marginRight: 8,
          color: border,
          fontSize: 14,
          lineHeight: 1,
          userSelect: 'none',
          display: 'flex',
          alignItems: 'center',
          transition: 'color 0.2s ease',
        }}>
          ▶
        </div>
      )}

      {/* ── Accept state: outer ring ── */}
      {isAccept && (
        <div style={{
          position: 'absolute',
          width: SIZE + 12,
          height: SIZE + 12,
          borderRadius: '50%',
          border: `1.5px ${borderStyle} ${border}`,
          opacity: 0.6,
          pointerEvents: 'none',
          boxSizing: 'border-box',
          transition: 'border-color 0.2s ease',
        }} />
      )}

      {/* ── Main circle ── */}
      <div style={{
        width: SIZE,
        height: SIZE,
        borderRadius: '50%',
        border: `${borderWidth} ${borderStyle} ${border}`,
        background: bg,
        boxShadow: glow,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 8,
        boxSizing: 'border-box',
        textAlign: 'center',
        fontSize,
        fontFamily: '"JetBrains Mono", monospace',
        fontWeight: 700,
        color: text,
        lineHeight: 1.3,
        userSelect: 'none',
        cursor: 'default',
        overflowWrap: 'break-word',
        wordBreak: 'break-all',
        transition: 'background 0.2s ease, border-color 0.2s ease, color 0.2s ease, box-shadow 0.25s ease',
      }}>
        {label}
      </div>
    </div>
  );
}
