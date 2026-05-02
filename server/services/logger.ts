import db from '../db.js';

type LogType = 'api' | 'ai' | 'tts' | 'error' | 'system';

const insertLog = db.prepare(
  'INSERT INTO logs (type, message, detail) VALUES (?, ?, ?)'
);

export function log(type: LogType, message: string, detail?: string) {
  insertLog.run(type, message, detail || null);
}

export function logApi(method: string, path: string, status: number) {
  log('api', `${method} ${path} → ${status}`);
}

export function logAi(action: string, detail?: string) {
  log('ai', action, detail);
}

export function logError(message: string, detail?: string) {
  log('error', message, detail);
}
