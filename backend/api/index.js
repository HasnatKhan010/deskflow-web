// Entry point for serverless hosting (Vercel). Long-running hosts use src/server.js instead.
import { app } from '../src/app.js';
import { config } from '../src/config.js';
import { seedDemoData } from '../src/db.js';

if (config.seedDemo) seedDemoData();

export default app;
