import { useCallback, useMemo, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { useCampaignStore } from '../store/campaignStore';
import type { CampaignNode } from '../types/campaign';
import CampaignNodeComponent from './CampaignNodeComponent';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const nodeTypes: Record<string, any> = {
  campaignNode: CampaignNodeComponent,
};

// Auto-layout positions for nodes without saved positions
function autoLayout(nodes: Record<string, CampaignNode>, startNode: string): Record<string, { x: number; y: number }> {
  const positions: Record<string, { x: number; y: number }> = {};
  const visited = new Set<string>();
  const nodeIds = Object.keys(nodes);
  
  // BFS from start node
  const queue: { id: string; level: number; index: number }[] = [];
  const levelCounts: Record<number, number> = {};
  
  if (startNode && nodes[startNode]) {
    queue.push({ id: startNode, level: 0, index: 0 });
  }
  
  // Add remaining nodes
  for (const id of nodeIds) {
    if (id !== startNode && !visited.has(id)) {
      queue.push({ id, level: 0, index: 0 });
    }
  }
  
  while (queue.length > 0) {
    const { id, level } = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    
    const indexInLevel = levelCounts[level] || 0;
    levelCounts[level] = indexInLevel + 1;
    
    // Use saved position if available
    const node = nodes[id];
    if (node._position) {
      positions[id] = node._position;
    } else {
      positions[id] = {
        x: level * 300,
        y: indexInLevel * 150,
      };
    }
    
    // Find connected nodes via goto
    const options = node.options || [];
    for (const option of options) {
      const goto = option.action?.goto;
      if (goto?.next && !visited.has(goto.next)) {
        queue.push({ id: goto.next, level: level + 1, index: 0 });
      }
      if (goto?.success && !visited.has(goto.success)) {
        queue.push({ id: goto.success, level: level + 1, index: 0 });
      }
      if (goto?.fail && !visited.has(goto.fail)) {
        queue.push({ id: goto.fail, level: level + 1, index: 0 });
      }
    }
  }
  
  return positions;
}

function getNodeColor(tags: string[] = []): string {
  if (tags.includes('start')) return '#22c55e';
  if (tags.includes('ending')) return '#ef4444';
  if (tags.includes('combat') || tags.includes('danger')) return '#f97316';
  if (tags.includes('social')) return '#3b82f6';
  if (tags.includes('exploration')) return '#8b5cf6';
  if (tags.includes('tech')) return '#06b6d4';
  return '#6b7280';
}

export default function CampaignGraph() {
  const { campaign, selectedNodeId, selectNode, updateNodePosition } = useCampaignStore();
  
  const { initialNodes, initialEdges } = useMemo(() => {
    if (!campaign) {
      return { initialNodes: [], initialEdges: [] };
    }
    
    const startNode = campaign.manifest?.start_node || '';
    const positions = autoLayout(campaign.nodes, startNode);
    
    // Create React Flow nodes
    const nodes: Node[] = Object.entries(campaign.nodes).map(([id, node]) => ({
      id,
      type: 'campaignNode',
      position: positions[id] || { x: 0, y: 0 },
      data: {
        nodeId: id,
        node,
        isStartNode: id === startNode,
        color: getNodeColor(node.tags),
      },
      selected: id === selectedNodeId,
    }));
    
    // Create edges from goto
    const edges: Edge[] = [];
    for (const [nodeId, node] of Object.entries(campaign.nodes)) {
      const options = node.options || [];
      for (const option of options) {
        const goto = option.action?.goto;
        if (goto?.next) {
          edges.push({
            id: `${nodeId}-${goto.next}-next`,
            source: nodeId,
            target: goto.next,
            label: option.label?.slice(0, 20),
            type: 'smoothstep',
            animated: false,
            style: { stroke: '#6b7280' },
          });
        }
        if (goto?.success) {
          edges.push({
            id: `${nodeId}-${goto.success}-success`,
            source: nodeId,
            target: goto.success,
            label: 'success',
            type: 'smoothstep',
            animated: false,
            style: { stroke: '#22c55e' },
          });
        }
        if (goto?.fail) {
          edges.push({
            id: `${nodeId}-${goto.fail}-fail`,
            source: nodeId,
            target: goto.fail,
            label: 'fail',
            type: 'smoothstep',
            animated: false,
            style: { stroke: '#ef4444' },
          });
        }
      }
    }
    
    return { initialNodes: nodes, initialEdges: edges };
  }, [campaign, selectedNodeId]);
  
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  // Sync nodes and edges when campaign changes
  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);
  
  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) => addEdge(connection, eds));
    },
    [setEdges]
  );
  
  const onNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      selectNode(node.id);
    },
    [selectNode]
  );
  
  const onNodeDragStop = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      updateNodePosition(node.id, node.position);
    },
    [updateNodePosition]
  );
  
  const onPaneClick = useCallback(() => {
    selectNode(null);
  }, [selectNode]);
  
  if (!campaign) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100">
        <p className="text-gray-500">Выберите кампанию для редактирования</p>
      </div>
    );
  }
  
  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onNodeDragStop={onNodeDragStop}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
      >
        <Background variant={BackgroundVariant.Dots} gap={16} size={1} />
        <Controls />
        <MiniMap
          nodeColor={(node) => (node.data?.color as string) || '#6b7280'}
          maskColor="rgba(0, 0, 0, 0.1)"
        />
      </ReactFlow>
    </div>
  );
}
