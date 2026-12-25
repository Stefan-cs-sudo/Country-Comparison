import express from 'express';
import { countriesRouter } from './routes/countries.js';
import { savedRouter } from './routes/saved.js';
import { comparisonsRouter } from './routes/comparisons.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp(prisma, loadCountries) {
  const app = express();
  app.use(express.json({ limit: '128kb' }));
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/countries', countriesRouter(loadCountries));
  app.use('/api/saved', savedRouter(prisma));
  app.use('/api/comparisons', comparisonsRouter(prisma));
  app.use((_req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use(errorHandler);
  return app;
}
