import { useState } from 'react';
import { useCampaignStore } from '../store/campaignStore';
import type { ItemDefinition } from '../types/campaign';
import TagInput from './TagInput';

export default function ItemsPanel() {
  const { campaign, updateItem, addItem, deleteItem, saveItems } = useCampaignStore();
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newItem, setNewItem] = useState<ItemDefinition>({ id: '', name: '', description: '', tags: [] });
  
  if (!campaign) {
    return (
      <div className="p-4 text-gray-500 text-center">
        Загрузите кампанию для редактирования предметов
      </div>
    );
  }
  
  const items = Object.values(campaign.items);
  const selectedItem = selectedItemId ? campaign.items[selectedItemId] : null;
  
  const handleCreateItem = () => {
    if (!newItem.id || !newItem.name) return;
    addItem(newItem);
    setNewItem({ id: '', name: '', description: '', tags: [] });
    setIsCreating(false);
    setSelectedItemId(newItem.id);
  };
  
  const handleUpdateItem = (item: ItemDefinition) => {
    updateItem(item.id, item);
  };
  
  const handleDeleteItem = (itemId: string) => {
    if (confirm(`Удалить предмет "${itemId}"?`)) {
      deleteItem(itemId);
      if (selectedItemId === itemId) {
        setSelectedItemId(null);
      }
    }
  };
  
  return (
    <div className="flex h-full">
      {/* Items list */}
      <div className="w-64 border-r bg-gray-50 overflow-y-auto">
        <div className="p-3 border-b bg-white sticky top-0">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-gray-900">Предметы ({items.length})</h3>
            <button
              onClick={() => setIsCreating(true)}
              className="btn-primary btn-sm"
            >
              + Новый
            </button>
          </div>
          <button onClick={() => saveItems()} className="btn-secondary btn-sm w-full">
            Сохранить items.json
          </button>
        </div>
        
        <div className="p-2 space-y-1">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => setSelectedItemId(item.id)}
              className={`w-full text-left p-2 rounded-md transition-colors ${
                selectedItemId === item.id
                  ? 'bg-blue-100 text-blue-800'
                  : 'hover:bg-gray-100'
              }`}
            >
              <div className="font-medium text-sm truncate">{item.name}</div>
              <div className="text-xs text-gray-500 truncate">{item.id}</div>
            </button>
          ))}
        </div>
      </div>
      
      {/* Item editor */}
      <div className="flex-1 overflow-y-auto p-4">
        {isCreating ? (
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Новый предмет</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ID</label>
              <input
                type="text"
                value={newItem.id}
                onChange={(e) => setNewItem({ ...newItem, id: e.target.value.toLowerCase().replace(/\s/g, '_') })}
                className="input-field"
                placeholder="item_id"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Название</label>
              <input
                type="text"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="input-field"
                placeholder="Название предмета"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
              <textarea
                value={newItem.description || ''}
                onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                className="input-field min-h-[80px]"
                placeholder="Описание предмета..."
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Теги</label>
              <TagInput
                tags={newItem.tags || []}
                onChange={(tags) => setNewItem({ ...newItem, tags })}
                suggestions={['weapon', 'armor', 'consumable', 'key', 'document', 'tech', 'chaos', 'evidence']}
              />
            </div>
            
            <div className="flex gap-2">
              <button onClick={handleCreateItem} className="btn-primary">
                Создать
              </button>
              <button onClick={() => setIsCreating(false)} className="btn-secondary">
                Отмена
              </button>
            </div>
          </div>
        ) : selectedItem ? (
          <ItemEditor
            item={selectedItem}
            onChange={handleUpdateItem}
            onDelete={() => handleDeleteItem(selectedItem.id)}
          />
        ) : (
          <div className="text-gray-500 text-center">
            Выберите предмет для редактирования или создайте новый
          </div>
        )}
      </div>
    </div>
  );
}

interface ItemEditorProps {
  item: ItemDefinition;
  onChange: (item: ItemDefinition) => void;
  onDelete: () => void;
}

function ItemEditor({ item, onChange, onDelete }: ItemEditorProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-lg">{item.name}</h3>
        <button onClick={onDelete} className="btn-danger btn-sm">
          Удалить
        </button>
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">ID</label>
        <input
          type="text"
          value={item.id}
          disabled
          className="input-field bg-gray-100"
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Название</label>
        <input
          type="text"
          value={item.name}
          onChange={(e) => onChange({ ...item, name: e.target.value })}
          className="input-field"
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
        <textarea
          value={item.description || ''}
          onChange={(e) => onChange({ ...item, description: e.target.value })}
          className="input-field min-h-[100px]"
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Теги</label>
        <TagInput
          tags={item.tags || []}
          onChange={(tags) => onChange({ ...item, tags })}
          suggestions={['weapon', 'armor', 'consumable', 'key', 'document', 'tech', 'chaos', 'evidence', 'ranged', 'medical', 'junk', 'trade', 'augment']}
        />
      </div>
    </div>
  );
}
