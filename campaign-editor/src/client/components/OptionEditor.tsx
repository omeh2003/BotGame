import { useState } from 'react';
import type { Option } from '../types/campaign';
import ConditionEditor from './ConditionEditor';
import EffectEditor from './EffectEditor';
import SkillCheckEditor from './SkillCheckEditor';

interface OptionEditorProps {
  option: Option;
  index: number;
  onChange: (option: Option) => void;
  onDelete: () => void;
  availableNodes: string[];
}

export default function OptionEditor({
  option,
  index,
  onChange,
  onDelete,
  availableNodes,
}: OptionEditorProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const handleChange = <K extends keyof Option>(key: K, value: Option[K]) => {
    onChange({ ...option, [key]: value });
  };
  
  const handleActionChange = <K extends keyof NonNullable<Option['action']>>(
    key: K,
    value: NonNullable<Option['action']>[K]
  ) => {
    onChange({
      ...option,
      action: { ...option.action, [key]: value },
    });
  };
  
  const handleGotoChange = (type: 'next' | 'success' | 'fail', value: string) => {
    const goto = { ...option.action?.goto };
    if (value) {
      goto[type] = value;
    } else {
      delete goto[type];
    }
    handleActionChange('goto', goto);
  };
  
  return (
    <div className="border rounded-lg bg-gray-50 overflow-hidden">
      {/* Header - always visible */}
      <div
        className="flex items-center gap-2 p-3 cursor-pointer hover:bg-gray-100"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <svg
          className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <span className="text-sm font-medium text-gray-600">#{index + 1}</span>
        <span className="flex-1 text-sm truncate">{option.label}</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="text-red-500 hover:text-red-700 p-1"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      
      {/* Expanded content */}
      {isExpanded && (
        <div className="p-3 border-t space-y-4 bg-white">
          {/* ID */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">ID</label>
            <input
              type="text"
              value={option.id || ''}
              onChange={(e) => handleChange('id', e.target.value)}
              className="input-field text-sm"
              placeholder="option_id"
            />
          </div>
          
          {/* Label */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Текст кнопки</label>
            <input
              type="text"
              value={option.label}
              onChange={(e) => handleChange('label', e.target.value)}
              className="input-field text-sm"
              placeholder="Текст варианта выбора"
            />
          </div>
          
          {/* Conditions */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Условия</label>
            <ConditionEditor
              conditions={option.conditions || []}
              onChange={(conditions) => handleChange('conditions', conditions.length > 0 ? conditions : undefined)}
            />
          </div>
          
          {/* Skill Checks */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Проверки навыков</label>
            <SkillCheckEditor
              checks={option.action?.checks || []}
              onChange={(checks) => handleActionChange('checks', checks.length > 0 ? checks : undefined)}
            />
          </div>
          
          {/* Effects */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Эффекты</label>
            <EffectEditor
              effects={option.action?.effects || []}
              onChange={(effects) => handleActionChange('effects', effects.length > 0 ? effects : undefined)}
            />
          </div>
          
          {/* Goto */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Переходы</label>
            <div className="space-y-2">
              <div className="flex gap-2 items-center">
                <span className="text-xs text-gray-500 w-16">next:</span>
                <select
                  value={option.action?.goto?.next || ''}
                  onChange={(e) => handleGotoChange('next', e.target.value)}
                  className="input-field text-sm flex-1"
                >
                  <option value="">-- не выбрано --</option>
                  {availableNodes.map((nodeId) => (
                    <option key={nodeId} value={nodeId}>{nodeId}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 items-center">
                <span className="text-xs text-green-600 w-16">success:</span>
                <select
                  value={option.action?.goto?.success || ''}
                  onChange={(e) => handleGotoChange('success', e.target.value)}
                  className="input-field text-sm flex-1"
                >
                  <option value="">-- не выбрано --</option>
                  {availableNodes.map((nodeId) => (
                    <option key={nodeId} value={nodeId}>{nodeId}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 items-center">
                <span className="text-xs text-red-600 w-16">fail:</span>
                <select
                  value={option.action?.goto?.fail || ''}
                  onChange={(e) => handleGotoChange('fail', e.target.value)}
                  className="input-field text-sm flex-1"
                >
                  <option value="">-- не выбрано --</option>
                  {availableNodes.map((nodeId) => (
                    <option key={nodeId} value={nodeId}>{nodeId}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
