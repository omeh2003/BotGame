import { useEffect, useState } from 'react';
import { useCampaignStore } from '../store/campaignStore';
import * as api from '../api/campaigns';
import type { CampaignListItem, CampaignNode } from '../types/campaign';

export default function Sidebar() {
  const {
    campaign,
    loadCampaign,
    isLoading,
    hasUnsavedChanges,
    activeTab,
    setActiveTab,
    saveAll,
    addNode,
  } = useCampaignStore();
  
  const [campaigns, setCampaigns] = useState<CampaignListItem[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreatingNode, setIsCreatingNode] = useState(false);
  const [newNodeId, setNewNodeId] = useState('');
  
  useEffect(() => {
    api.getCampaigns().then(setCampaigns).catch(console.error);
  }, []);
  
  const handleCampaignChange = async (id: string) => {
    if (hasUnsavedChanges) {
      if (!confirm('Есть несохранённые изменения. Продолжить без сохранения?')) {
        return;
      }
    }
    setSelectedCampaignId(id);
    if (id) {
      await loadCampaign(id);
    }
  };
  
  const handleCreateNode = () => {
    if (!newNodeId || !campaign) return;
    const nodeId = newNodeId.toLowerCase().replace(/\s/g, '_');
    const newNode: CampaignNode = {
      text: ['Новый узел'],
      options: [],
      tags: [],
    };
    addNode(nodeId, newNode);
    setNewNodeId('');
    setIsCreatingNode(false);
    setActiveTab('nodes');
  };
  
  const filteredNodes = campaign
    ? Object.entries(campaign.nodes).filter(([id, node]) => {
        const query = searchQuery.toLowerCase();
        const text = Array.isArray(node.text) ? node.text.join(' ') : node.text;
        return (
          id.toLowerCase().includes(query) ||
          text.toLowerCase().includes(query) ||
          node.tags?.some((t) => t.toLowerCase().includes(query))
        );
      })
    : [];
  
  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Campaign selector */}
      <div className="p-3 border-b bg-white">
        <label className="block text-xs font-medium text-gray-500 mb-1">Кампания</label>
        <select
          value={selectedCampaignId}
          onChange={(e) => handleCampaignChange(e.target.value)}
          className="input-field text-sm"
          disabled={isLoading}
        >
          <option value="">-- выберите кампанию --</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        
        {hasUnsavedChanges && (
          <div className="mt-2 flex items-center gap-2">
            <span className="text-xs text-orange-600">Есть изменения</span>
            <button onClick={() => saveAll()} className="btn-primary btn-sm flex-1">
              Сохранить всё
            </button>
          </div>
        )}
      </div>
      
      {/* Tabs */}
      {campaign && (
        <>
          <div className="flex border-b bg-white">
            {(['nodes', 'items', 'tables', 'manifest'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 px-3 py-2 text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? 'text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab === 'nodes' && 'Узлы'}
                {tab === 'items' && 'Предметы'}
                {tab === 'tables' && 'Таблицы'}
                {tab === 'manifest' && 'Инфо'}
              </button>
            ))}
          </div>
          
          {/* Search & Add (only for nodes tab) */}
          {activeTab === 'nodes' && (
            <div className="p-3 border-b bg-white space-y-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field text-sm"
                placeholder="Поиск узлов..."
              />
              
              {isCreatingNode ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newNodeId}
                    onChange={(e) => setNewNodeId(e.target.value)}
                    className="input-field text-sm flex-1"
                    placeholder="node_id"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateNode();
                      if (e.key === 'Escape') setIsCreatingNode(false);
                    }}
                  />
                  <button onClick={handleCreateNode} className="btn-primary btn-sm">
                    OK
                  </button>
                  <button onClick={() => setIsCreatingNode(false)} className="btn-secondary btn-sm">
                    X
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setIsCreatingNode(true)}
                  className="btn-secondary btn-sm w-full"
                >
                  + Новый узел
                </button>
              )}
            </div>
          )}
          
          {/* Nodes list (only for nodes tab) */}
          {activeTab === 'nodes' && (
            <div className="flex-1 overflow-y-auto p-2">
              <div className="text-xs text-gray-500 mb-2">
                {filteredNodes.length} из {Object.keys(campaign.nodes).length} узлов
              </div>
              <div className="space-y-1">
                {filteredNodes.map(([nodeId, node]) => {
                  const text = Array.isArray(node.text) ? node.text[0] : node.text;
                  const isStart = nodeId === campaign.manifest.start_node;
                  
                  return (
                    <NodeListItem
                      key={nodeId}
                      nodeId={nodeId}
                      text={text}
                      tags={node.tags || []}
                      isStart={isStart}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
      
      {/* Loading / Empty state */}
      {isLoading && (
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      )}
      
      {!campaign && !isLoading && (
        <div className="flex-1 flex items-center justify-center p-4 text-gray-500 text-center text-sm">
          Выберите кампанию для начала работы
        </div>
      )}
    </div>
  );
}

interface NodeListItemProps {
  nodeId: string;
  text: string;
  tags: string[];
  isStart: boolean;
}

function NodeListItem({ nodeId, text, tags, isStart }: NodeListItemProps) {
  const { selectedNodeId, selectNode } = useCampaignStore();
  const isSelected = selectedNodeId === nodeId;
  const truncatedText = text.length > 60 ? text.slice(0, 60) + '...' : text;
  
  return (
    <button
      onClick={() => selectNode(nodeId)}
      className={`w-full text-left p-2 rounded-md transition-colors ${
        isSelected ? 'bg-blue-100 ring-1 ring-blue-300' : 'hover:bg-gray-100'
      }`}
    >
      <div className="flex items-center gap-1">
        {isStart && (
          <span className="px-1 py-0.5 bg-green-100 text-green-700 text-xs rounded">START</span>
        )}
        <span className="font-medium text-sm truncate">{nodeId}</span>
      </div>
      <p className="text-xs text-gray-500 truncate mt-0.5">{truncatedText}</p>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1">
          {tags.slice(0, 3).map((tag) => (
            <span key={tag} className={`px-1.5 py-0.5 text-xs rounded-full ${getTagClass(tag)}`}>
              {tag}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}

function getTagClass(tag: string): string {
  switch (tag) {
    case 'start': return 'bg-green-100 text-green-700';
    case 'ending': return 'bg-red-100 text-red-700';
    case 'danger':
    case 'combat': return 'bg-orange-100 text-orange-700';
    case 'social': return 'bg-blue-100 text-blue-700';
    case 'exploration': return 'bg-purple-100 text-purple-700';
    case 'tech': return 'bg-cyan-100 text-cyan-700';
    default: return 'bg-gray-100 text-gray-600';
  }
}
