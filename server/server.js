import { createApp } from './app.js';
import { env } from './config/env.js';
import { safeLogInfo } from './utils/logger.js';

const app = createApp();

app.listen(env.port, env.host, () => {
  safeLogInfo(`[Dhwani AI Server] Listening on http://${env.host}:${env.port} (${env.nodeEnv})`);
  safeLogInfo(`[Dhwani AI Server] Health check: http://${env.host}:${env.port}/api/health`);
  safeLogInfo('[Dhwani AI Server] Mode: Stateless BYOK (no database, no stored API keys)');
});
