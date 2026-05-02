import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import db from '../db.js';

const router = Router();

// GET /api/announcements
router.get('/', (req: Request, res: Response) => {
  const activeOnly = req.query.active === '1';
  const rows = activeOnly
    ? db.prepare('SELECT * FROM announcements WHERE active = 1 ORDER BY created_at DESC').all()
    : db.prepare('SELECT * FROM announcements ORDER BY created_at DESC').all();
  res.json(rows);
});

// POST /api/announcements — create
router.post('/', (req: Request, res: Response) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: '标题和内容不能为空' });
  }

  const id = crypto.randomUUID();
  db.prepare('INSERT INTO announcements (id, title, content) VALUES (?, ?, ?)').run(id, title, content);
  const row = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
  res.json(row);
});

// PUT /api/announcements/:id — update
router.put('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, content, active } = req.body;

  const existing = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: '公告不存在' });

  db.prepare('UPDATE announcements SET title = ?, content = ?, active = ? WHERE id = ?').run(
    title ?? (existing as any).title,
    content ?? (existing as any).content,
    active ?? (existing as any).active,
    id
  );

  const row = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
  res.json(row);
});

// DELETE /api/announcements/:id
router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
  res.json({ success: true });
});

export default router;
