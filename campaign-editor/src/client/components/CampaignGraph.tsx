import { useCallback, useMemo, useEffect, useRef } from 'react';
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
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import Dagre from '@dagrejs/dagre';

import { useCampaignStore } from '../store/campaignStore';
import CampaignNodeComponent from './CampaignNodeComponent';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const nodeTypes: Record<string, any> = {
  campaignNode: CampaignNodeComponent,
};

// Dagre layout for hierarchical graph
function getLayoutedElements(
  nodes: Node[],
  edges: Edge[],
  direction: 'TB' | 'LR' = 'LR'
): { nodes: Node[]; edges: Edge[] } {
  const g = new Dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
  
  g.setGraph({
    rankdir: direction,
    nodesep: 80,      // Horizontal spacing between nodes
    ranksep: 200,     // Vertical spacing between ranks
    edgesep: 50,      // Spacing between edges
    marginx: 50,
    marginy: 50,
  });

  nodes.forEach((node) => {
    g.setNode(node.id, { width: 280, height: 140 });
  });

  edges.forEach((edge) => {
    g.setEdge(edge.source, edge.target);
  });

  Dagre.layout(g);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = g.node(node.id);
    return {
      ...node,
      position: {
        x: nodeWithPosition.x - 140,
        y: nodeWithPosition.y - 70,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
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

// Create unique edge with offset for parallel edges
function createEdge(
  sourceId: string,
  targetId: string,
  edgeType: 'next' | 'success' | 'fail',
  label: string,
  existingEdges: Edge[]
): Edge {
  const baseId = `${sourceId}-${targetId}`;
  
  // Count existing edges between same nodes
  const parallelCount = existingEdges.filter(
    (e) => 
      (e.source === sourceId && e.target === targetId) ||
      (e.source === targetId && e.target === sourceId)
  ).length;
  
  // Colors and styles for different edge types
  const edgeStyles: Record<string, { stroke: string; strokeWidth: number }> = {
    next: { stroke: '#6b7280', strokeWidth: 2 },
    success: { stroke: '#22c55e', strokeWidth: 2 },
    fail: { stroke: '#ef4444', strokeWidth: 2 },
  };
  
  const markerColors: Record<string, string> = {
    next: '#6b7280',
    success: '#22c55e',
    fail: '#ef4444',
  };
  
  const labelBgColors: Record<string, string> = {
    next: '#f3f4f6',
    success: '#dcfce7',
    fail: '#fee2e2',
  };

  return {
    id: `${baseId}-${edgeType}-${parallelCount}`,
    source: sourceId,
    target: targetId,
    type: 'smoothstep',
    animated: edgeType === 'success',
    label: label.length > 25 ? label.slice(0, 25) + '...' : label,
    labelStyle: { 
      fontSize: 11, 
      fontWeight: 500,
      fill: edgeType === 'next' ? '#374151' : edgeType === 'success' ? '#166534' : '#991b1b',
    },
    labelBgStyle: { 
      fill: labelBgColors[edgeType],
      fillOpacity: 0.9,
    },
    labelBgPadding: [6, 4] as [number, number],
    labelBgBorderRadius: 4,
    style: edgeStyles[edgeType],
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: 20,
      height: 20,
      color: markerColors[edgeType],
    },
  };
}

export default function CampaignGraph() {
  const { campaign, selectedNodeId, selectNode, updateNodePosition, updateAllNodePositions } = useCampaignStore();
  
  // Track if we need to save dagre positions
  const pendingPositionsRef = useRef<Record<string, { x: number; y: number }> | null>(null);
  
  const { initialNodes, initialEdges } = useMemo(() => {
    if (!campaign) {
      return { initialNodes: [], initialEdges: [] };
    }
    
    const startNode = campaign.manifest?.start_node || '';
    
    // Create React Flow nodes (positions will be set by dagre)
    const rawNodes: Node[] = Object.entries(campaign.nodes).map(([id, node]) => ({
      id,
      type: 'campaignNode',
      position: node._position || { x: 0, y: 0 },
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
        
        if (goto?.next && campaign.nodes[goto.next]) {
          edges.push(createEdge(nodeId, goto.next, 'next', option.label || '', edges));
        }
        if (goto?.success && campaign.nodes[goto.success]) {
          edges.push(createEdge(nodeId, goto.success, 'success', 'success', edges));
        }
        if (goto?.fail && campaign.nodes[goto.fail]) {
          edges.push(createEdge(nodeId, goto.fail, 'fail', 'fail', edges));
        }
      }
    }
    
    // Check if ALL nodes have saved positions
    const allHavePositions = Object.values(campaign.nodes).every((n) => n._position);
    
    // Apply dagre layout only if not all nodes have saved positions
    if (!allHavePositions) {
      const layouted = getLayoutedElements(rawNodes, edges, 'LR');
      
      // Schedule saving positions after render
      const positions: Record<string, { x: number; y: number }> = {};
      for (const node of layouted.nodes) {
        positions[node.id] = node.position;
      }
      pendingPositionsRef.current = positions;
      
      return { initialNodes: layouted.nodes, initialEdges: layouted.edges };
    }
    
    pendingPositionsRef.current = null;
    return { initialNodes: rawNodes, initialEdges: edges };
  }, [campaign, selectedNodeId]);
  
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  // Sync nodes and edges when campaign changes
  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);
  
  // Save dagre positions to store after initial layout
  useEffect(() => {
    if (pendingPositionsRef.current) {
      const positions = pendingPositionsRef.current;
      pendingPositionsRef.current = null;
      // Use setTimeout to avoid updating store during render
      setTimeout(() => {
        updateAllNodePositions(positions);
      }, 0);
    }
  }, [initialNodes, updateAllNodePositions]);
  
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
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.1}
        maxZoom={2}
        defaultEdgeOptions={{
          type: 'smoothstep',
        }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#d1d5db" />
        <Controls />
        <MiniMap
          nodeColor={(node) => (node.data?.color as string) || '#6b7280'}
          maskColor="rgba(0, 0, 0, 0.1)"
          style={{ backgroundColor: '#f9fafb' }}
        />
      </ReactFlow>
    </div>
  );
}
