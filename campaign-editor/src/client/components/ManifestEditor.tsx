import { useCampaignStore } from '../store/campaignStore';
import type { CampaignManifest } from '../types/campaign';

export default function ManifestEditor() {
  const { campaign, updateManifest, saveManifest } = useCampaignStore();
  
  if (!campaign) {
    return (
      <div className="p-4 text-gray-500 text-center">
        Загрузите кампанию для редактирования манифеста
      </div>
    );
  }
  
  const manifest = campaign.manifest;
  const nodeIds = Object.keys(campaign.nodes);
  
  const handleChange = <K extends keyof CampaignManifest>(key: K, value: CampaignManifest[K]) => {
    updateManifest({ ...manifest, [key]: value });
  };
  
  const handleCampaignMetaChange = <K extends keyof CampaignManifest['campaign']>(
    key: K,
    value: CampaignManifest['campaign'][K]
  ) => {
    updateManifest({
      ...manifest,
      campaign: { ...manifest.campaign, [key]: value },
    });
  };
  
  const handleDefinitionsChange = <K extends keyof NonNullable<CampaignManifest['definitions']>>(
    key: K,
    value: string
  ) => {
    const definitions = manifest.definitions || {};
    const array = value.split(',').map((s) => s.trim()).filter(Boolean);
    updateManifest({
      ...manifest,
      definitions: { ...definitions, [key]: array },
    });
  };
  
  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">Манифест кампании</h2>
        <button onClick={() => saveManifest()} className="btn-primary">
          Сохранить manifest.json
        </button>
      </div>
      
      {/* Campaign Meta */}
      <div className="bg-white p-4 rounded-lg border space-y-4">
        <h3 className="font-medium text-gray-700">Метаданные кампании</h3>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ID</label>
            <input
              type="text"
              value={manifest.campaign.id}
              onChange={(e) => handleCampaignMetaChange('id', e.target.value)}
              className="input-field"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Версия</label>
            <input
              type="text"
              value={manifest.campaign.version || '1.0.0'}
              onChange={(e) => handleCampaignMetaChange('version', e.target.value)}
              className="input-field"
              placeholder="1.0.0"
            />
          </div>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Название</label>
          <input
            type="text"
            value={manifest.campaign.title}
            onChange={(e) => handleCampaignMetaChange('title', e.target.value)}
            className="input-field"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Автор</label>
          <input
            type="text"
            value={manifest.campaign.author || ''}
            onChange={(e) => handleCampaignMetaChange('author', e.target.value)}
            className="input-field"
            placeholder="Автор кампании"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
          <textarea
            value={manifest.campaign.description || ''}
            onChange={(e) => handleCampaignMetaChange('description', e.target.value)}
            className="input-field min-h-[100px]"
            placeholder="Описание кампании..."
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Сеттинг</label>
          <input
            type="text"
            value={manifest.campaign.setting || 'Warhammer40K'}
            onChange={(e) => handleCampaignMetaChange('setting', e.target.value)}
            className="input-field"
          />
        </div>
      </div>
      
      {/* Start Node */}
      <div className="bg-white p-4 rounded-lg border">
        <label className="block text-sm font-medium text-gray-700 mb-1">Стартовый узел</label>
        <select
          value={manifest.start_node}
          onChange={(e) => handleChange('start_node', e.target.value)}
          className="input-field"
        >
          <option value="">-- выберите --</option>
          {nodeIds.map((nodeId) => (
            <option key={nodeId} value={nodeId}>{nodeId}</option>
          ))}
        </select>
      </div>
      
      {/* Definitions */}
      <div className="bg-white p-4 rounded-lg border space-y-4">
        <h3 className="font-medium text-gray-700">Определения (definitions)</h3>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Статы (через запятую)
          </label>
          <input
            type="text"
            value={manifest.definitions?.stats?.join(', ') || ''}
            onChange={(e) => handleDefinitionsChange('stats', e.target.value)}
            className="input-field"
            placeholder="might, agility, intellect, willpower, tech"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Ресурсы (через запятую)
          </label>
          <input
            type="text"
            value={manifest.definitions?.resources?.join(', ') || ''}
            onChange={(e) => handleDefinitionsChange('resources', e.target.value)}
            className="input-field"
            placeholder="hp, ammo, medkits, throne, corruption, suspicion"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Фракции (через запятую)
          </label>
          <input
            type="text"
            value={manifest.definitions?.factions?.join(', ') || ''}
            onChange={(e) => handleDefinitionsChange('factions', e.target.value)}
            className="input-field"
            placeholder="inquisition, mechanicus, guard, cult"
          />
        </div>
      </div>
    </div>
  );
}
