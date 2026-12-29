import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const RATE_WINDOW_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS_PER_WINDOW = 8;

interface ClaimedAdmin {
  adminId: string;
  salt: string;
  passwordHash: Buffer;
}

interface SessionRecord {
  adminId: string;
  expiresAt: number;
}

interface RateRecord {
  count: number;
  resetAt: number;
}

let claimedAdmin: ClaimedAdmin | null = null;
const activeSessions = new Map<string, SessionRecord>();
const loginAttempts = new Map<string, RateRecord>();

function getEnvCredentials(): { adminId: string; password: string } | null {
  const adminId = (process.env.ADMIN_ID || '').trim();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!adminId || !password) return null;
  return { adminId, password };
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function timingSafeTextEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Digest(a), sha256Digest(b));
}

function hashPassword(password: string, saltHex: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, saltHex, 64, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [token, record] of activeSessions.entries()) {
    if (record.expiresAt <= now) {
      activeSessions.delete(token);
    }
  }
}

function getValidSession(req: Request): { token: string; record: SessionRecord } | null {
  pruneExpiredSessions();
  const token = extractBearerToken(req);
  if (!token) return null;
  const record = activeSessions.get(token);
  if (!record || record.expiresAt <= Date.now()) {
    activeSessions.delete(token);
    return null;
  }
  return { token, record };
}

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const existing = loginAttempts.get(key);
  if (!existing || existing.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (existing.count >= MAX_ATTEMPTS_PER_WINDOW) {
    return false;
  }
  existing.count += 1;
  return true;
}

function resetRateLimit(key: string): void {
  loginAttempts.delete(key);
}

function issueSession(adminId: string): { token: string; expiresAt: number } {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = Date.now() + SESSION_TTL_MS;
  activeSessions.set(token, { adminId, expiresAt });
  return { token, expiresAt };
}

function isValidAdminId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length >= 3 &&
    value.trim().length <= 40 &&
    /^[a-zA-Z0-9_.\-]+$/.test(value.trim())
  );
}

async function createApp(): Promise<express.Express> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  // Ensure all API routes return JSON and never cache stale auth state
  app.use('/api', (_req: Request, res: Response, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Handle malformed JSON payloads with JSON rather than HTML error page
  app.use((err: Error & { status?: number }, _req: Request, res: Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && err.status === 400) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    next(err);
  });

  app.get('/api/admin/status', (req: Request, res: Response) => {
    const envCreds = getEnvCredentials();
    const session = getValidSession(req);
    res.json({
      envConfigured: envCreds !== null,
      claimed: claimedAdmin !== null,
      authenticated: session !== null,
      adminId: session ? session.record.adminId : null,
    });
  });

  app.post('/api/admin/setup', async (req: Request, res: Response) => {
    const envCreds = getEnvCredentials();
    if (envCreds !== null) {
      res.status(409).json({
        error: 'Admin credentials are already configured via environment secrets.',
      });
      return;
    }
    if (claimedAdmin !== null) {
      res.status(409).json({
        error: 'Admin credentials have already been claimed for this server session.',
      });
      return;
    }

    const body = req.body as { adminId?: unknown; password?: unknown } | undefined;
    if (!body || !isValidAdminId(body.adminId)) {
      res.status(400).json({
        error: 'Admin ID must be 3 to 40 characters (letters, numbers, _, ., -).',
      });
      return;
    }
    if (typeof body.password !== 'string' || body.password.length < 6 || body.password.length > 128) {
      res.status(400).json({
        error: 'Password must be between 6 and 128 characters.',
      });
      return;
    }

    const adminId = body.adminId.trim();
    const salt = crypto.randomBytes(16).toString('hex');
    try {
      const passwordHash = await hashPassword(body.password, salt);
      // Re-check after async scrypt to keep claim atomic.
      if (claimedAdmin !== null || getEnvCredentials() !== null) {
        res.status(409).json({ error: 'Admin credentials are already set.' });
        return;
      }
      claimedAdmin = { adminId, salt, passwordHash };
      const session = issueSession(adminId);
      res.status(201).json({
        authenticated: true,
        adminId,
        token: session.token,
        expiresAt: session.expiresAt,
      });
    } catch {
      res.status(500).json({ error: 'Could not initialize admin credentials.' });
    }
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const clientKey = req.ip || 'unknown';
    if (!checkRateLimit(clientKey)) {
      res.status(429).json({
        error: 'Too many sign-in attempts. Please wait a few minutes before trying again.',
      });
      return;
    }

    const body = req.body as { adminId?: unknown; password?: unknown } | undefined;
    if (!body || typeof body.adminId !== 'string' || typeof body.password !== 'string') {
      res.status(400).json({ error: 'Enter both Admin ID and password.' });
      return;
    }

    const adminId = body.adminId.trim();
    const password = body.password;
    const envCreds = getEnvCredentials();

    try {
      if (envCreds !== null) {
        const idOk = timingSafeTextEqual(adminId, envCreds.adminId);
        const passOk = timingSafeTextEqual(password, envCreds.password);
        if (!idOk || !passOk) {
          res.status(401).json({ error: 'Invalid Admin ID or password.' });
          return;
        }
        resetRateLimit(clientKey);
        const session = issueSession(envCreds.adminId);
        res.json({
          authenticated: true,
          adminId: envCreds.adminId,
          token: session.token,
          expiresAt: session.expiresAt,
        });
        return;
      }

      if (claimedAdmin === null) {
        res.status(409).json({
          error: 'No admin credentials have been configured yet. Complete first-run setup first.',
        });
        return;
      }

      const idOk = timingSafeTextEqual(adminId, claimedAdmin.adminId);
      const derived = await hashPassword(password, claimedAdmin.salt);
      const passOk = crypto.timingSafeEqual(derived, claimedAdmin.passwordHash);
      if (!idOk || !passOk) {
        res.status(401).json({ error: 'Invalid Admin ID or password.' });
        return;
      }

      resetRateLimit(clientKey);
      const session = issueSession(claimedAdmin.adminId);
      res.json({
        authenticated: true,
        adminId: claimedAdmin.adminId,
        token: session.token,
        expiresAt: session.expiresAt,
      });
    } catch {
      res.status(500).json({ error: 'Sign-in could not be completed.' });
    }
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      activeSessions.delete(token);
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/session', (req: Request, res: Response) => {
    const session = getValidSession(req);
    if (!session) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({
      authenticated: true,
      adminId: session.record.adminId,
      expiresAt: session.record.expiresAt,
    });
  });

  // Prevent unknown /api/* requests from falling through to HTML index.html
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  return app;
}

createApp()
  .then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
