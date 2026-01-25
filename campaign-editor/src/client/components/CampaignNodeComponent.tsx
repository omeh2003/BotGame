import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { CampaignNode } from '../types/campaign';

interface CampaignNodeData {
  nodeId: string;
  node: CampaignNode;
  isStartNode: boolean;
  color: string;
}

interface CampaignNodeProps {
  data: CampaignNodeData;
  selected?: boolean;
}

function CampaignNodeComponent({ data, selected }: CampaignNodeProps) {
  const { nodeId, node, isStartNode, color } = data;
  const text = Array.isArray(node.text) ? node.text[0] : node.text;
  const truncatedText = text.length > 80 ? text.slice(0, 80) + '...' : text;
  const optionsCount = node.options?.length || 0;
  
  return (
    <div
      className={`
        bg-white rounded-lg shadow-md border-2 p-3 min-w-[200px] max-w-[280px]
        transition-all duration-200
        ${selected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}
      `}
      style={{ borderColor: color }}
    >
      <Handle type="target" position={Position.Left} className="!bg-gray-400" />
      
      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        {isStartNode && (
          <span className="px-1.5 py-0.5 bg-green-100 text-green-800 text-xs rounded font-medium">
            START
          </span>
        )}
        <h3 className="font-semibold text-sm text-gray-900 truncate flex-1">
          {nodeId}
        </h3>
      </div>
      
      {/* Text preview */}
      <p className="text-xs text-gray-600 mb-2 line-clamp-2">
        {truncatedText}
      </p>
      
      {/* Tags */}
      {node.tags && node.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {node.tags.slice(0, 3).map((tag: string) => (
            <span
              key={tag}
              className={`px-1.5 py-0.5 text-xs rounded-full ${getTagClass(tag)}`}
            >
              {tag}
            </span>
          ))}
          {node.tags.length > 3 && (
            <span className="px-1.5 py-0.5 text-xs rounded-full bg-gray-100 text-gray-600">
              +{node.tags.length - 3}
            </span>
          )}
        </div>
      )}
      
      {/* Options count */}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>{optionsCount} вариант{getOptionsEnding(optionsCount)}</span>
        {node.on_enter && node.on_enter.length > 0 && (
          <span className="text-orange-500">{node.on_enter.length} эффект.</span>
        )}
      </div>
      
      <Handle type="source" position={Position.Right} className="!bg-gray-400" />
    </div>
  );
}

function getTagClass(tag: string): string {
  switch (tag) {
    case 'start': return 'bg-green-100 text-green-800';
    case 'ending': return 'bg-red-100 text-red-800';
    case 'danger':
    case 'combat': return 'bg-orange-100 text-orange-800';
    case 'social': return 'bg-blue-100 text-blue-800';
    case 'exploration': return 'bg-purple-100 text-purple-800';
    case 'tech': return 'bg-cyan-100 text-cyan-800';
    default: return 'bg-gray-100 text-gray-800';
  }
}

function getOptionsEnding(count: number): string {
  if (count === 1) return '';
  if (count >= 2 && count <= 4) return 'а';
  return 'ов';
}

export default memo(CampaignNodeComponent);
