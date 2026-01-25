import { Router } from 'express';
import * as fileService from '../services/fileService.js';

const router = Router();

// GET /api/campaigns - List all campaigns
router.get('/', async (_req, res) => {
  try {
    const campaigns = await fileService.listCampaigns();
    res.json(campaigns);
  } catch (error) {
    console.error('Error listing campaigns:', error);
    res.status(500).json({ error: 'Failed to list campaigns' });
  }
});

// GET /api/campaigns/:id - Get full campaign data
router.get('/:id', async (req, res) => {
  try {
    const campaign = await fileService.loadCampaign(req.params.id);
    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found' });
    }
    res.json(campaign);
  } catch (error) {
    console.error('Error loading campaign:', error);
    res.status(500).json({ error: 'Failed to load campaign' });
  }
});

// PUT /api/campaigns/:id/manifest - Save manifest.json
router.put('/:id/manifest', async (req, res) => {
  try {
    await fileService.saveManifest(req.params.id, req.body);
    res.json({ success: true });
  } catch (error) {
    console.error('Error saving manifest:', error);
    res.status(500).json({ error: 'Failed to save manifest' });
  }
});

// PUT /api/campaigns/:id/nodes - Save nodes.json
router.put('/:id/nodes', async (req, res) => {
  try {
    await fileService.saveNodes(req.params.id, req.body);
    res.json({ success: true });
  } catch (error) {
    console.error('Error saving nodes:', error);
    res.status(500).json({ error: 'Failed to save nodes' });
  }
});

// PUT /api/campaigns/:id/items - Save items.json
router.put('/:id/items', async (req, res) => {
  try {
    await fileService.saveItems(req.params.id, req.body);
    res.json({ success: true });
  } catch (error) {
    console.error('Error saving items:', error);
    res.status(500).json({ error: 'Failed to save items' });
  }
});

// PUT /api/campaigns/:id/tables - Save tables.json
router.put('/:id/tables', async (req, res) => {
  try {
    await fileService.saveTables(req.params.id, req.body);
    res.json({ success: true });
  } catch (error) {
    console.error('Error saving tables:', error);
    res.status(500).json({ error: 'Failed to save tables' });
  }
});

export default router;
