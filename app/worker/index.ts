// Cloudflare runs this only for /api/* (see run_worker_first in wrangler.jsonc).
// Everything else is the web app's static files, served by Cloudflare directly.
import { cleanup, handleApi, type Env } from './api';

export default {
  fetch(req: Request, env: Env): Promise<Response> {
    return handleApi(req, env);
  },
  // Daily clean-up of old tabs (cron in wrangler.jsonc).
  async scheduled(_event: unknown, env: Env): Promise<void> {
    const n = await cleanup(env);
    console.log(`cleanup: deleted ${n} old tabs`);
  },
};
