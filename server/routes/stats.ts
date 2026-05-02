import { Router, Request, Response } from 'express';
import db from '../db.js';

const router = Router();

function getUser(req: Request): string {
  return (req as any).user?.username || 'default';
}

// GET /api/stats - Return stats for current user
router.get('/', (req: Request, res: Response) => {
  const userId = getUser(req);
  const rows = db.prepare('SELECT key, value FROM stats WHERE user_id = ?').all(userId) as { key: string; value: number }[];
  const stats: Record<string, number> = {};
  for (const row of rows) {
    stats[row.key] = row.value;
  }
  res.json(stats);
});

// POST /api/stats - Update stats for current user
router.post('/', (req: Request, res: Response) => {
  const userId = getUser(req);
  const updates = req.body;

  const upsert = db.prepare(
    'INSERT INTO stats (key, user_id, value) VALUES (?, ?, ?) ON CONFLICT(key, user_id) DO UPDATE SET value = ?'
  );

  const run = db.transaction(() => {
    for (const [key, value] of Object.entries(updates)) {
      if (typeof value === 'number') {
        upsert.run(key, userId, value, value);
      }
    }
  });

  run();
  res.json({ success: true });
});

// GET /api/stats/daily - Daily review stats from review_history (last 30 days)
router.get('/daily', (req: Request, res: Response) => {
  const userId = getUser(req);

  const rows = db.prepare(`
    SELECT
      DATE(reviewed_at) as date,
      COUNT(*) as wordsReviewed,
      SUM(CASE WHEN result = 'remembered' THEN 1 ELSE 0 END) as wordsRemembered,
      SUM(CASE WHEN result = 'forgot' THEN 1 ELSE 0 END) as wordsForgot
    FROM review_history
    WHERE user_id = ? AND reviewed_at >= DATE('now', '-30 days')
    GROUP BY DATE(reviewed_at)
    ORDER BY date ASC
  `).all(userId) as any[];

  // Also get level distribution
  const levelRows = db.prepare(`
    SELECT level, COUNT(*) as count FROM words WHERE user_id = ? GROUP BY level
  `).all(userId) as any[];

  const levelDistribution: Record<string, number> = {};
  for (const row of levelRows) {
    levelDistribution[row.level] = row.count;
  }

  res.json({
    daily: rows.map(r => ({
      date: r.date,
      wordsReviewed: r.wordsReviewed,
      wordsRemembered: r.wordsRemembered,
      wordsForgot: r.wordsForgot,
    })),
    levelDistribution,
  });
});

export default router;
