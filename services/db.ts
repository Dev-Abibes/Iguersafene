import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import type { AccountUser, UserRole } from '../types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const DATA_FILE = path.join(DATA_DIR, 'village_data.json');
const USERS_FILE = path.join(DATA_DIR, 'village_users.json');

export interface DatabaseStatus {
  configuredType: 'mysql' | 'local';
  activeType: 'mysql' | 'local';
  connected: boolean;
  message: string;
  host?: string;
  database?: string;
}

export interface StoredUser extends AccountUser {
  passwordHash: string;
}

// Ensure DATA_DIR exists safely
function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

// Env file parser for .env, .env.local, .env-local (process.env always takes precedence)
export function loadCustomEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  const candidates = ['.env', '.env.local', '.env-local'];

  for (const filename of candidates) {
    const fullPath = path.join(ROOT_DIR, filename);
    if (fs.existsSync(fullPath)) {
      try {
        const content = fs.readFileSync(fullPath, 'utf-8');
        for (const line of content.split('\n')) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) continue;
          const idx = trimmed.indexOf('=');
          if (idx > 0) {
            const key = trimmed.slice(0, idx).trim();
            const val = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
            env[key] = val;
          }
        }
      } catch (e) {
        console.warn(`[DB] Impossible de lire ${filename}:`, e);
      }
    }
  }

  return { ...env, ...(process.env as Record<string, string>) };
}

let mysqlPool: mysql.Pool | null = null;
let isMySqlAvailable = false;
let lastStatus: DatabaseStatus = {
  configuredType: 'local',
  activeType: 'local',
  connected: false,
  message: 'Mode local actif (stockage fichier JSON)'
};

// Simple in-process mutex for atomic local user mutations (e.g. initial admin claim)
let userWriteLock: Promise<void> = Promise.resolve();
function withUserLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = userWriteLock.then(fn, fn);
  userWriteLock = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function toPublicUser(user: StoredUser): AccountUser {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    isActive: Boolean(user.isActive),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

function mapMysqlUserRow(row: any): StoredUser {
  return {
    id: String(row.id),
    username: String(row.username),
    displayName: String(row.display_name ?? row.displayName ?? row.username),
    role: row.role === 'admin' ? 'admin' : 'user',
    passwordHash: String(row.password_hash ?? row.passwordHash ?? ''),
    isActive: Boolean(row.is_active ?? row.isActive ?? true),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined
  };
}

function readLocalUsers(): StoredUser[] {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const content = fs.readFileSync(USERS_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        return parsed.map((u: any) => ({
          id: String(u.id),
          username: String(u.username).toLowerCase(),
          displayName: String(u.displayName ?? u.username),
          role: u.role === 'admin' ? 'admin' : 'user',
          passwordHash: String(u.passwordHash ?? ''),
          isActive: u.isActive !== false,
          createdAt: u.createdAt,
          updatedAt: u.updatedAt
        }));
      }
    }
  } catch (err) {
    console.error('[DB] Erreur lecture utilisateurs locaux:', err);
  }
  return [];
}

function writeLocalUsers(users: StoredUser[]): void {
  ensureDataDir();
  const tempFile = `${USERS_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(users, null, 2), { encoding: 'utf-8', mode: 0o600 });
  fs.renameSync(tempFile, USERS_FILE);
}

/**
 * Initializes MySQL pool if configured and reachable
 */
export async function initDatabase(): Promise<DatabaseStatus> {
  const env = loadCustomEnv();
  const dbType = (env.DB_TYPE || 'local').toLowerCase().trim();

  if (dbType === 'local' || dbType === 'file' || dbType === 'json') {
    ensureDataDir();
    lastStatus = {
      configuredType: 'local',
      activeType: 'local',
      connected: true,
      message: 'Mode local actif (/data/village_data.json)'
    };
    return lastStatus;
  }

  const host = env.DB_HOST || 'localhost';
  const port = parseInt(env.DB_PORT || '3306', 10);
  const user = env.DB_USER || 'root';
  const password = env.DB_PASSWORD || '';
  const database = env.DB_NAME || 'iguersafene_db';
  const useSsl = env.DB_SSL === 'true';

  try {
    const pool = mysql.createPool({
      host,
      port,
      user,
      password,
      database,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 4000
    });

    const connection = await pool.getConnection();

    await connection.query(`
      CREATE TABLE IF NOT EXISTS articles (
        id VARCHAR(128) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(64) NOT NULL DEFAULT 'Culture',
        summary TEXT NULL,
        content MEDIUMTEXT NOT NULL,
        image VARCHAR(512) NULL,
        date VARCHAR(32) NOT NULL,
        tags TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS photos (
        id VARCHAR(128) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(64) NOT NULL DEFAULT 'Patrimoine',
        url MEDIUMTEXT NOT NULL,
        description TEXT NULL,
        date VARCHAR(32) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS announcements (
        id VARCHAR(128) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(64) NOT NULL DEFAULT 'Général',
        priority VARCHAR(32) NOT NULL DEFAULT 'normal',
        content TEXT NOT NULL,
        author VARCHAR(128) NULL DEFAULT 'Comité de Village',
        date VARCHAR(32) NOT NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(128) PRIMARY KEY,
        username VARCHAR(64) NOT NULL,
        display_name VARCHAR(128) NOT NULL,
        role VARCHAR(16) NOT NULL DEFAULT 'user',
        password_hash VARCHAR(255) NOT NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_users_username (username)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    connection.release();

    mysqlPool = pool;
    isMySqlAvailable = true;
    lastStatus = {
      configuredType: 'mysql',
      activeType: 'mysql',
      connected: true,
      host,
      database,
      message: `Connecté avec succès à MySQL (${host}:${port}/${database})`
    };
    console.log(`[DB] ${lastStatus.message}`);
    return lastStatus;
  } catch (err: any) {
    console.warn(`[DB] MySQL non accessible (${err.message}) -> Bascule sur le stockage local`);
    isMySqlAvailable = false;
    lastStatus = {
      configuredType: 'mysql',
      activeType: 'local',
      connected: false,
      host,
      database,
      message: `MySQL indisponible (${err.message}). Utilisation du stockage local de secours.`
    };
    return lastStatus;
  }
}

// =====================================================================
// VILLAGE CONTENT DATA (Articles, Photos, Announcements)
// =====================================================================

export async function getVillageData(): Promise<{ articles: any[] | null; photos: any[] | null; announcements: any[] | null }> {
  if (isMySqlAvailable && mysqlPool) {
    try {
      const [articlesRows] = await mysqlPool.query('SELECT * FROM articles ORDER BY date DESC, created_at DESC');
      const [photosRows] = await mysqlPool.query('SELECT * FROM photos ORDER BY created_at DESC');
      const [annRows] = await mysqlPool.query('SELECT * FROM announcements ORDER BY created_at DESC');

      const articles = (articlesRows as any[]).map(row => ({
        ...row,
        tags: typeof row.tags === 'string' ? row.tags.split(',').map((t: string) => t.trim()).filter(Boolean) : (row.tags || [])
      }));

      const photos = (photosRows as any[]);
      const announcements = (annRows as any[]).map(row => ({
        ...row,
        isActive: Boolean(row.is_active ?? row.isActive)
      }));

      if (articles.length > 0 || photos.length > 0 || announcements.length > 0) {
        return { articles, photos, announcements };
      }
    } catch (err) {
      console.error('[DB] Erreur lors de la lecture MySQL, bascule sur local:', err);
    }
  }

  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error('[DB] Erreur lecture fichier local:', err);
  }

  return { articles: null, photos: null, announcements: null };
}

export async function saveVillageData(data: { articles?: any[]; photos?: any[]; announcements?: any[] }): Promise<{ success: boolean; source: string }> {
  // Merge with existing local data so partial updates never wipe other keys
  let existing: { articles?: any[]; photos?: any[]; announcements?: any[] } = {};
  try {
    if (fs.existsSync(DATA_FILE)) {
      existing = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')) || {};
    }
  } catch (_) {}

  const merged = {
    articles: Array.isArray(data.articles) ? data.articles : (existing.articles ?? []),
    photos: Array.isArray(data.photos) ? data.photos : (existing.photos ?? []),
    announcements: Array.isArray(data.announcements) ? data.announcements : (existing.announcements ?? [])
  };

  try {
    ensureDataDir();
    const tempFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(merged, null, 2), 'utf-8');
    fs.renameSync(tempFile, DATA_FILE);
  } catch (err) {
    console.error('[DB] Erreur sauvegarde locale:', err);
  }

  if (isMySqlAvailable && mysqlPool) {
    const conn = await mysqlPool.getConnection();
    try {
      await conn.beginTransaction();

      if (Array.isArray(data.articles)) {
        await conn.query('DELETE FROM articles');
        for (const art of data.articles) {
          const tagsStr = Array.isArray(art.tags) ? art.tags.join(', ') : (art.tags || '');
          await conn.query(
            'INSERT INTO articles (id, title, category, summary, content, image, date, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [String(art.id), String(art.title), String(art.category || 'Culture'), String(art.summary || ''), String(art.content || ''), String(art.image || ''), String(art.date || ''), String(tagsStr)]
          );
        }
      }

      if (Array.isArray(data.photos)) {
        await conn.query('DELETE FROM photos');
        for (const photo of data.photos) {
          await conn.query(
            'INSERT INTO photos (id, title, category, url, description, date) VALUES (?, ?, ?, ?, ?, ?)',
            [String(photo.id), String(photo.title), String(photo.category || 'Patrimoine'), String(photo.url || ''), String(photo.description || ''), String(photo.date || '')]
          );
        }
      }

      if (Array.isArray(data.announcements)) {
        await conn.query('DELETE FROM announcements');
        for (const ann of data.announcements) {
          await conn.query(
            'INSERT INTO announcements (id, title, category, priority, content, author, date, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [String(ann.id), String(ann.title), String(ann.category || 'Général'), String(ann.priority || 'normal'), String(ann.content || ''), String(ann.author || 'Comité de Village'), String(ann.date || ''), ann.isActive ? 1 : 0]
          );
        }
      }

      await conn.commit();
      conn.release();
      return { success: true, source: 'mysql' };
    } catch (err) {
      await conn.rollback();
      conn.release();
      console.error('[DB] Erreur sauvegarde MySQL (sauvegarde locale maintenue):', err);
      return { success: true, source: 'local_fallback' };
    }
  }

  return { success: true, source: 'local' };
}

// =====================================================================
// USER ACCOUNTS (MySQL & Local JSON in data/village_users.json)
// =====================================================================

export async function getStoredUsers(): Promise<StoredUser[]> {
  if (isMySqlAvailable && mysqlPool) {
    const [rows] = await mysqlPool.query(
      'SELECT id, username, display_name, role, password_hash, is_active, created_at, updated_at FROM users ORDER BY created_at ASC'
    );
    return (rows as any[]).map(mapMysqlUserRow);
  }
  return readLocalUsers();
}

export async function getPublicUsers(): Promise<AccountUser[]> {
  const users = await getStoredUsers();
  return users.map(toPublicUser);
}

export async function getUserByUsername(username: string): Promise<StoredUser | null> {
  const normalized = username.trim().toLowerCase();
  if (!normalized) return null;

  if (isMySqlAvailable && mysqlPool) {
    const [rows] = await mysqlPool.query(
      'SELECT id, username, display_name, role, password_hash, is_active, created_at, updated_at FROM users WHERE LOWER(username) = ? LIMIT 1',
      [normalized]
    );
    const list = rows as any[];
    return list.length > 0 ? mapMysqlUserRow(list[0]) : null;
  }

  const users = readLocalUsers();
  return users.find(u => u.username.toLowerCase() === normalized) || null;
}

export async function getUserById(id: string): Promise<StoredUser | null> {
  if (!id) return null;

  if (isMySqlAvailable && mysqlPool) {
    const [rows] = await mysqlPool.query(
      'SELECT id, username, display_name, role, password_hash, is_active, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
      [id]
    );
    const list = rows as any[];
    return list.length > 0 ? mapMysqlUserRow(list[0]) : null;
  }

  const users = readLocalUsers();
  return users.find(u => u.id === id) || null;
}

export async function createUser(input: {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  passwordHash: string;
  isActive: boolean;
}): Promise<AccountUser> {
  return withUserLock(async () => {
    const normalized = input.username.trim().toLowerCase();
    const now = new Date().toISOString();

    if (isMySqlAvailable && mysqlPool) {
      await mysqlPool.query(
        'INSERT INTO users (id, username, display_name, role, password_hash, is_active) VALUES (?, ?, ?, ?, ?, ?)',
        [input.id, normalized, input.displayName.trim(), input.role, input.passwordHash, input.isActive ? 1 : 0]
      );
      return {
        id: input.id,
        username: normalized,
        displayName: input.displayName.trim(),
        role: input.role,
        isActive: input.isActive,
        createdAt: now,
        updatedAt: now
      };
    }

    const users = readLocalUsers();
    if (users.some(u => u.username.toLowerCase() === normalized)) {
      const err: any = new Error('USERNAME_EXISTS');
      err.code = 'ER_DUP_ENTRY';
      throw err;
    }

    const record: StoredUser = {
      id: input.id,
      username: normalized,
      displayName: input.displayName.trim(),
      role: input.role,
      passwordHash: input.passwordHash,
      isActive: input.isActive,
      createdAt: now,
      updatedAt: now
    };
    users.push(record);
    writeLocalUsers(users);
    return toPublicUser(record);
  });
}

export async function claimInitialAdmin(input: {
  id: string;
  username: string;
  displayName: string;
  passwordHash: string;
}): Promise<{ ok: true; user: AccountUser } | { ok: false; reason: 'already_claimed' }> {
  return withUserLock(async () => {
    const normalized = input.username.trim().toLowerCase();
    const now = new Date().toISOString();

    if (isMySqlAvailable && mysqlPool) {
      const conn = await mysqlPool.getConnection();
      try {
        await conn.beginTransaction();
        const [rows] = await conn.query(
          "SELECT id FROM users WHERE role = 'admin' AND is_active = 1 LIMIT 1 FOR UPDATE"
        );
        if ((rows as any[]).length > 0) {
          await conn.rollback();
          conn.release();
          return { ok: false, reason: 'already_claimed' };
        }
        await conn.query(
          'INSERT INTO users (id, username, display_name, role, password_hash, is_active) VALUES (?, ?, ?, ?, ?, ?)',
          [input.id, normalized, input.displayName.trim(), 'admin', input.passwordHash, 1]
        );
        await conn.commit();
        conn.release();
        return {
          ok: true,
          user: {
            id: input.id,
            username: normalized,
            displayName: input.displayName.trim(),
            role: 'admin',
            isActive: true,
            createdAt: now,
            updatedAt: now
          }
        };
      } catch (err) {
        await conn.rollback();
        conn.release();
        throw err;
      }
    }

    const users = readLocalUsers();
    if (users.some(u => u.role === 'admin' && u.isActive)) {
      return { ok: false, reason: 'already_claimed' };
    }
    const record: StoredUser = {
      id: input.id,
      username: normalized,
      displayName: input.displayName.trim(),
      role: 'admin',
      passwordHash: input.passwordHash,
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    users.push(record);
    writeLocalUsers(users);
    return { ok: true, user: toPublicUser(record) };
  });
}

export async function updateUser(
  id: string,
  updates: {
    displayName?: string;
    role?: UserRole;
    passwordHash?: string;
    isActive?: boolean;
  }
): Promise<AccountUser | null> {
  return withUserLock(async () => {
    const now = new Date().toISOString();

    if (isMySqlAvailable && mysqlPool) {
      const fields: string[] = [];
      const values: any[] = [];

      if (typeof updates.displayName === 'string') {
        fields.push('display_name = ?');
        values.push(updates.displayName.trim());
      }
      if (updates.role === 'admin' || updates.role === 'user') {
        fields.push('role = ?');
        values.push(updates.role);
      }
      if (typeof updates.passwordHash === 'string') {
        fields.push('password_hash = ?');
        values.push(updates.passwordHash);
      }
      if (typeof updates.isActive === 'boolean') {
        fields.push('is_active = ?');
        values.push(updates.isActive ? 1 : 0);
      }

      if (fields.length > 0) {
        values.push(id);
        await mysqlPool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
      }

      const [rows] = await mysqlPool.query(
        'SELECT id, username, display_name, role, password_hash, is_active, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
        [id]
      );
      const list = rows as any[];
      return list.length > 0 ? toPublicUser(mapMysqlUserRow(list[0])) : null;
    }

    const users = readLocalUsers();
    const idx = users.findIndex(u => u.id === id);
    if (idx === -1) return null;

    const current = users[idx];
    const updated: StoredUser = {
      ...current,
      displayName: typeof updates.displayName === 'string' ? updates.displayName.trim() : current.displayName,
      role: updates.role === 'admin' || updates.role === 'user' ? updates.role : current.role,
      passwordHash: typeof updates.passwordHash === 'string' ? updates.passwordHash : current.passwordHash,
      isActive: typeof updates.isActive === 'boolean' ? updates.isActive : current.isActive,
      updatedAt: now
    };
    users[idx] = updated;
    writeLocalUsers(users);
    return toPublicUser(updated);
  });
}

export async function deleteUser(id: string): Promise<boolean> {
  return withUserLock(async () => {
    if (isMySqlAvailable && mysqlPool) {
      const [result] = await mysqlPool.query('DELETE FROM users WHERE id = ?', [id]);
      return (result as any).affectedRows > 0;
    }

    const users = readLocalUsers();
    const next = users.filter(u => u.id !== id);
    if (next.length === users.length) return false;
    writeLocalUsers(next);
    return true;
  });
}

export function getStatus(): DatabaseStatus {
  return lastStatus;
}
