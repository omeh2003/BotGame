import { useState, useEffect } from 'react';
import { useCampaignStore } from '../store/campaignStore';
import type { CampaignNode, Option, Effect } from '../types/campaign';
import OptionEditor from './OptionEditor';
import EffectEditor from './EffectEditor';
import TagInput from './TagInput';

export default function NodeEditor() {
  const { campaign, selectedNodeId, updateNode, deleteNode, selectNode } = useCampaignStore();
  
  const [editingNode, setEditingNode] = useState<CampaignNode | null>(null);
  const [nodeId, setNodeId] = useState<string>('');
  
  useEffect(() => {
    if (selectedNodeId && campaign?.nodes[selectedNodeId]) {
      setEditingNode({ ...campaign.nodes[selectedNodeId] });
      setNodeId(selectedNodeId);
    } else {
      setEditingNode(null);
      setNodeId('');
    }
  }, [selectedNodeId, campaign]);
  
  if (!editingNode || !selectedNodeId) {
    return (
      <div className="p-4 text-gray-500 text-center">
        <p>Выберите узел на графе для редактирования</p>
      </div>
    );
  }
  
  const handleTextChange = (index: number, value: string) => {
    const newText = Array.isArray(editingNode.text)
      ? [...editingNode.text]
      : [editingNode.text];
    newText[index] = value;
    const updated = { ...editingNode, text: newText };
    setEditingNode(updated);
    updateNode(selectedNodeId, updated);
  };
  
  const handleAddText = () => {
    const newText = Array.isArray(editingNode.text)
      ? [...editingNode.text, '']
      : [editingNode.text, ''];
    const updated = { ...editingNode, text: newText };
    setEditingNode(updated);
    updateNode(selectedNodeId, updated);
  };
  
  const handleRemoveText = (index: number) => {
    if (!Array.isArray(editingNode.text)) return;
    const newText = editingNode.text.filter((_, i) => i !== index);
    const updated = { ...editingNode, text: newText.length === 1 ? newText[0] : newText };
    setEditingNode(updated);
    updateNode(selectedNodeId, updated);
  };
  
  const handleTagsChange = (tags: string[]) => {
    const updated = { ...editingNode, tags };
    setEditingNode(updated);
    updateNode(selectedNodeId, updated);
  };
  
  const handleOnEnterChange = (effects: Effect[]) => {
    const updated = { ...editingNode, on_enter: effects.length > 0 ? effects : undefined };
    setEditingNode(updated);
    updateNode(selectedNodeId, updated);
  };
  
  const handleOptionsChange = (options: Option[]) => {
    const updated = { ...editingNode, options };
    setEditingNode(updated);
    updateNode(selectedNodeId, updated);
  };
  
  const handleAddOption = () => {
    const newOption: Option = {
      id: `option_${Date.now()}`,
      label: 'Новый вариант',
      action: { goto: { next: '' } },
    };
    const options = [...(editingNode.options || []), newOption];
    handleOptionsChange(options);
  };
  
  const handleDeleteNode = () => {
    if (confirm(`Удалить узел "${selectedNodeId}"?`)) {
      deleteNode(selectedNodeId);
    }
  };
  
  const textArray = Array.isArray(editingNode.text) ? editingNode.text : [editingNode.text];
  
  return (
    <div className="p-4 space-y-6 overflow-y-auto h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">
          Узел: {nodeId}
        </h2>
        <button
          onClick={() => selectNode(null)}
          className="text-gray-400 hover:text-gray-600"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      
      {/* Text */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Текст узла
        </label>
        {textArray.map((text, index) => (
          <div key={index} className="flex gap-2 mb-2">
            <textarea
              value={text}
              onChange={(e) => handleTextChange(index, e.target.value)}
              className="input-field min-h-[80px]"
              placeholder="Текст параграфа..."
            />
            {textArray.length > 1 && (
              <button
                onClick={() => handleRemoveText(index)}
                className="text-red-500 hover:text-red-700 p-1"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
        ))}
        <button onClick={handleAddText} className="btn-secondary btn-sm">
          + Добавить параграф
        </button>
      </div>
      
      {/* Tags */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Теги
        </label>
        <TagInput
          tags={editingNode.tags || []}
          onChange={handleTagsChange}
          suggestions={['start', 'ending', 'combat', 'social', 'exploration', 'tech', 'danger', 'hub', 'clue']}
        />
      </div>
      
      {/* On Enter Effects */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Эффекты при входе (on_enter)
        </label>
        <EffectEditor
          effects={editingNode.on_enter || []}
          onChange={handleOnEnterChange}
        />
      </div>
      
      {/* Options */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-gray-700">
            Варианты выбора ({editingNode.options?.length || 0})
          </label>
          <button onClick={handleAddOption} className="btn-primary btn-sm">
            + Добавить
          </button>
        </div>
        <div className="space-y-4">
          {(editingNode.options || []).map((option, index) => (
            <OptionEditor
              key={option.id || index}
              option={option}
              index={index}
              onChange={(updated) => {
                const options = [...(editingNode.options || [])];
                options[index] = updated;
                handleOptionsChange(options);
              }}
              onDelete={() => {
                const options = (editingNode.options || []).filter((_, i) => i !== index);
                handleOptionsChange(options);
              }}
              availableNodes={Object.keys(campaign?.nodes || {})}
            />
          ))}
        </div>
      </div>
      
      {/* Delete button */}
      <div className="pt-4 border-t">
        <button onClick={handleDeleteNode} className="btn-danger w-full">
          Удалить узел
        </button>
      </div>
    </div>
  );
}
