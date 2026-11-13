import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

export { createApp } from './app.js';
export type { AppOptions } from './app.js';

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.env.ANU_SANDBOX_MODE ?? 'auto';
  if (!['auto', 'bubblewrap', 'process'].includes(mode)) throw new Error('INVALID_SANDBOX_MODE');
  const { app } = await createApp({
    dbPath: process.env.ANU_DB_PATH,
    workspaceRoot: process.env.ANU_WORKSPACES,
    sandboxMode: mode as 'auto' | 'bubblewrap' | 'process',
  });
  await app.listen({
    port: Number(process.env.PORT ?? 8787),
    host: process.env.HOST ?? '127.0.0.1',
  });
  console.log(`ANU API listening on ${JSON.stringify(app.server.address())}`);
}
