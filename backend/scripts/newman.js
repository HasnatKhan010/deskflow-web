// Starts the API on a throw-away database, runs the Postman collection with Newman, then exits.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

process.env.DATABASE_FILE = ':memory:';
const { app } = await import('../src/app.js');
const { seedDemoData } = await import('../src/db.js');
const newman = createRequire(import.meta.url)('newman');

seedDemoData();
const server = app.listen(0, () => {
  newman.run(
    {
      collection: fileURLToPath(new URL('../../postman/deskflow.postman_collection.json', import.meta.url)),
      envVar: [{ key: 'baseUrl', value: `http://127.0.0.1:${server.address().port}` }],
      reporters: 'cli',
    },
    (error, summary) => {
      server.close();
      server.closeAllConnections();
      process.exitCode = error || summary.run.failures.length ? 1 : 0;
    },
  );
});
