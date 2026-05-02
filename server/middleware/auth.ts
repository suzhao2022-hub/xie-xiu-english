import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import db from '../db.js';

const hashPassword = (pwd: string) => crypto.createHash('sha256').update(pwd).digest('hex');

// token → username mapping
const tokenStore = new Map<string, { username: string; expiry: number }>();

// Load persisted tokens from DB on startup
try {
  const rows = db.prepare('SELECT token, username, expiry FROM tokens').all() as any[];
  for (const row of rows) {
    const expiry = Number(row.expiry);
    if (Date.now() < expiry) {
      tokenStore.set(row.token, { username: row.username, expiry });
    } else {
      db.prepare('DELETE FROM tokens WHERE token = ?').run(row.token);
    }
  }
} catch (e) { /* tokens table may not exist yet */ }

// Brute-force protection (per-user)
const loginFailuresMap = new Map<string, { count: number; lockUntil: number }>();

export function generateToken(username: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const expiry = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  tokenStore.set(token, { username, expiry });
  // Persist to DB
  try {
    db.prepare('INSERT INTO tokens (token, username, expiry) VALUES (?, ?, ?)').run(token, username, String(expiry));
  } catch (e) { /* ignore */ }
  return token;
}

export function invalidateToken(token: string): void {
  tokenStore.delete(token);
  try {
    db.prepare('DELETE FROM tokens WHERE token = ?').run(token);
  } catch (e) { /* ignore */ }
}

export function verifyToken(token: string): { username: string } | null {
  const entry = tokenStore.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiry) {
    tokenStore.delete(token);
    return null;
  }
  return { username: entry.username };
}

export function isLocked(username?: string): boolean {
  if (!username) return false;
  const entry = loginFailuresMap.get(username);
  if (!entry) return false;
  if (Date.now() < entry.lockUntil) return true;
  if (Date.now() >= entry.lockUntil) {
    loginFailuresMap.delete(username);
  }
  return false;
}

export function validateUser(username: string, password: string): boolean {
  if (isLocked(username)) return false;

  const user = db.prepare('SELECT password FROM users WHERE username = ?').get(username) as any;
  if (!user || user.password !== hashPassword(password)) {
    const entry = loginFailuresMap.get(username) || { count: 0, lockUntil: 0 };
    entry.count++;
    if (entry.count >= 5) {
      entry.lockUntil = Date.now() + 15 * 60 * 1000;
    }
    loginFailuresMap.set(username, entry);
    return false;
  }

  loginFailuresMap.delete(username);
  return true;
}

export function registerUser(username: string, password: string): { success: boolean; error?: string } {
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) return { success: false, error: '用户名已存在' };
  if (username.length < 3) return { success: false, error: '用户名至少3个字符' };
  if (password.length < 6) return { success: false, error: '密码至少6个字符' };

  const id = crypto.randomUUID();
  db.prepare('INSERT INTO users (id, username, password) VALUES (?, ?, ?)').run(id, username, hashPassword(password));

  // Initialize user stats
  const insertStat = db.prepare('INSERT OR IGNORE INTO stats (key, value, user_id) VALUES (?, ?, ?)');
  insertStat.run('streak', 0, username);
  insertStat.run('total_words_learned', 0, username);
  insertStat.run('total_articles_read', 0, username);
  insertStat.run('total_listening_minutes', 0, username);

  return { success: true };
}

export function changePassword(username: string, oldPwd: string, newPwd: string): boolean {
  if (!validateUser(username, oldPwd)) return false;
  db.prepare('UPDATE users SET password = ? WHERE username = ?').run(hashPassword(newPwd), username);
  return true;
}

export function getLockRemaining(username?: string): number {
  if (!username) return 0;
  const entry = loginFailuresMap.get(username);
  if (!entry || Date.now() >= entry.lockUntil) return 0;
  return Math.ceil((entry.lockUntil - Date.now()) / 1000);
}

// Auth middleware — extracts username from token, attaches to req
export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({ error: '未登录或登录已过期' });
  }

  const user = verifyToken(token);
  if (!user) {
    return res.status(401).json({ error: '未登录或登录已过期' });
  }

  (req as any).user = user;
  next();
}

// Optional auth — attaches user if token present, but doesn't block
export function optionalAuthMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null;

  if (token) {
    const user = verifyToken(token);
    if (user) {
      (req as any).user = user;
    }
  }

  next();
}
