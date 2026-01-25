import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Campaigns path - use environment variable or default to ../campaigns relative to project
const CAMPAIGNS_PATH = process.env.CAMPAIGNS_PATH || path.join(__dirname, '../../../campaigns');

interface CampaignListItem {
  id: string;
  title: string;
  description?: string;
}

interface Campaign {
  id: string;
  manifest: Record<string, unknown>;
  nodes: Record<string, unknown>;
  items: Record<string, unknown>;
  tables: Record<string, unknown>;
}

async function readJsonFile(filePath: string): Promise<Record<string, unknown> | null> {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

async function writeJsonFile(filePath: string, data: unknown): Promise<void> {
  const content = JSON.stringify(data, null, 2);
  await fs.writeFile(filePath, content, 'utf-8');
}

export async function listCampaigns(): Promise<CampaignListItem[]> {
  const entries = await fs.readdir(CAMPAIGNS_PATH, { withFileTypes: true });
  const campaigns: CampaignListItem[] = [];

  for (const entry of entries) {
    if (entry.isDirectory()) {
      const manifestPath = path.join(CAMPAIGNS_PATH, entry.name, 'manifest.json');
      const manifest = await readJsonFile(manifestPath);
      
      if (manifest && typeof manifest === 'object' && 'campaign' in manifest) {
        const campaignMeta = manifest.campaign as Record<string, unknown>;
        campaigns.push({
          id: entry.name,
          title: (campaignMeta.title as string) || entry.name,
          description: campaignMeta.description as string | undefined,
        });
      }
    }
  }

  return campaigns;
}

export async function loadCampaign(id: string): Promise<Campaign | null> {
  const campaignPath = path.join(CAMPAIGNS_PATH, id);
  
  try {
    await fs.access(campaignPath);
  } catch {
    return null;
  }

  const [manifest, nodes, items, tables] = await Promise.all([
    readJsonFile(path.join(campaignPath, 'manifest.json')),
    readJsonFile(path.join(campaignPath, 'nodes.json')),
    readJsonFile(path.join(campaignPath, 'items.json')),
    readJsonFile(path.join(campaignPath, 'tables.json')),
  ]);

  return {
    id,
    manifest: manifest || {},
    nodes: nodes || {},
    items: items || {},
    tables: tables || {},
  };
}

export async function saveManifest(id: string, data: unknown): Promise<void> {
  const filePath = path.join(CAMPAIGNS_PATH, id, 'manifest.json');
  await writeJsonFile(filePath, data);
}

export async function saveNodes(id: string, data: unknown): Promise<void> {
  const filePath = path.join(CAMPAIGNS_PATH, id, 'nodes.json');
  await writeJsonFile(filePath, data);
}

export async function saveItems(id: string, data: unknown): Promise<void> {
  const filePath = path.join(CAMPAIGNS_PATH, id, 'items.json');
  await writeJsonFile(filePath, data);
}

export async function saveTables(id: string, data: unknown): Promise<void> {
  const filePath = path.join(CAMPAIGNS_PATH, id, 'tables.json');
  await writeJsonFile(filePath, data);
}
