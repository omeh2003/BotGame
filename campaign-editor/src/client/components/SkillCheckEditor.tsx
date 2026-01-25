import type { SkillCheck, StatType } from '../types/campaign';
import EffectEditor from './EffectEditor';

interface SkillCheckEditorProps {
  checks: SkillCheck[];
  onChange: (checks: SkillCheck[]) => void;
}

const STATS: StatType[] = ['might', 'agility', 'intellect', 'willpower', 'tech'];

export default function SkillCheckEditor({ checks, onChange }: SkillCheckEditorProps) {
  const handleAdd = () => {
    onChange([...checks, { type: 'skill_check', stat: 'intellect', dc: 10 }]);
  };
  
  const handleChange = (index: number, check: SkillCheck) => {
    const newChecks = [...checks];
    newChecks[index] = check;
    onChange(newChecks);
  };
  
  const handleDelete = (index: number) => {
    onChange(checks.filter((_, i) => i !== index));
  };
  
  return (
    <div className="space-y-2">
      {checks.map((check, index) => (
        <div key={index} className="p-2 bg-blue-50 rounded border border-blue-200 space-y-2">
          <div className="flex gap-2 items-center">
            <select
              value={check.stat}
              onChange={(e) => handleChange(index, { ...check, stat: e.target.value as StatType })}
              className="input-field text-xs"
            >
              {STATS.map((stat) => (
                <option key={stat} value={stat}>{stat}</option>
              ))}
            </select>
            <span className="text-xs text-gray-500">DC:</span>
            <input
              type="number"
              value={check.dc}
              onChange={(e) => handleChange(index, { ...check, dc: parseInt(e.target.value) || 1 })}
              className="input-field text-xs w-16"
              min={1}
              max={30}
            />
            <button
              onClick={() => handleDelete(index)}
              className="text-red-500 hover:text-red-700 p-1 ml-auto"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          {/* On Success Effects */}
          <div>
            <label className="text-xs text-green-600 font-medium">При успехе:</label>
            <EffectEditor
              effects={check.on_success || []}
              onChange={(effects) => handleChange(index, { ...check, on_success: effects.length > 0 ? effects : undefined })}
            />
          </div>
          
          {/* On Fail Effects */}
          <div>
            <label className="text-xs text-red-600 font-medium">При провале:</label>
            <EffectEditor
              effects={check.on_fail || []}
              onChange={(effects) => handleChange(index, { ...check, on_fail: effects.length > 0 ? effects : undefined })}
            />
          </div>
        </div>
      ))}
      <button onClick={handleAdd} className="btn-secondary btn-sm">
        + Добавить проверку
      </button>
    </div>
  );
}
