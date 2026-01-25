import { create } from 'zustand';
import type { Campaign, CampaignNode, CampaignManifest, ItemDefinition, LootEntry } from '../types/campaign';
import * as api from '../api/campaigns';

interface CampaignState {
  // Current campaign data
  campaign: Campaign | null;
  isLoading: boolean;
  error: string | null;
  hasUnsavedChanges: boolean;

  // Selection
  selectedNodeId: string | null;
  activeTab: 'nodes' | 'items' | 'tables' | 'manifest';

  // Actions
  loadCampaign: (id: string) => Promise<void>;
  selectNode: (nodeId: string | null) => void;
  setActiveTab: (tab: 'nodes' | 'items' | 'tables' | 'manifest') => void;

  // Node operations
  updateNode: (nodeId: string, node: CampaignNode) => void;
  addNode: (nodeId: string, node: CampaignNode) => void;
  deleteNode: (nodeId: string) => void;
  updateNodePosition: (nodeId: string, position: { x: number; y: number }) => void;
  updateAllNodePositions: (positions: Record<string, { x: number; y: number }>) => void;

  // Manifest operations
  updateManifest: (manifest: CampaignManifest) => void;

  // Items operations
  updateItem: (itemId: string, item: ItemDefinition) => void;
  addItem: (item: ItemDefinition) => void;
  deleteItem: (itemId: string) => void;

  // Tables operations
  updateTable: (tableId: string, entries: LootEntry[]) => void;
  addTable: (tableId: string, entries: LootEntry[]) => void;
  deleteTable: (tableId: string) => void;

  // Save operations
  saveNodes: () => Promise<void>;
  saveManifest: () => Promise<void>;
  saveItems: () => Promise<void>;
  saveTables: () => Promise<void>;
  saveAll: () => Promise<void>;
}

export const useCampaignStore = create<CampaignState>((set, get) => ({
  campaign: null,
  isLoading: false,
  error: null,
  hasUnsavedChanges: false,
  selectedNodeId: null,
  activeTab: 'nodes',

  loadCampaign: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const campaign = await api.getCampaign(id);
      set({ campaign, isLoading: false, hasUnsavedChanges: false, selectedNodeId: null });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  selectNode: (nodeId: string | null) => {
    set({ selectedNodeId: nodeId });
  },

  setActiveTab: (tab) => {
    set({ activeTab: tab, selectedNodeId: null });
  },

  updateNode: (nodeId: string, node: CampaignNode) => {
    const { campaign } = get();
    if (!campaign) return;

    set({
      campaign: {
        ...campaign,
        nodes: { ...campaign.nodes, [nodeId]: node },
      },
      hasUnsavedChanges: true,
    });
  },

  addNode: (nodeId: string, node: CampaignNode) => {
    const { campaign } = get();
    if (!campaign) return;

    set({
      campaign: {
        ...campaign,
        nodes: { ...campaign.nodes, [nodeId]: node },
      },
      hasUnsavedChanges: true,
      selectedNodeId: nodeId,
    });
  },

  deleteNode: (nodeId: string) => {
    const { campaign, selectedNodeId } = get();
    if (!campaign) return;

    const newNodes = { ...campaign.nodes };
    delete newNodes[nodeId];

    set({
      campaign: { ...campaign, nodes: newNodes },
      hasUnsavedChanges: true,
      selectedNodeId: selectedNodeId === nodeId ? null : selectedNodeId,
    });
  },

  updateNodePosition: (nodeId: string, position: { x: number; y: number }) => {
    const { campaign } = get();
    if (!campaign) return;

    const node = campaign.nodes[nodeId];
    if (!node) return;

    set({
      campaign: {
        ...campaign,
        nodes: {
          ...campaign.nodes,
          [nodeId]: { ...node, _position: position },
        },
      },
      hasUnsavedChanges: true,
    });
  },

  updateAllNodePositions: (positions: Record<string, { x: number; y: number }>) => {
    const { campaign } = get();
    if (!campaign) return;

    const updatedNodes = { ...campaign.nodes };
    for (const [nodeId, position] of Object.entries(positions)) {
      if (updatedNodes[nodeId]) {
        updatedNodes[nodeId] = { ...updatedNodes[nodeId], _position: position };
      }
    }

    set({
      campaign: { ...campaign, nodes: updatedNodes },
      hasUnsavedChanges: true,
    });
  },

  updateManifest: (manifest: CampaignManifest) => {
    const { campaign } = get();
    if (!campaign) return;

    set({
      campaign: { ...campaign, manifest },
      hasUnsavedChanges: true,
    });
  },

  updateItem: (itemId: string, item: ItemDefinition) => {
    const { campaign } = get();
    if (!campaign) return;

    set({
      campaign: {
        ...campaign,
        items: { ...campaign.items, [itemId]: item },
      },
      hasUnsavedChanges: true,
    });
  },

  addItem: (item: ItemDefinition) => {
    const { campaign } = get();
    if (!campaign) return;

    set({
      campaign: {
        ...campaign,
        items: { ...campaign.items, [item.id]: item },
      },
      hasUnsavedChanges: true,
    });
  },

  deleteItem: (itemId: string) => {
    const { campaign } = get();
    if (!campaign) return;

    const newItems = { ...campaign.items };
    delete newItems[itemId];

    set({
      campaign: { ...campaign, items: newItems },
      hasUnsavedChanges: true,
    });
  },

  updateTable: (tableId: string, entries: LootEntry[]) => {
    const { campaign } = get();
    if (!campaign) return;

    set({
      campaign: {
        ...campaign,
        tables: { ...campaign.tables, [tableId]: entries },
      },
      hasUnsavedChanges: true,
    });
  },

  addTable: (tableId: string, entries: LootEntry[]) => {
    const { campaign } = get();
    if (!campaign) return;

    set({
      campaign: {
        ...campaign,
        tables: { ...campaign.tables, [tableId]: entries },
      },
      hasUnsavedChanges: true,
    });
  },

  deleteTable: (tableId: string) => {
    const { campaign } = get();
    if (!campaign) return;

    const newTables = { ...campaign.tables };
    delete newTables[tableId];

    set({
      campaign: { ...campaign, tables: newTables },
      hasUnsavedChanges: true,
    });
  },

  saveNodes: async () => {
    const { campaign } = get();
    if (!campaign) return;

    try {
      await api.saveNodes(campaign.id, campaign.nodes);
      set({ hasUnsavedChanges: false });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  saveManifest: async () => {
    const { campaign } = get();
    if (!campaign) return;

    try {
      await api.saveManifest(campaign.id, campaign.manifest);
      set({ hasUnsavedChanges: false });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  saveItems: async () => {
    const { campaign } = get();
    if (!campaign) return;

    try {
      await api.saveItems(campaign.id, campaign.items);
      set({ hasUnsavedChanges: false });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  saveTables: async () => {
    const { campaign } = get();
    if (!campaign) return;

    try {
      await api.saveTables(campaign.id, campaign.tables);
      set({ hasUnsavedChanges: false });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  saveAll: async () => {
    const { campaign } = get();
    if (!campaign) return;

    try {
      await Promise.all([
        api.saveManifest(campaign.id, campaign.manifest),
        api.saveNodes(campaign.id, campaign.nodes),
        api.saveItems(campaign.id, campaign.items),
        api.saveTables(campaign.id, campaign.tables),
      ]);
      set({ hasUnsavedChanges: false });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },
}));
