import type { Condition, ConditionType } from '../types/campaign';

interface ConditionEditorProps {
  conditions: Condition[];
  onChange: (conditions: Condition[]) => void;
}

const CONDITION_TYPES: { value: ConditionType; label: string }[] = [
  { value: 'resource_gte', label: 'Ресурс >=' },
  { value: 'resource_lte', label: 'Ресурс <=' },
  { value: 'stat_gte', label: 'Стат >=' },
  { value: 'stat_lte', label: 'Стат <=' },
  { value: 'reputation_gte', label: 'Репутация >=' },
  { value: 'has_item', label: 'Есть предмет' },
  { value: 'not_has_item', label: 'Нет предмета' },
  { value: 'has_status', label: 'Есть статус' },
  { value: 'not_has_status', label: 'Нет статуса' },
  { value: 'flag_is', label: 'Флаг равен' },
];

export default function ConditionEditor({ conditions, onChange }: ConditionEditorProps) {
  const handleAdd = () => {
    onChange([...conditions, { type: 'resource_gte', key: '', value: 0 }]);
  };
  
  const handleChange = (index: number, condition: Condition) => {
    const newConditions = [...conditions];
    newConditions[index] = condition;
    onChange(newConditions);
  };
  
  const handleDelete = (index: number) => {
    onChange(conditions.filter((_, i) => i !== index));
  };
  
  return (
    <div className="space-y-2">
      {conditions.map((condition, index) => (
        <div key={index} className="flex gap-2 items-center p-2 bg-yellow-50 rounded border border-yellow-200">
          <select
            value={condition.type}
            onChange={(e) => handleChange(index, { ...condition, type: e.target.value as ConditionType })}
            className="input-field text-xs w-36"
          >
            {CONDITION_TYPES.map((type) => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>
          
          <div className="flex-1">
            {renderConditionFields(condition, (updated) => handleChange(index, updated))}
          </div>
          
          <button
            onClick={() => handleDelete(index)}
            className="text-red-500 hover:text-red-700 p-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}
      <button onClick={handleAdd} className="btn-secondary btn-sm">
        + Добавить условие
      </button>
    </div>
  );
}

function renderConditionFields(condition: Condition, onChange: (condition: Condition) => void) {
  switch (condition.type) {
    case 'resource_gte':
    case 'resource_lte':
      return (
        <div className="flex gap-2">
          <input
            type="text"
            value={condition.key || ''}
            onChange={(e) => onChange({ ...condition, key: e.target.value })}
            className="input-field text-xs flex-1"
            placeholder="key (hp, ammo...)"
          />
          <input
            type="number"
            value={(condition.value as number) || 0}
            onChange={(e) => onChange({ ...condition, value: parseInt(e.target.value) || 0 })}
            className="input-field text-xs w-20"
            placeholder="value"
          />
        </div>
      );
    
    case 'stat_gte':
    case 'stat_lte':
      return (
        <div className="flex gap-2">
          <select
            value={condition.stat || ''}
            onChange={(e) => onChange({ ...condition, stat: e.target.value })}
            className="input-field text-xs flex-1"
          >
            <option value="">-- выберите --</option>
            <option value="might">might</option>
            <option value="agility">agility</option>
            <option value="intellect">intellect</option>
            <option value="willpower">willpower</option>
            <option value="tech">tech</option>
          </select>
          <input
            type="number"
            value={(condition.value as number) || 0}
            onChange={(e) => onChange({ ...condition, value: parseInt(e.target.value) || 0 })}
            className="input-field text-xs w-20"
            placeholder="value"
          />
        </div>
      );
    
    case 'reputation_gte':
      return (
        <div className="flex gap-2">
          <input
            type="text"
            value={condition.faction || ''}
            onChange={(e) => onChange({ ...condition, faction: e.target.value })}
            className="input-field text-xs flex-1"
            placeholder="faction"
          />
          <input
            type="number"
            value={(condition.value as number) || 0}
            onChange={(e) => onChange({ ...condition, value: parseInt(e.target.value) || 0 })}
            className="input-field text-xs w-20"
            placeholder="value"
          />
        </div>
      );
    
    case 'has_item':
    case 'not_has_item':
      return (
        <input
          type="text"
          value={condition.id || ''}
          onChange={(e) => onChange({ ...condition, id: e.target.value })}
          className="input-field text-xs"
          placeholder="item_id"
        />
      );
    
    case 'has_status':
    case 'not_has_status':
      return (
        <input
          type="text"
          value={condition.status || ''}
          onChange={(e) => onChange({ ...condition, status: e.target.value })}
          className="input-field text-xs"
          placeholder="status"
        />
      );
    
    case 'flag_is':
      return (
        <div className="flex gap-2">
          <input
            type="text"
            value={condition.flag || ''}
            onChange={(e) => onChange({ ...condition, flag: e.target.value })}
            className="input-field text-xs flex-1"
            placeholder="flag_name"
          />
          <select
            value={condition.value?.toString() || 'true'}
            onChange={(e) => onChange({ ...condition, value: e.target.value === 'true' })}
            className="input-field text-xs w-20"
          >
            <option value="true">true</option>
            <option value="false">false</option>
          </select>
        </div>
      );
    
    default:
      return null;
  }
}
