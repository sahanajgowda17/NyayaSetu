import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';

async function startServer() {
  try {
    await connectDatabase();
  } catch (err) {
    console.error('[db] Initial connection failed:', err instanceof Error ? err.message : err);
  }

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(
      `[server] NyayaSetu API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`
    );
  });
}

void startServer();
