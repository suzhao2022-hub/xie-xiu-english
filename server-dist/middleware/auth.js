import crypto from 'crypto';
import db from '../db.js';
const hashPassword = (pwd) => crypto.createHash('sha256').update(pwd).digest('hex');
// token → username mapping
const tokenStore = new Map();
// Brute-force protection
let loginFailures = 0;
let lockUntil = 0;
export function generateToken(username) {
    const token = crypto.randomBytes(32).toString('hex');
    tokenStore.set(token, {
        username,
        expiry: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
    });
    return token;
}
export function invalidateToken(token) {
    tokenStore.delete(token);
}
export function verifyToken(token) {
    const entry = tokenStore.get(token);
    if (!entry)
        return null;
    if (Date.now() > entry.expiry) {
        tokenStore.delete(token);
        return null;
    }
    return { username: entry.username };
}
export function isLocked() {
    if (Date.now() < lockUntil)
        return true;
    if (lockUntil && Date.now() >= lockUntil) {
        loginFailures = 0;
        lockUntil = 0;
    }
    return false;
}
export function validateUser(username, password) {
    if (isLocked())
        return false;
    const user = db.prepare('SELECT password FROM users WHERE username = ?').get(username);
    if (!user || user.password !== hashPassword(password)) {
        loginFailures++;
        if (loginFailures >= 5) {
            lockUntil = Date.now() + 15 * 60 * 1000;
        }
        return false;
    }
    loginFailures = 0;
    lockUntil = 0;
    return true;
}
export function registerUser(username, password) {
    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existing)
        return { success: false, error: '用户名已存在' };
    if (username.length < 3)
        return { success: false, error: '用户名至少3个字符' };
    if (password.length < 6)
        return { success: false, error: '密码至少6个字符' };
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
export function changePassword(username, oldPwd, newPwd) {
    if (!validateUser(username, oldPwd))
        return false;
    db.prepare('UPDATE users SET password = ? WHERE username = ?').run(hashPassword(newPwd), username);
    return true;
}
export function getLockRemaining() {
    if (Date.now() >= lockUntil)
        return 0;
    return Math.ceil((lockUntil - Date.now()) / 1000);
}
// Auth middleware — extracts username from token, attaches to req
export function authMiddleware(req, res, next) {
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
    req.user = user;
    next();
}
// Optional auth — attaches user if token present, but doesn't block
export function optionalAuthMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
        ? authHeader.slice(7)
        : null;
    if (token) {
        const user = verifyToken(token);
        if (user) {
            req.user = user;
        }
    }
    next();
}
