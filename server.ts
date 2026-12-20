import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { loadEnv } from 'vite';
import { GoogleGenAI } from '@google/genai';
import {
  initDatabase,
  getVillageData,
  saveVillageData,
  getStatus,
  loadCustomEnv,
  getPublicUsers,
  getStoredUsers,
  getUserByUsername,
  getUserById,
  createUser,
  claimInitialAdmin,
  updateUser,
  deleteUser,
  toPublicUser
} from './services/db';
import type { AccountUser, UserRole } from './types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = '0.0.0.0';

app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));

// =====================================================================
// AUTHENTICATION, PASSWORD HASHING & SESSION MANAGEMENT
// =====================================================================

const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,32}$/;

interface SessionRecord {
  userId: string;
  username: string;
  displayName: string;
  role: UserRole;
  isEnvAdmin: boolean;
  expiresAt: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: AccountUser & { isEnvAdmin?: boolean };
  authToken?: string;
}

const sessions = new Map<string, SessionRecord>();

// Periodic cleanup of expired sessions
setInterval(() => {
  const now = Date.now();
  for (const [token, session] of sessions.entries()) {
    if (session.expiresAt <= now) {
      sessions.delete(token);
    }
  }
}, 15 * 60 * 1000).unref();

// Simple in-memory rate limiter for auth endpoints
const authAttempts = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 25;

function checkRateLimit(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = authAttempts.get(ip);

  if (!entry || entry.resetAt <= now) {
    authAttempts.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    next();
    return;
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    res.status(429).json({ error: 'Trop de tentatives. Veuillez réessayer dans quelques minutes.' });
    return;
  }

  entry.count += 1;
  next();
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function getEnvAdminConfig(): { username: string; password: string } | null {
  const cfg = loadCustomEnv();
  const password = (cfg.ADMIN_PASSWORD || '').trim();
  if (!password) return null;
  const username = (cfg.ADMIN_USERNAME || 'admin').trim().toLowerCase() || 'admin';
  return { username, password };
}

function createSession(user: AccountUser, isEnvAdmin: boolean): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    isEnvAdmin,
    expiresAt: Date.now() + SESSION_TTL_MS
  });
  return token;
}

function revokeUserSessions(userId: string): void {
  for (const [token, session] of sessions.entries()) {
    if (session.userId === userId) {
      sessions.delete(token);
    }
  }
}

function parseBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  const token = parseBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentification requise.' });
    return;
  }

  const session = sessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    if (session) sessions.delete(token);
    res.status(401).json({ error: 'Session expirée. Veuillez vous reconnecter.' });
    return;
  }

  if (session.isEnvAdmin) {
    const envAdmin = getEnvAdminConfig();
    if (!envAdmin) {
      sessions.delete(token);
      res.status(401).json({ error: 'Session invalide. Veuillez vous reconnecter.' });
      return;
    }
    req.authToken = token;
    req.authUser = {
      id: session.userId,
      username: envAdmin.username,
      displayName: 'Administrateur Principal',
      role: 'admin',
      isActive: true,
      isEnvAdmin: true
    };
    next();
    return;
  }

  try {
    const dbUser = await getUserById(session.userId);
    if (!dbUser || !dbUser.isActive) {
      sessions.delete(token);
      res.status(401).json({ error: 'Compte désactivé ou introuvable.' });
      return;
    }
    req.authToken = token;
    req.authUser = { ...toPublicUser(dbUser), isEnvAdmin: false };
    next();
  } catch (err) {
    console.error('[AUTH] Erreur de vérification de session:', err);
    res.status(500).json({ error: 'Erreur interne lors de la vérification du compte.' });
  }
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.authUser || req.authUser.role !== 'admin') {
      res.status(403).json({ error: 'Accès réservé aux administrateurs.' });
      return;
    }
    next();
  });
}

// =====================================================================
// AUTH ROUTES
// =====================================================================

app.get('/api/auth/status', async (_req: Request, res: Response) => {
  try {
    const envAdmin = getEnvAdminConfig();
    const users = await getStoredUsers();
    const hasActiveDbAdmin = users.some(u => u.role === 'admin' && u.isActive);
    const envAdminConfigured = Boolean(envAdmin);
    const needsSetup = !envAdminConfigured && !hasActiveDbAdmin;

    res.json({
      needsSetup,
      envAdminConfigured,
      hasUsers: users.length > 0 || envAdminConfigured
    });
  } catch (err) {
    console.error('[AUTH] Erreur /api/auth/status:', err);
    res.status(500).json({ error: 'Impossible de vérifier le statut des comptes.' });
  }
});

// One-time initial admin bootstrap (locks automatically once claimed or if ADMIN_PASSWORD is set)
app.post('/api/auth/setup', checkRateLimit, async (req: Request, res: Response) => {
  try {
    const envAdmin = getEnvAdminConfig();
    if (envAdmin) {
      res.status(403).json({ error: 'Un compte administrateur est déjà configuré via les variables d\'environnement.' });
      return;
    }

    const { username, displayName, password } = req.body || {};
    if (typeof username !== 'string' || !USERNAME_REGEX.test(username.trim())) {
      res.status(400).json({ error: 'Identifiant invalide (3 à 32 caractères : lettres, chiffres, point, tiret).' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
      return;
    }
    const cleanDisplayName = typeof displayName === 'string' && displayName.trim()
      ? displayName.trim().slice(0, 80)
      : 'Administrateur';

    const result = await claimInitialAdmin({
      id: `usr-${crypto.randomUUID()}`,
      username: username.trim().toLowerCase(),
      displayName: cleanDisplayName,
      passwordHash: hashPassword(password)
    });

    if (!result.ok) {
      res.status(409).json({ error: 'Le compte administrateur initial a déjà été configuré.' });
      return;
    }

    const token = createSession(result.user, false);
    res.status(201).json({
      token,
      user: { ...result.user, isEnvAdmin: false }
    });
  } catch (err) {
    console.error('[AUTH] Erreur /api/auth/setup:', err);
    res.status(500).json({ error: 'Impossible de créer le compte administrateur.' });
  }
});

app.post('/api/auth/login', checkRateLimit, async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
      res.status(400).json({ error: 'Veuillez renseigner votre identifiant et votre mot de passe.' });
      return;
    }

    const normalizedUsername = username.trim().toLowerCase();

    // Env-configured admin passcode always takes precedence for that username
    const envAdmin = getEnvAdminConfig();
    if (envAdmin && normalizedUsername === envAdmin.username) {
      if (timingSafeTextEqual(password, envAdmin.password)) {
        const adminUser: AccountUser = {
          id: 'env-admin',
          username: envAdmin.username,
          displayName: 'Administrateur Principal',
          role: 'admin',
          isActive: true
        };
        const token = createSession(adminUser, true);
        res.json({ token, user: { ...adminUser, isEnvAdmin: true } });
        return;
      }
      res.status(401).json({ error: 'Identifiant ou mot de passe incorrect.' });
      return;
    }

    const user = await getUserByUsername(normalizedUsername);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Identifiant ou mot de passe incorrect.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Ce compte a été désactivé par un administrateur.' });
      return;
    }

    const publicUser = toPublicUser(user);
    const token = createSession(publicUser, false);
    res.json({ token, user: { ...publicUser, isEnvAdmin: false } });
  } catch (err) {
    console.error('[AUTH] Erreur /api/auth/login:', err);
    res.status(500).json({ error: 'Erreur lors de la connexion.' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.authUser });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  const token = parseBearerToken(req);
  if (token) {
    sessions.delete(token);
  }
  res.json({ success: true });
});

app.post('/api/auth/change-password', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const authUser = req.authUser!;
    if (authUser.isEnvAdmin) {
      res.status(400).json({ error: 'Ce compte est géré par la variable ADMIN_PASSWORD sur le serveur.' });
      return;
    }

    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      res.status(400).json({ error: 'Champs requis manquants.' });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' });
      return;
    }

    const dbUser = await getUserById(authUser.id);
    if (!dbUser || !verifyPassword(currentPassword, dbUser.passwordHash)) {
      res.status(401).json({ error: 'Le mot de passe actuel est incorrect.' });
      return;
    }

    await updateUser(authUser.id, { passwordHash: hashPassword(newPassword) });
    res.json({ success: true });
  } catch (err) {
    console.error('[AUTH] Erreur /api/auth/change-password:', err);
    res.status(500).json({ error: 'Impossible de modifier le mot de passe.' });
  }
});

// =====================================================================
// USER MANAGEMENT ROUTES (Admin only)
// =====================================================================

app.get('/api/users', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const users = await getPublicUsers();
    const envAdmin = getEnvAdminConfig();
    res.json({
      users,
      envAdminUsername: envAdmin ? envAdmin.username : null
    });
  } catch (err) {
    console.error('[USERS] Erreur GET /api/users:', err);
    res.status(500).json({ error: 'Impossible de charger la liste des comptes.' });
  }
});

app.post('/api/users', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { username, displayName, role, password, isActive } = req.body || {};
    if (typeof username !== 'string' || !USERNAME_REGEX.test(username.trim())) {
      res.status(400).json({ error: 'Identifiant invalide (3 à 32 caractères : lettres, chiffres, point, tiret).' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
      return;
    }
    const cleanRole: UserRole = role === 'admin' ? 'admin' : 'user';
    const cleanUsername = username.trim().toLowerCase();

    const envAdmin = getEnvAdminConfig();
    if (envAdmin && cleanUsername === envAdmin.username) {
      res.status(409).json({ error: 'Cet identifiant est réservé au compte administrateur principal.' });
      return;
    }

    const cleanDisplayName = typeof displayName === 'string' && displayName.trim()
      ? displayName.trim().slice(0, 80)
      : cleanUsername;

    const created = await createUser({
      id: `usr-${crypto.randomUUID()}`,
      username: cleanUsername,
      displayName: cleanDisplayName,
      role: cleanRole,
      passwordHash: hashPassword(password),
      isActive: isActive !== false
    });

    res.status(201).json({ user: created });
  } catch (err: any) {
    if (err?.code === 'ER_DUP_ENTRY' || err?.message === 'USERNAME_EXISTS') {
      res.status(409).json({ error: 'Cet identifiant est déjà utilisé.' });
      return;
    }
    console.error('[USERS] Erreur POST /api/users:', err);
    res.status(500).json({ error: 'Impossible de créer le compte.' });
  }
});

app.put('/api/users/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetId = String(req.params.id);
    const existing = await getUserById(targetId);
    if (!existing) {
      res.status(404).json({ error: 'Compte introuvable.' });
      return;
    }

    const { displayName, role, isActive, password } = req.body || {};
    const nextRole: UserRole | undefined = role === 'admin' || role === 'user' ? role : undefined;
    const nextIsActive: boolean | undefined = typeof isActive === 'boolean' ? isActive : undefined;

    if (typeof password === 'string' && password.length > 0 && password.length < 6) {
      res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' });
      return;
    }

    // Protect last active admin from demotion/deactivation (unless env admin is configured)
    const envAdmin = getEnvAdminConfig();
    if (!envAdmin && existing.role === 'admin' && existing.isActive) {
      const willLoseAdmin = (nextRole === 'user') || (nextIsActive === false);
      if (willLoseAdmin) {
        const allUsers = await getStoredUsers();
        const activeAdmins = allUsers.filter(u => u.role === 'admin' && u.isActive);
        if (activeAdmins.length <= 1) {
          res.status(400).json({ error: 'Impossible de désactiver ou rétrograder le dernier administrateur actif.' });
          return;
        }
      }
    }

    const updated = await updateUser(targetId, {
      displayName: typeof displayName === 'string' && displayName.trim() ? displayName.trim().slice(0, 80) : undefined,
      role: nextRole,
      isActive: nextIsActive,
      passwordHash: typeof password === 'string' && password.length >= 6 ? hashPassword(password) : undefined
    });

    if (nextRole !== undefined || nextIsActive === false || (typeof password === 'string' && password.length >= 6)) {
      revokeUserSessions(targetId);
    }

    res.json({ user: updated });
  } catch (err) {
    console.error('[USERS] Erreur PUT /api/users/:id:', err);
    res.status(500).json({ error: 'Impossible de mettre à jour le compte.' });
  }
});

app.delete('/api/users/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetId = String(req.params.id);
    if (req.authUser?.id === targetId) {
      res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte connecté.' });
      return;
    }

    const existing = await getUserById(targetId);
    if (!existing) {
      res.status(404).json({ error: 'Compte introuvable.' });
      return;
    }

    const envAdmin = getEnvAdminConfig();
    if (!envAdmin && existing.role === 'admin' && existing.isActive) {
      const allUsers = await getStoredUsers();
      const activeAdmins = allUsers.filter(u => u.role === 'admin' && u.isActive);
      if (activeAdmins.length <= 1) {
        res.status(400).json({ error: 'Impossible de supprimer le dernier administrateur actif.' });
        return;
      }
    }

    const deleted = await deleteUser(targetId);
    if (!deleted) {
      res.status(404).json({ error: 'Compte introuvable.' });
      return;
    }

    revokeUserSessions(targetId);
    res.json({ success: true });
  } catch (err) {
    console.error('[USERS] Erreur DELETE /api/users/:id:', err);
    res.status(500).json({ error: 'Impossible de supprimer le compte.' });
  }
});

// =====================================================================
// VILLAGE DATA API (Public read, Authenticated write for admin & user)
// =====================================================================

app.get('/api/data', async (_req: Request, res: Response) => {
  try {
    const data = await getVillageData();
    res.json(data);
  } catch (err) {
    console.error('Error reading village data:', err);
    res.json({ articles: null, photos: null, announcements: null });
  }
});

app.post('/api/data', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Format de données invalide.' });
      return;
    }
    const payload: { articles?: any[]; photos?: any[]; announcements?: any[] } = {};
    if (body.articles !== undefined) {
      if (!Array.isArray(body.articles)) {
        res.status(400).json({ error: 'La liste des articles est invalide.' });
        return;
      }
      payload.articles = body.articles;
    }
    if (body.photos !== undefined) {
      if (!Array.isArray(body.photos)) {
        res.status(400).json({ error: 'La liste des photos est invalide.' });
        return;
      }
      payload.photos = body.photos;
    }
    if (body.announcements !== undefined) {
      if (!Array.isArray(body.announcements)) {
        res.status(400).json({ error: 'La liste des communiqués est invalide.' });
        return;
      }
      payload.announcements = body.announcements;
    }

    const result = await saveVillageData(payload);
    res.json(result);
  } catch (err: any) {
    console.error('Error saving village data:', err);
    res.status(500).json({ error: 'Erreur lors de la sauvegarde des données.' });
  }
});

app.post('/api/data/reset', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    if (!Array.isArray(body.articles) || !Array.isArray(body.photos) || !Array.isArray(body.announcements)) {
      res.status(400).json({ error: 'Données de réinitialisation invalides.' });
      return;
    }
    const result = await saveVillageData({
      articles: body.articles,
      photos: body.photos,
      announcements: body.announcements
    });
    res.json(result);
  } catch (err) {
    console.error('Error resetting village data:', err);
    res.status(500).json({ error: 'Erreur lors de la réinitialisation.' });
  }
});

// Database status & connection inspector endpoint
app.get('/api/db/status', (_req: Request, res: Response) => {
  res.json(getStatus());
});

const env = loadEnv(process.env.NODE_ENV || 'development', process.cwd(), '');

const VILLAGE_CONTEXT = `
Tu es l'assistant IA officiel du village d'Iguersafene. 
Iguersafene est un village situé en Kabylie, en Algérie (commune d'Idjeur, daïra de Bouzeguène, wilaya de Tizi Ouzou). 
Il est connu pour son organisation sociale exemplaire (Tajmaât), sa propreté remarquable (élu village le plus propre de Tizi Ouzou en 2014) et ses initiatives écologiques citoyennes (tri sélectif, compostage, préservation des sources et de la forêt d'Akfadou).
Tu dois répondre aux questions des résidents et des visiteurs avec courtoisie, en français, en t'appuyant sur les valeurs de solidarité (Tiwizi), de respect et de démocratie villageoise.
Si tu ne connais pas une information spécifique sur la mairie actuelle ou des dates précises qui ne sont pas dans tes connaissances générales, invite l'utilisateur à contacter le comité du village via le formulaire de contact.
`;

const getFallbackResponse = (query: string): string => {
  const q = query.toLowerCase();
  if (q.includes('bonjour') || q.includes('salut') || q.includes('azul')) {
    return "Azul ! Bienvenue sur le portail officiel d'Iguersafene. Je suis à votre service pour vous renseigner sur l'histoire, la culture, l'organisation sociale (Tajmaât) et les initiatives de notre village.";
  }
  if (q.includes('tajma') || q.includes('comit') || q.includes('organis')) {
    return "La Tajmaât est l'assemblée traditionnelle démocratique d'Iguersafene. Elle réunit les citoyens pour délibérer des projets collectifs, veiller au respect des coutumes et organiser les travaux d'intérêt général (Tiwizi).";
  }
  if (q.includes('propr') || q.includes('ecol') || q.includes('environnement') || q.includes('tri')) {
    return "Iguersafene a été sacré village le plus propre de la wilaya de Tizi Ouzou en 2014 (concours Rabah Aïssat). Grâce à l'engagement de chaque foyer, le village pratique le tri sélectif rigoureux, le compostage et l'embellissement permanent des ruelles.";
  }
  if (q.includes('martyr') || q.includes('guerre') || q.includes('1957') || q.includes('histoire')) {
    return "Le 4 décembre 1957, le village d'Iguersafene a subi un bombardement tragique et fut décrété 'Zone Rouge'. De nombreux martyrs ont donné leur vie pour la liberté. Vous pouvez consulter l'espace Musée et Mémorial pour honorer leur mémoire.";
  }
  if (q.includes('contact') || q.includes('mairie') || q.includes('adresse') || q.includes('rejoindre')) {
    return "Vous pouvez contacter le comité du village directement via la page Contact du portail ou envoyer votre demande à la commission compétente.";
  }
  return "Bienvenue à Iguersafene ! Vous pouvez explorer les différentes sections du portail : l'histoire du village, le musée des martyrs, les actualités, la galerie photos/vidéos et le règlement intérieur. Pour toute demande précise, le formulaire de contact reste à votre disposition.";
};

// Server-side Gemini proxy endpoint
app.post('/api/chat', async (req: Request, res: Response): Promise<void> => {
  const { message } = req.body;
  if (!message || typeof message !== 'string') {
    res.status(400).json({ error: 'Message requis' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || env.GEMINI_API_KEY || env.API_KEY;

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: message,
        config: {
          systemInstruction: VILLAGE_CONTEXT,
          temperature: 0.7,
        },
      });

      res.json({ text: response.text ?? getFallbackResponse(message) });
      return;
    } catch (error: any) {
      console.warn('Gemini API call failed, using village fallback knowledge:', error?.message);
    }
  }

  res.json({ text: getFallbackResponse(message) });
});

async function startServer() {
  await initDatabase();
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`> Server running on http://${HOST}:${PORT} (${isProduction ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
