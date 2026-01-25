import type { Effect, EffectType } from '../types/campaign';

interface EffectEditorProps {
  effects: Effect[];
  onChange: (effects: Effect[]) => void;
}

const EFFECT_TYPES: { value: EffectType; label: string }[] = [
  { value: 'modify_resource', label: 'Изменить ресурс' },
  { value: 'modify_stat', label: 'Изменить стат' },
  { value: 'modify_reputation', label: 'Изменить репутацию' },
  { value: 'add_item', label: 'Добавить предмет' },
  { value: 'remove_item', label: 'Удалить предмет' },
  { value: 'add_status', label: 'Добавить статус' },
  { value: 'remove_status', label: 'Удалить статус' },
  { value: 'set_flag', label: 'Установить флаг' },
  { value: 'roll_table', label: 'Бросок по таблице' },
  { value: 'message', label: 'Сообщение' },
];

export default function EffectEditor({ effects, onChange }: EffectEditorProps) {
  const handleAdd = () => {
    onChange([...effects, { type: 'message', text: '' }]);
  };
  
  const handleChange = (index: number, effect: Effect) => {
    const newEffects = [...effects];
    newEffects[index] = effect;
    onChange(newEffects);
  };
  
  const handleDelete = (index: number) => {
    onChange(effects.filter((_, i) => i !== index));
  };
  
  return (
    <div className="space-y-2">
      {effects.map((effect, index) => (
        <div key={index} className="flex gap-2 items-start p-2 bg-gray-50 rounded border">
          <select
            value={effect.type}
            onChange={(e) => handleChange(index, { ...effect, type: e.target.value as EffectType })}
            className="input-field text-xs w-40"
          >
            {EFFECT_TYPES.map((type) => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>
          
          <div className="flex-1 space-y-1">
            {renderEffectFields(effect, (updated) => handleChange(index, updated))}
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
        + Добавить эффект
      </button>
    </div>
  );
}

function renderEffectFields(effect: Effect, onChange: (effect: Effect) => void) {
  switch (effect.type) {
    case 'modify_resource':
    case 'modify_stat':
      return (
        <div className="flex gap-2">
          <input
            type="text"
            value={effect.key || ''}
            onChange={(e) => onChange({ ...effect, key: e.target.value })}
            className="input-field text-xs flex-1"
            placeholder="key (hp, ammo...)"
          />
          <input
            type="number"
            value={effect.delta || 0}
            onChange={(e) => onChange({ ...effect, delta: parseInt(e.target.value) || 0 })}
            className="input-field text-xs w-20"
            placeholder="delta"
          />
        </div>
      );
    
    case 'modify_reputation':
      return (
        <div className="flex gap-2">
          <input
            type="text"
            value={effect.faction || ''}
            onChange={(e) => onChange({ ...effect, faction: e.target.value })}
            className="input-field text-xs flex-1"
            placeholder="faction"
          />
          <input
            type="number"
            value={effect.delta || 0}
            onChange={(e) => onChange({ ...effect, delta: parseInt(e.target.value) || 0 })}
            className="input-field text-xs w-20"
            placeholder="delta"
          />
        </div>
      );
    
    case 'add_item':
    case 'remove_item':
      return (
        <input
          type="text"
          value={effect.id || ''}
          onChange={(e) => onChange({ ...effect, id: e.target.value })}
          className="input-field text-xs"
          placeholder="item_id"
        />
      );
    
    case 'add_status':
    case 'remove_status':
      return (
        <input
          type="text"
          value={effect.status || ''}
          onChange={(e) => onChange({ ...effect, status: e.target.value })}
          className="input-field text-xs"
          placeholder="status"
        />
      );
    
    case 'set_flag':
      return (
        <div className="flex gap-2">
          <input
            type="text"
            value={effect.flag || ''}
            onChange={(e) => onChange({ ...effect, flag: e.target.value })}
            className="input-field text-xs flex-1"
            placeholder="flag_name"
          />
          <select
            value={effect.value?.toString() || 'true'}
            onChange={(e) => onChange({ ...effect, value: e.target.value === 'true' })}
            className="input-field text-xs w-20"
          >
            <option value="true">true</option>
            <option value="false">false</option>
          </select>
        </div>
      );
    
    case 'roll_table':
      return (
        <input
          type="text"
          value={effect.table || ''}
          onChange={(e) => onChange({ ...effect, table: e.target.value })}
          className="input-field text-xs"
          placeholder="table_name"
        />
      );
    
    case 'message':
      return (
        <input
          type="text"
          value={effect.text || ''}
          onChange={(e) => onChange({ ...effect, text: e.target.value })}
          className="input-field text-xs"
          placeholder="Текст сообщения"
        />
      );
    
    default:
      return null;
  }
}
