import { useState } from 'react';
import { useCampaignStore } from '../store/campaignStore';
import type { LootEntry } from '../types/campaign';
import EffectEditor from './EffectEditor';

export default function TablesPanel() {
  const { campaign, updateTable, addTable, deleteTable, saveTables } = useCampaignStore();
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newTableId, setNewTableId] = useState('');
  
  if (!campaign) {
    return (
      <div className="p-4 text-gray-500 text-center">
        Загрузите кампанию для редактирования таблиц
      </div>
    );
  }
  
  const tables = Object.entries(campaign.tables);
  const selectedTable = selectedTableId ? campaign.tables[selectedTableId] : null;
  
  const handleCreateTable = () => {
    if (!newTableId) return;
    const id = newTableId.toLowerCase().replace(/\s/g, '_');
    addTable(id, [{ weight: 100, effects: [{ type: 'message', text: 'Запись таблицы' }] }]);
    setNewTableId('');
    setIsCreating(false);
    setSelectedTableId(id);
  };
  
  const handleDeleteTable = (tableId: string) => {
    if (confirm(`Удалить таблицу "${tableId}"?`)) {
      deleteTable(tableId);
      if (selectedTableId === tableId) {
        setSelectedTableId(null);
      }
    }
  };
  
  return (
    <div className="flex h-full">
      {/* Tables list */}
      <div className="w-64 border-r bg-gray-50 overflow-y-auto">
        <div className="p-3 border-b bg-white sticky top-0">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-gray-900">Таблицы ({tables.length})</h3>
            <button
              onClick={() => setIsCreating(true)}
              className="btn-primary btn-sm"
            >
              + Новая
            </button>
          </div>
          <button onClick={() => saveTables()} className="btn-secondary btn-sm w-full">
            Сохранить tables.json
          </button>
        </div>
        
        <div className="p-2 space-y-1">
          {tables.map(([tableId, entries]) => (
            <button
              key={tableId}
              onClick={() => setSelectedTableId(tableId)}
              className={`w-full text-left p-2 rounded-md transition-colors ${
                selectedTableId === tableId
                  ? 'bg-blue-100 text-blue-800'
                  : 'hover:bg-gray-100'
              }`}
            >
              <div className="font-medium text-sm truncate">{tableId}</div>
              <div className="text-xs text-gray-500">{entries.length} записей</div>
            </button>
          ))}
        </div>
      </div>
      
      {/* Table editor */}
      <div className="flex-1 overflow-y-auto p-4">
        {isCreating ? (
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Новая таблица</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ID таблицы</label>
              <input
                type="text"
                value={newTableId}
                onChange={(e) => setNewTableId(e.target.value)}
                className="input-field"
                placeholder="table_name"
              />
            </div>
            
            <div className="flex gap-2">
              <button onClick={handleCreateTable} className="btn-primary">
                Создать
              </button>
              <button onClick={() => setIsCreating(false)} className="btn-secondary">
                Отмена
              </button>
            </div>
          </div>
        ) : selectedTableId && selectedTable ? (
          <TableEditor
            tableId={selectedTableId}
            entries={selectedTable}
            onChange={(entries) => updateTable(selectedTableId, entries)}
            onDelete={() => handleDeleteTable(selectedTableId)}
          />
        ) : (
          <div className="text-gray-500 text-center">
            Выберите таблицу для редактирования или создайте новую
          </div>
        )}
      </div>
    </div>
  );
}

interface TableEditorProps {
  tableId: string;
  entries: LootEntry[];
  onChange: (entries: LootEntry[]) => void;
  onDelete: () => void;
}

function TableEditor({ tableId, entries, onChange, onDelete }: TableEditorProps) {
  const totalWeight = entries.reduce((sum, e) => sum + e.weight, 0);
  
  const handleAddEntry = () => {
    onChange([...entries, { weight: 10, effects: [{ type: 'message', text: '' }] }]);
  };
  
  const handleUpdateEntry = (index: number, entry: LootEntry) => {
    const newEntries = [...entries];
    newEntries[index] = entry;
    onChange(newEntries);
  };
  
  const handleDeleteEntry = (index: number) => {
    onChange(entries.filter((_, i) => i !== index));
  };
  
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-lg">{tableId}</h3>
          <p className="text-sm text-gray-500">Общий вес: {totalWeight}</p>
        </div>
        <button onClick={onDelete} className="btn-danger btn-sm">
          Удалить таблицу
        </button>
      </div>
      
      <div className="space-y-3">
        {entries.map((entry, index) => {
          const probability = totalWeight > 0 ? ((entry.weight / totalWeight) * 100).toFixed(1) : 0;
          
          return (
            <div key={index} className="p-3 bg-gray-50 rounded-lg border">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-sm font-medium text-gray-600">#{index + 1}</span>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-500">Вес:</label>
                  <input
                    type="number"
                    value={entry.weight}
                    onChange={(e) => handleUpdateEntry(index, { ...entry, weight: parseInt(e.target.value) || 1 })}
                    className="input-field text-sm w-20"
                    min={1}
                  />
                  <span className="text-xs text-gray-400">({probability}%)</span>
                </div>
                <button
                  onClick={() => handleDeleteEntry(index)}
                  className="text-red-500 hover:text-red-700 p-1 ml-auto"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <EffectEditor
                effects={entry.effects}
                onChange={(effects) => handleUpdateEntry(index, { ...entry, effects })}
              />
            </div>
          );
        })}
      </div>
      
      <button onClick={handleAddEntry} className="btn-secondary">
        + Добавить запись
      </button>
    </div>
  );
}
