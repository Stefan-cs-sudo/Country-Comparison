import 'dotenv/config';
import { createApp } from './app.js';
import { prisma } from './lib/prisma.js';
import { scheduleCountrySync } from './services/countrySync.js';

const port = process.env.PORT === undefined ? 3001 : Number(process.env.PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

await scheduleCountrySync(prisma);
createApp(prisma).listen(port, '127.0.0.1', () => {
  console.log(`Server listening on http://localhost:${port}`);
});