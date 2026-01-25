import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import campaignsRouter from './routes/campaigns.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// API routes
app.use('/api/campaigns', campaignsRouter);

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  const clientPath = path.join(__dirname, '../client');
  app.use(express.static(clientPath));
  
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Campaign Editor server running on http://localhost:${PORT}`);
  console.log(`Campaigns path: ${process.env.CAMPAIGNS_PATH || path.join(__dirname, '../../campaigns')}`);
});
