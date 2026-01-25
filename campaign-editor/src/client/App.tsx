import { useCampaignStore } from './store/campaignStore';
import Sidebar from './components/Sidebar';
import CampaignGraph from './components/CampaignGraph';
import NodeEditor from './components/NodeEditor';
import ItemsPanel from './components/ItemsPanel';
import TablesPanel from './components/TablesPanel';
import ManifestEditor from './components/ManifestEditor';

export default function App() {
  const { campaign, activeTab, selectedNodeId, error } = useCampaignStore();
  
  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Header */}
      <header className="bg-white border-b px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-gray-900">Campaign Editor</h1>
          {campaign && (
            <span className="px-2 py-1 bg-gray-100 rounded text-sm text-gray-600">
              {campaign.manifest.campaign.title}
            </span>
          )}
        </div>
        <div className="text-sm text-gray-500">
          {campaign && (
            <span>
              {Object.keys(campaign.nodes).length} узлов | {Object.keys(campaign.items).length} предметов
            </span>
          )}
        </div>
      </header>
      
      {/* Error banner */}
      {error && (
        <div className="bg-red-100 border-b border-red-200 px-4 py-2 text-red-700 text-sm">
          Ошибка: {error}
        </div>
      )}
      
      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <div className="w-72 border-r bg-white flex-shrink-0 overflow-hidden">
          <Sidebar />
        </div>
        
        {/* Main area - depends on active tab */}
        <div className="flex-1 flex overflow-hidden">
          {activeTab === 'nodes' && (
            <>
              {/* Graph */}
              <div className="flex-1 bg-gray-50">
                <CampaignGraph />
              </div>
              
              {/* Node Editor Panel */}
              {selectedNodeId && campaign && (
                <div className="w-96 border-l bg-white flex-shrink-0 overflow-hidden">
                  <NodeEditor />
                </div>
              )}
            </>
          )}
          
          {activeTab === 'items' && (
            <div className="flex-1 bg-white">
              <ItemsPanel />
            </div>
          )}
          
          {activeTab === 'tables' && (
            <div className="flex-1 bg-white">
              <TablesPanel />
            </div>
          )}
          
          {activeTab === 'manifest' && (
            <div className="flex-1 bg-gray-50 overflow-y-auto">
              <ManifestEditor />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
