import type { Campaign, CampaignListItem, CampaignManifest, CampaignNode, ItemDefinition, LootEntry } from '../types/campaign';

const API_BASE = '/api';

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || `HTTP error ${response.status}`);
  }

  return response.json();
}

export async function getCampaigns(): Promise<CampaignListItem[]> {
  return fetchJSON<CampaignListItem[]>(`${API_BASE}/campaigns`);
}

export async function getCampaign(id: string): Promise<Campaign> {
  return fetchJSON<Campaign>(`${API_BASE}/campaigns/${id}`);
}

export async function saveManifest(id: string, manifest: CampaignManifest): Promise<void> {
  await fetchJSON(`${API_BASE}/campaigns/${id}/manifest`, {
    method: 'PUT',
    body: JSON.stringify(manifest),
  });
}

export async function saveNodes(id: string, nodes: Record<string, CampaignNode>): Promise<void> {
  await fetchJSON(`${API_BASE}/campaigns/${id}/nodes`, {
    method: 'PUT',
    body: JSON.stringify(nodes),
  });
}

export async function saveItems(id: string, items: Record<string, ItemDefinition>): Promise<void> {
  await fetchJSON(`${API_BASE}/campaigns/${id}/items`, {
    method: 'PUT',
    body: JSON.stringify(items),
  });
}

export async function saveTables(id: string, tables: Record<string, LootEntry[]>): Promise<void> {
  await fetchJSON(`${API_BASE}/campaigns/${id}/tables`, {
    method: 'PUT',
    body: JSON.stringify(tables),
  });
}
