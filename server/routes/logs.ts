import { Router, Request, Response } from 'express';
import db from '../db.js';

const router = Router();

// GET /api/logs — query logs with optional filters
router.get('/', (req: Request, res: Response) => {
  const { type, limit = '100', offset = '0' } = req.query;

  let sql = 'SELECT * FROM logs';
  const params: any[] = [];

  if (type) {
    sql += ' WHERE type = ?';
    params.push(type);
  }

  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), Number(offset));

  const logs = db.prepare(sql).all(...params);
  const countRow = db.prepare(
    type ? 'SELECT COUNT(*) as count FROM logs WHERE type = ?' : 'SELECT COUNT(*) as count FROM logs'
  ).get(...(type ? [type] : [])) as any;

  res.json({ logs, total: countRow.count });
});

// DELETE /api/logs — clear all logs
router.delete('/', (_req: Request, res: Response) => {
  db.exec('DELETE FROM logs');
  res.json({ success: true });
});

export default router;
