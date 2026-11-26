import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import type { PushSubscription } from 'web-push';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof import('web-push');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Load or auto-generate persistent VAPID keys for Web Push
interface VapidKeyPair {
  publicKey: string;
  privateKey: string;
}

function loadOrCreateVapidKeys(): VapidKeyPair {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return {
      publicKey: process.env.VAPID_PUBLIC_KEY,
      privateKey: process.env.VAPID_PRIVATE_KEY
    };
  }

  const keyStorePath = path.join(os.tmpdir(), 'ironpulse-vapid-keys.json');
  try {
    if (fs.existsSync(keyStorePath)) {
      const raw = fs.readFileSync(keyStorePath, 'utf-8');
      const parsed = JSON.parse(raw) as VapidKeyPair;
      if (parsed.publicKey && parsed.privateKey) {
        return parsed;
      }
    }
  } catch {
    // Regenerate below
  }

  const generated = webpush.generateVAPIDKeys();
  try {
    fs.writeFileSync(keyStorePath, JSON.stringify(generated, null, 2), 'utf-8');
  } catch {
    // Ignore disk write restriction
  }
  return generated;
}

const vapidKeys = loadOrCreateVapidKeys();
const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:support@ironpulse.local';
webpush.setVapidDetails(vapidSubject, vapidKeys.publicKey, vapidKeys.privateKey);

interface ScheduledJob {
  timeoutId: NodeJS.Timeout;
  fireAtMs: number;
  label: string;
}

// Active scheduled pushes keyed by subscription endpoint (or custom clientKey)
const scheduledPushJobs = new Map<string, ScheduledJob>();

function cancelJob(jobKey: string): boolean {
  const existing = scheduledPushJobs.get(jobKey);
  if (existing) {
    clearTimeout(existing.timeoutId);
    scheduledPushJobs.delete(jobKey);
    return true;
  }
  return false;
}

async function sendPushPayload(
  subscription: PushSubscription,
  payload: {
    title: string;
    body: string;
    tag?: string;
    url?: string;
    label?: string;
  }
) {
  await webpush.sendNotification(subscription, JSON.stringify(payload), {
    TTL: 120,
    urgency: 'high'
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Serve Service Worker explicitly with no-cache & root scope allowance
  app.get('/sw.js', (_req, res) => {
    const swPath = IS_PROD
      ? path.resolve(__dirname, 'dist', 'sw.js')
      : path.resolve(__dirname, 'public', 'sw.js');
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Service-Worker-Allowed', '/');
    res.sendFile(swPath);
  });

  // 1. Public VAPID Key endpoint
  app.get('/api/push/vapid-public-key', (_req, res) => {
    res.json({ publicKey: vapidKeys.publicKey });
  });

  // 2. Schedule a Web Push notification at Date.now() + durationMs
  app.post('/api/push/schedule', (req, res) => {
    const { subscription, durationMs, fireAtMs, label, clientKey } = req.body || {};

    if (!subscription || typeof subscription.endpoint !== 'string') {
      res.status(400).json({ error: 'Missing valid PushSubscription' });
      return;
    }

    const now = Date.now();
    let delayMs: number;
    if (typeof fireAtMs === 'number' && Number.isFinite(fireAtMs)) {
      delayMs = Math.max(500, Math.min(3600_000, fireAtMs - now));
    } else if (typeof durationMs === 'number' && Number.isFinite(durationMs)) {
      delayMs = Math.max(500, Math.min(3600_000, durationMs));
    } else {
      res.status(400).json({ error: 'Missing durationMs or fireAtMs' });
      return;
    }

    const jobKey = typeof clientKey === 'string' && clientKey ? clientKey : subscription.endpoint;
    cancelJob(jobKey);

    const safeLabel =
      typeof label === 'string' && label.trim().length > 0
        ? label.trim().slice(0, 120)
        : 'Série suivante prête';
    const scheduledFireAt = now + delayMs;

    const timeoutId = setTimeout(async () => {
      scheduledPushJobs.delete(jobKey);
      try {
        await sendPushPayload(subscription as PushSubscription, {
          title: 'IronPulse — Repos terminé !',
          body: `${safeLabel} · Retourne sous la barre !`,
          tag: 'ironpulse-rest-finished',
          url: '/',
          label: safeLabel
        });
      } catch (err) {
        console.warn('[WebPush] Delivery failed:', err instanceof Error ? err.message : err);
      }
    }, delayMs);

    scheduledPushJobs.set(jobKey, {
      timeoutId,
      fireAtMs: scheduledFireAt,
      label: safeLabel
    });

    res.json({
      ok: true,
      scheduledFor: scheduledFireAt,
      delayMs
    });
  });

  // 3. Cancel a pending scheduled Web Push
  app.post('/api/push/cancel', (req, res) => {
    const { endpoint, clientKey } = req.body || {};
    const jobKey = typeof clientKey === 'string' && clientKey ? clientKey : endpoint;
    if (typeof jobKey === 'string' && jobKey) {
      cancelJob(jobKey);
    }
    res.json({ ok: true });
  });

  // 4. Send an immediate test Web Push
  app.post('/api/push/test', async (req, res) => {
    const { subscription } = req.body || {};
    if (!subscription || typeof subscription.endpoint !== 'string') {
      res.status(400).json({ error: 'Missing valid PushSubscription' });
      return;
    }
    try {
      await sendPushPayload(subscription as PushSubscription, {
        title: 'IronPulse — Alertes Push actives ✓',
        body: 'Tu recevras ce rappel en fin de repos même sur TikTok ou écran verrouillé.',
        tag: 'ironpulse-rest-test',
        url: '/'
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(502).json({
        error: 'Push delivery failed',
        detail: err instanceof Error ? err.message : String(err)
      });
    }
  });

  // Mount Vite dev middleware in development or static dist in production
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[IronPulse Server] Listening on http://0.0.0.0:${PORT} (Web Push ready)`);
  });
}

startServer().catch((err) => {
  console.error('[IronPulse Server] Fatal startup error:', err);
  process.exit(1);
});
