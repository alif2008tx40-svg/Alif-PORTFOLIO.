import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_PORTFOLIO_CONFIG,
  DEFAULT_PROJECTS,
  PORTFOLIO_CATEGORIES,
  isSafeHttpUrl,
  isSafeImageUrl,
} from './src/data/portfolioData.ts';
import type {
  PortfolioConfig,
  ProjectRecord,
  SpecificCategoryId,
} from './src/data/portfolioData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');
const PORTFOLIO_FILE = path.resolve(DATA_DIR, 'portfolio.json');
const ADMIN_FILE = path.resolve(DATA_DIR, 'admin.json');

const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB per image
const LOGIN_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_LOGIN_ATTEMPTS = 8;

const VALID_CATEGORY_IDS = new Set<SpecificCategoryId>(
  PORTFOLIO_CATEGORIES.map((category) => category.id)
);

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const EXT_CONTENT_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length > 0
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

interface AdminCredentialsRecord {
  email: string;
  salt: string;
  hash: string;
  updatedAt: string;
}

interface StoredPortfolio {
  config: PortfolioConfig;
  projects: ProjectRecord[];
}

interface SessionEntry {
  email: string;
  expiresAt: number;
}

interface AttemptRecord {
  count: number;
  resetAt: number;
}

// Active in-memory sessions & rate-limit buckets
const sessions = new Map<string, SessionEntry>();
const loginAttempts = new Map<string, AttemptRecord>();

function ensureDataDirs(): void {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function atomicWriteJson(targetPath: string, data: unknown, mode = 0o644): void {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true });
  const tempPath = `${targetPath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), { encoding: 'utf8', mode });
  fs.renameSync(tempPath, targetPath);
}

function normalizeNumbers(projects: ProjectRecord[]): ProjectRecord[] {
  return projects.map((project, index) => ({
    ...project,
    number: String(index + 1).padStart(2, '0'),
    status: project.status === 'draft' ? 'draft' : 'published',
  }));
}

function readPortfolio(): StoredPortfolio {
  ensureDataDirs();
  if (!fs.existsSync(PORTFOLIO_FILE)) {
    const initial: StoredPortfolio = {
      config: DEFAULT_PORTFOLIO_CONFIG,
      projects: normalizeNumbers(DEFAULT_PROJECTS),
    };
    atomicWriteJson(PORTFOLIO_FILE, initial);
    return initial;
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(PORTFOLIO_FILE, 'utf8')) as Partial<StoredPortfolio>;
    const projects =
      Array.isArray(parsed.projects) && parsed.projects.length > 0
        ? normalizeNumbers(parsed.projects)
        : normalizeNumbers(DEFAULT_PROJECTS);
    const config: PortfolioConfig = {
      ...DEFAULT_PORTFOLIO_CONFIG,
      ...(parsed.config || {}),
      stats:
        Array.isArray(parsed.config?.stats) && parsed.config.stats.length === 3
          ? parsed.config.stats
          : DEFAULT_PORTFOLIO_CONFIG.stats,
    };
    return { config, projects };
  } catch {
    return {
      config: DEFAULT_PORTFOLIO_CONFIG,
      projects: normalizeNumbers(DEFAULT_PROJECTS),
    };
  }
}

function writePortfolio(data: StoredPortfolio): void {
  atomicWriteJson(PORTFOLIO_FILE, {
    config: data.config,
    projects: normalizeNumbers(data.projects),
  });
}

function readAdminCredentials(): AdminCredentialsRecord | null {
  ensureDataDirs();
  if (!fs.existsSync(ADMIN_FILE)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(ADMIN_FILE, 'utf8')) as Partial<AdminCredentialsRecord>;
    if (
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string' &&
      typeof parsed.email === 'string'
    ) {
      return {
        email: parsed.email,
        salt: parsed.salt,
        hash: parsed.hash,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64);
  return { salt: salt.toString('hex'), hash: derived.toString('hex') };
}

function timingSafeEqualHex(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex, 'hex');
  const b = Buffer.from(bHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function verifyEnvPassword(candidate: string, envSecret: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(envSecret).digest();
  return crypto.timingSafeEqual(a, b);
}

function verifyPasswordAgainstActiveConfig(candidate: string): { ok: boolean; email: string } {
  const envSecret = getEnvAdminPassword();
  const saved = readAdminCredentials();
  const activeEmail = saved?.email || DEFAULT_PORTFOLIO_CONFIG.email;

  if (envSecret.length > 0) {
    return {
      ok: verifyEnvPassword(candidate, envSecret),
      email: activeEmail,
    };
  }

  if (!saved) {
    return { ok: false, email: activeEmail };
  }

  const derived = hashPassword(candidate, saved.salt);
  return {
    ok: timingSafeEqualHex(derived.hash, saved.hash),
    email: saved.email,
  };
}

function issueSessionToken(email: string): string {
  const raw = crypto.randomBytes(32).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(raw).digest('base64url');
  const token = `${raw}.${sig}`;
  sessions.set(token, { email, expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function verifySessionToken(token: string | null): SessionEntry | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [raw, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(raw).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  const entry = sessions.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    sessions.delete(token);
    return null;
  }
  entry.expiresAt = Date.now() + SESSION_TTL_MS;
  return entry;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  (req as Request & { adminEmail?: string; adminToken?: string }).adminEmail = session.email;
  (req as Request & { adminEmail?: string; adminToken?: string }).adminToken = token || undefined;
  next();
}

function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearLoginAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

function verifyImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function removeUploadedFileIfUnused(imageUrl: string, remainingProjects: ProjectRecord[]): void {
  if (!imageUrl.startsWith('/api/uploads/')) return;
  const stillUsed = remainingProjects.some((p) => p.image === imageUrl);
  if (stillUsed) return;
  const baseName = path.basename(imageUrl);
  const resolved = path.resolve(UPLOAD_DIR, baseName);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) return;
  try {
    if (fs.existsSync(resolved)) fs.unlinkSync(resolved);
  } catch {
    // Non-fatal cleanup error
  }
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeProjectInput(
  raw: Record<string, unknown>,
  requireAll = true
): { data?: Partial<ProjectRecord>; error?: string } {
  const title = sanitizeText(raw.title, 120);
  const category = sanitizeText(raw.category, 40) as SpecificCategoryId;
  const description = sanitizeText(raw.description, 600);
  const year = sanitizeText(raw.year, 16) || '2026';
  const image = sanitizeText(raw.image, 500);
  const externalUrlRaw = sanitizeText(raw.externalUrl, 500);
  const featured = Boolean(raw.featured);
  const status = raw.status === 'draft' ? 'draft' : 'published';

  if (requireAll && !title) {
    return { error: 'Project title is required.' };
  }
  if ((requireAll || raw.category !== undefined) && !VALID_CATEGORY_IDS.has(category)) {
    return { error: 'Invalid portfolio category.' };
  }
  if ((requireAll || raw.image !== undefined) && !isSafeImageUrl(image)) {
    return { error: 'Please upload a valid image or provide a safe https:// image URL.' };
  }
  if (externalUrlRaw && !isSafeHttpUrl(externalUrlRaw)) {
    return { error: 'External project link must start with https:// or http://.' };
  }

  const out: Partial<ProjectRecord> = {};
  if (title || requireAll) out.title = title;
  if (raw.category !== undefined || requireAll) out.category = category;
  if (raw.description !== undefined || requireAll) {
    out.description = description || 'Original graphic design artwork crafted by Alif.';
  }
  if (raw.year !== undefined || requireAll) out.year = year;
  if (raw.image !== undefined || requireAll) out.image = image;
  if (raw.externalUrl !== undefined || requireAll) {
    out.externalUrl = externalUrlRaw || undefined;
  }
  if (raw.featured !== undefined || requireAll) out.featured = featured;
  if (raw.status !== undefined || requireAll) out.status = status;
  if (out.title && out.category) {
    const catLabel = PORTFOLIO_CATEGORIES.find((c) => c.id === out.category)?.label || 'Design';
    out.imageAlt = `${out.title} — ${catLabel}`;
  }
  return { data: out };
}

function sanitizeConfig(raw: Record<string, unknown>, current: PortfolioConfig): { config?: PortfolioConfig; error?: string } {
  const facebookUrl = sanitizeText(raw.facebookUrl, 300) || current.facebookUrl;
  const instagramUrl = sanitizeText(raw.instagramUrl, 300) || current.instagramUrl;
  const email = sanitizeText(raw.email, 160) || current.email;

  if (!isSafeHttpUrl(facebookUrl)) {
    return { error: 'Facebook URL must start with https:// or http://.' };
  }
  if (!isSafeHttpUrl(instagramUrl)) {
    return { error: 'Instagram URL must start with https:// or http://.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Please provide a valid contact email address.' };
  }

  const rawStats = Array.isArray(raw.stats) && raw.stats.length === 3 ? raw.stats : current.stats;
  const stats = rawStats.map((item, idx) => {
    const rec = item as { id?: unknown; value?: unknown; label?: unknown };
    return {
      id: sanitizeText(rec.id, 32) || current.stats[idx].id,
      value: sanitizeText(rec.value, 20) || current.stats[idx].value,
      label: sanitizeText(rec.label, 50) || current.stats[idx].label,
    };
  });

  return {
    config: {
      brandName: sanitizeText(raw.brandName, 40) || current.brandName,
      designerName: sanitizeText(raw.designerName, 60) || current.designerName,
      profession: sanitizeText(raw.profession, 60) || current.profession,
      establishedYear: sanitizeText(raw.establishedYear, 12) || current.establishedYear,
      email,
      facebookUrl,
      instagramUrl,
      heroHeadlineLine1: sanitizeText(raw.heroHeadlineLine1, 60) || current.heroHeadlineLine1,
      heroHeadlineLine2: sanitizeText(raw.heroHeadlineLine2, 60) || current.heroHeadlineLine2,
      heroIntro: sanitizeText(raw.heroIntro, 320) || current.heroIntro,
      aboutIntro: sanitizeText(raw.aboutIntro, 500) || current.aboutIntro,
      creditName: sanitizeText(raw.creditName, 60) || current.creditName,
      stats,
    },
  };
}

async function startServer(): Promise<void> {
  ensureDataDirs();
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers (no wildcard CORS)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Strict JSON size limits (larger limit reserved for authenticated upload route)
  app.use('/api/admin/upload', express.json({ limit: '15mb' }));
  app.use('/api', express.json({ limit: '1mb' }));

  /* ------------------------------ Public Routes ----------------------------- */

  app.get('/api/portfolio', (_req, res) => {
    const store = readPortfolio();
    const published = store.projects.filter((project) => project.status !== 'draft');
    res.json({ config: store.config, projects: published });
  });

  app.get('/api/uploads/:filename', (req, res) => {
    const requested = path.basename(req.params.filename || '');
    if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(requested)) {
      res.status(404).end();
      return;
    }
    const resolved = path.resolve(UPLOAD_DIR, requested);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.setHeader('Content-Type', EXT_CONTENT_TYPES[ext] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(resolved);
  });

  /* ------------------------------- Auth Routes ------------------------------ */

  app.get('/api/auth/status', (req, res) => {
    const envSecret = getEnvAdminPassword();
    const saved = readAdminCredentials();
    const token = getBearerToken(req);
    const session = verifySessionToken(token);
    res.json({
      configured: envSecret.length > 0 || saved !== null,
      envOverride: envSecret.length > 0,
      authenticated: Boolean(session),
      email: session?.email || saved?.email || DEFAULT_PORTFOLIO_CONFIG.email,
    });
  });

  // One-time first-run owner claim endpoint (permanently locked once configured or env secret set)
  app.post('/api/auth/setup', (req, res) => {
    if (getEnvAdminPassword().length > 0 || readAdminCredentials() !== null) {
      res.status(409).json({ error: 'Owner password is already configured.' });
      return;
    }
    const email = sanitizeText(req.body?.email, 160) || DEFAULT_PORTFOLIO_CONFIG.email;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid owner email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Choose a strong password of at least 8 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const record: AdminCredentialsRecord = {
      email,
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    };
    try {
      // Atomic exclusive write prevents race condition on first-run claim
      const fd = fs.openSync(ADMIN_FILE, 'wx', 0o600);
      fs.writeFileSync(fd, JSON.stringify(record, null, 2), 'utf8');
      fs.closeSync(fd);
    } catch {
      res.status(409).json({ error: 'Owner password has already been claimed.' });
      return;
    }

    const token = issueSessionToken(email);
    res.status(201).json({ token, email });
  });

  app.post('/api/auth/login', (req, res) => {
    const ip = req.ip || 'unknown';
    const limit = checkLoginRateLimit(ip);
    if (!limit.allowed) {
      res.status(429).json({
        error: `Too many sign-in attempts. Please wait ${limit.retryAfterSec} seconds and try again.`,
      });
      return;
    }

    const envSecret = getEnvAdminPassword();
    const saved = readAdminCredentials();
    if (envSecret.length === 0 && !saved) {
      res.status(400).json({ error: 'No owner password configured yet. Please complete first-run setup.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const emailInput = sanitizeText(req.body?.email, 160).toLowerCase();
    const check = verifyPasswordAgainstActiveConfig(password);

    // If an owner email was saved, require matching email when supplied
    const emailMatches =
      !emailInput ||
      emailInput === check.email.toLowerCase() ||
      emailInput === DEFAULT_PORTFOLIO_CONFIG.email.toLowerCase();

    if (!password || !check.ok || !emailMatches) {
      recordFailedLogin(ip);
      res.status(401).json({ error: 'Invalid owner email or password.' });
      return;
    }

    clearLoginAttempts(ip);
    const token = issueSessionToken(check.email);
    res.json({ token, email: check.email });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) sessions.delete(token);
    res.json({ ok: true });
  });

  app.post('/api/auth/change-password', requireAdmin, (req, res) => {
    if (getEnvAdminPassword().length > 0) {
      res.status(400).json({
        error: 'Password is managed by the server environment secret (ADMIN_PASSWORD). Update it in Settings -> Secrets.',
      });
      return;
    }
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }

    const verify = verifyPasswordAgainstActiveConfig(currentPassword);
    if (!verify.ok) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    atomicWriteJson(
      ADMIN_FILE,
      {
        email: verify.email,
        salt,
        hash,
        updatedAt: new Date().toISOString(),
      },
      0o600
    );

    res.json({ ok: true });
  });

  /* -------------------------- Protected Admin Routes ------------------------ */

  app.get('/api/admin/portfolio', requireAdmin, (_req, res) => {
    res.json(readPortfolio());
  });

  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const mimeType = sanitizeText(req.body?.mimeType, 40).toLowerCase();
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';

    const ext = ALLOWED_IMAGE_TYPES[mimeType];
    if (!ext) {
      res.status(400).json({ error: 'Only JPG, JPEG, PNG, and WEBP images are supported.' });
      return;
    }

    const prefix = `data:${mimeType};base64,`;
    if (!dataUrl.startsWith(prefix)) {
      res.status(400).json({ error: 'Invalid image payload format.' });
      return;
    }

    const base64Part = dataUrl.slice(prefix.length);
    let buffer: Buffer;
    try {
      buffer = Buffer.from(base64Part, 'base64');
    } catch {
      res.status(400).json({ error: 'Could not decode uploaded image.' });
      return;
    }

    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'Image must be smaller than 8 MB.' });
      return;
    }

    if (!verifyImageMagicBytes(buffer, mimeType)) {
      res.status(400).json({ error: 'File contents do not match the selected image format.' });
      return;
    }

    const safeFilename = `${crypto.randomUUID()}.${ext}`;
    const resolved = path.resolve(UPLOAD_DIR, safeFilename);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    fs.writeFileSync(resolved, buffer, { mode: 0o644 });
    res.status(201).json({
      url: `/api/uploads/${safeFilename}`,
      filename: safeFilename,
      size: buffer.length,
    });
  });

  app.post('/api/admin/projects', requireAdmin, (req, res) => {
    const check = sanitizeProjectInput((req.body || {}) as Record<string, unknown>, true);
    if (check.error || !check.data) {
      res.status(400).json({ error: check.error || 'Invalid project data.' });
      return;
    }

    const store = readPortfolio();
    const newProject: ProjectRecord = {
      id: `project-${crypto.randomUUID().slice(0, 12)}`,
      number: '01',
      title: check.data.title!,
      category: check.data.category!,
      description: check.data.description!,
      year: check.data.year || '2026',
      image: check.data.image!,
      imageAlt: check.data.imageAlt || check.data.title!,
      externalUrl: check.data.externalUrl,
      featured: Boolean(check.data.featured),
      status: check.data.status || 'published',
    };

    const nextProjects = normalizeNumbers([newProject, ...store.projects]);
    writePortfolio({ config: store.config, projects: nextProjects });
    res.status(201).json({ project: nextProjects[0] });
  });

  app.post('/api/admin/projects/batch', requireAdmin, (req, res) => {
    const items = Array.isArray(req.body?.projects) ? req.body.projects : [];
    if (items.length === 0 || items.length > 30) {
      res.status(400).json({ error: 'Please include between 1 and 30 projects.' });
      return;
    }

    const created: ProjectRecord[] = [];
    for (const item of items) {
      const check = sanitizeProjectInput((item || {}) as Record<string, unknown>, true);
      if (check.error || !check.data) {
        res.status(400).json({ error: check.error || 'Invalid project in upload queue.' });
        return;
      }
      created.push({
        id: `project-${crypto.randomUUID().slice(0, 12)}`,
        number: '01',
        title: check.data.title!,
        category: check.data.category!,
        description: check.data.description!,
        year: check.data.year || '2026',
        image: check.data.image!,
        imageAlt: check.data.imageAlt || check.data.title!,
        externalUrl: check.data.externalUrl,
        featured: Boolean(check.data.featured),
        status: check.data.status || 'published',
      });
    }

    const store = readPortfolio();
    const nextProjects = normalizeNumbers([...created, ...store.projects]);
    writePortfolio({ config: store.config, projects: nextProjects });
    res.status(201).json({ projects: nextProjects.slice(0, created.length) });
  });

  app.put('/api/admin/projects/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 80);
    const store = readPortfolio();
    const idx = store.projects.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const check = sanitizeProjectInput((req.body || {}) as Record<string, unknown>, false);
    if (check.error || !check.data) {
      res.status(400).json({ error: check.error || 'Invalid project updates.' });
      return;
    }

    const previous = store.projects[idx];
    const updated: ProjectRecord = {
      ...previous,
      ...check.data,
      id: previous.id,
      isHero: previous.isHero,
    };

    const nextProjects = store.projects.map((p, i) => (i === idx ? updated : p));
    writePortfolio({ config: store.config, projects: nextProjects });
    if (previous.image !== updated.image) {
      removeUploadedFileIfUnused(previous.image, nextProjects);
    }

    res.json({ project: nextProjects[idx] });
  });

  app.delete('/api/admin/projects/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 80);
    const store = readPortfolio();
    const target = store.projects.find((p) => p.id === id);
    if (!target) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    const remaining = normalizeNumbers(store.projects.filter((p) => p.id !== id));
    writePortfolio({ config: store.config, projects: remaining });
    removeUploadedFileIfUnused(target.image, remaining);
    res.json({ ok: true });
  });

  app.patch('/api/admin/projects/:id/featured', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 80);
    const store = readPortfolio();
    const idx = store.projects.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    const nextProjects = store.projects.map((p, i) =>
      i === idx ? { ...p, featured: !p.featured } : p
    );
    writePortfolio({ config: store.config, projects: nextProjects });
    res.json({ project: nextProjects[idx] });
  });

  app.patch('/api/admin/projects/:id/status', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 80);
    const store = readPortfolio();
    const idx = store.projects.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    const nextStatus: 'published' | 'draft' =
      store.projects[idx].status === 'draft' ? 'published' : 'draft';
    const nextProjects: ProjectRecord[] = store.projects.map((p, i) =>
      i === idx ? { ...p, status: nextStatus } : p
    );
    writePortfolio({ config: store.config, projects: nextProjects });
    res.json({ project: nextProjects[idx] });
  });

  app.put('/api/admin/config', requireAdmin, (req, res) => {
    const store = readPortfolio();
    const check = sanitizeConfig((req.body || {}) as Record<string, unknown>, store.config);
    if (check.error || !check.config) {
      res.status(400).json({ error: check.error || 'Invalid profile settings.' });
      return;
    }
    writePortfolio({ config: check.config, projects: store.projects });
    res.json({ config: check.config });
  });

  app.post('/api/admin/reset', requireAdmin, (_req, res) => {
    const next: StoredPortfolio = {
      config: DEFAULT_PORTFOLIO_CONFIG,
      projects: normalizeNumbers(DEFAULT_PROJECTS),
    };
    writePortfolio(next);
    res.json(next);
  });

  // Catch unknown /api routes with JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  /* --------------------------- Frontend Serving ----------------------------- */

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
