import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import { initDatabase } from './db/index.js';
import apiRouter from './routes/api.js';
import { reminderEngine } from './services/reminderEngine.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Database & Seed Data
initDatabase();

// Start Persistent Reminder Engine Background Ticker
reminderEngine.start(30000); // Check every 30 seconds

// API Routes
app.use('/api', apiRouter);

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Ops Companion Server', timestamp: new Date().toISOString() });
});

// Serve frontend static build if built
const clientDistPath = path.join(__dirname, '../dist');
app.use(express.static(clientDistPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(clientDistPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`====================================================`);
  console.log(`  GUD COMPANION V1 UNIFIED SERVER RUNNING`);
  console.log(`  App UI & API: http://localhost:${PORT}`);
  console.log(`  API Endpoint: http://localhost:${PORT}/api`);
  console.log(`  Health Check: http://localhost:${PORT}/health`);
  console.log(`====================================================`);
});
