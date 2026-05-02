import db from '../db.js';
const insertLog = db.prepare('INSERT INTO logs (type, message, detail) VALUES (?, ?, ?)');
export function log(type, message, detail) {
    insertLog.run(type, message, detail || null);
}
export function logApi(method, path, status) {
    log('api', `${method} ${path} → ${status}`);
}
export function logAi(action, detail) {
    log('ai', action, detail);
}
export function logError(message, detail) {
    log('error', message, detail);
}
