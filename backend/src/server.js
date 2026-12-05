import { app } from './app.js';
import { config } from './config.js';
import { seedDemoData } from './db.js';

if (config.seedDemo) seedDemoData();

app.listen(config.port, () => console.log(`DeskFlow API listening on port ${config.port}`));
