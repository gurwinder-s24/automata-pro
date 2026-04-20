import { useMemo, useEffect } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import CustomNode from './CustomNode';
import SelfLoopEdge from './SelfLoopEdge';

const nodeTypes = { custom: CustomNode };
const edgeTypes = { selfloop: SelfLoopEdge };

const defaultEdgeOptions = {
  type: 'default',    // React Flow built-in bezier — natural curves
  animated: false,
};

/**
 * Inner Flow component.
 * Key is set by parent so this remounts on every tab/data change,
 * which resets useNodesState / useEdgesState to the new initial values.
 */
function Flow({ nodes: initNodes, edges: initEdges }) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initEdges);

  // Sync when a tab switch delivers new props without unmounting
  useEffect(() => {
    setNodes(initNodes);
  }, [initNodes, setNodes]);

  useEffect(() => {
    setEdges(initEdges);
  }, [initEdges, setEdges]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      defaultEdgeOptions={defaultEdgeOptions}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      fitView
      fitViewOptions={{ padding: 0.32, maxZoom: 1.5, minZoom: 0.2 }}
      nodesDraggable
      nodesConnectable={false}
      elementsSelectable
      proOptions={{ hideAttribution: true }}
      connectionLineType="bezier"
    >
      <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#ffffff09" />
      <Controls showInteractive={false} position="bottom-left" />
      <MiniMap
        nodeColor={n => {
          if (n.data?.isPath)        return 'var(--color-node-border-path)';
          if (n.data?.isHighlighted) return 'var(--color-node-border-highlight)';
          if (n.data?.isDead)        return 'var(--color-node-border-dead)';
          if (n.data?.isAccept)      return 'var(--color-success)';
          return 'var(--color-node-border)';
        }}
        position="bottom-right"
        style={{
          height: 90,
          width: 130,
          borderRadius: 8,
        }}
      />
    </ReactFlow>
  );
}

export default function GraphView({ nodes, edges }) {
  // Key changes whenever the set of node IDs changes → forces Flow to remount
  // and reinitialise hooks with the fresh data for the active tab.
  const flowKey = useMemo(
    () => nodes.map(n => n.id).sort().join('|'),
    [nodes],
  );

  return (
    <ReactFlowProvider>
      <div style={{ width: '100%', height: '100%' }}>
        <Flow key={flowKey} nodes={nodes} edges={edges} />
      </div>
    </ReactFlowProvider>
  );
}
