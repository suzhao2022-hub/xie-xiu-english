import { Router, Request, Response } from 'express';
import db from '../db.js';

const router = Router();

// Helper: get user from request
function getUser(req: Request): string {
  return (req as any).user?.username || 'default';
}

// GET /api/words - List all words for current user
router.get('/', (req: Request, res: Response) => {
  const userId = getUser(req);
  const { level } = req.query;
  let rows;
  if (level && typeof level === 'string') {
    rows = db.prepare('SELECT * FROM words WHERE user_id = ? AND level = ? ORDER BY created_at DESC').all(userId, level);
  } else {
    rows = db.prepare('SELECT * FROM words WHERE user_id = ? ORDER BY created_at DESC').all(userId);
  }
  const words = (rows as any[]).map(row => ({
    id: row.id,
    english: row.english,
    chinese: row.chinese,
    blackDots: row.black_dots,
    level: row.level,
    status: row.status,
    lastReviewed: row.last_reviewed,
    nextReview: row.next_review,
  }));
  res.json(words);
});

// POST /api/words - Add a word
router.post('/', (req: Request, res: Response) => {
  const userId = getUser(req);
  const { id, english, chinese, level } = req.body;
  const wordId = id || `w_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  db.prepare(
    'INSERT INTO words (id, user_id, english, chinese, level) VALUES (?, ?, ?, ?, ?)'
  ).run(wordId, userId, english, chinese, level || 'A1');

  res.json({
    id: wordId,
    english,
    chinese,
    blackDots: 0,
    level: level || 'A1',
    status: 'new',
  });
});

// PUT /api/words/:id - Update a word
router.put('/:id', (req: Request, res: Response) => {
  const userId = getUser(req);
  const { id } = req.params;
  const { blackDots, status, lastReviewed, nextReview, english, chinese, example } = req.body;

  // Verify ownership
  const existing = db.prepare('SELECT * FROM words WHERE id = ? AND user_id = ?').get(id, userId);
  if (!existing) return res.status(404).json({ error: 'Word not found' });

  const sets: string[] = [];
  const values: any[] = [];

  if (blackDots !== undefined) { sets.push('black_dots = ?'); values.push(blackDots); }
  if (status !== undefined) { sets.push('status = ?'); values.push(status); }
  if (lastReviewed !== undefined) { sets.push('last_reviewed = ?'); values.push(lastReviewed); }
  if (nextReview !== undefined) { sets.push('next_review = ?'); values.push(nextReview); }
  if (english !== undefined) { sets.push('english = ?'); values.push(english); }
  if (chinese !== undefined) { sets.push('chinese = ?'); values.push(chinese); }
  if (example !== undefined) { sets.push('example = ?'); values.push(example); }

  if (sets.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  values.push(id, userId);
  db.prepare(`UPDATE words SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`).run(...values);

  const row = db.prepare('SELECT * FROM words WHERE id = ?').get(id) as any;
  res.json({
    id: row.id,
    english: row.english,
    chinese: row.chinese,
    blackDots: row.black_dots,
    level: row.level,
    status: row.status,
    lastReviewed: row.last_reviewed,
    nextReview: row.next_review,
  });
});

// POST /api/words/:id/review - SRS review
router.post('/:id/review', (req: Request, res: Response) => {
  const userId = getUser(req);
  const { id } = req.params;
  const { result } = req.body; // 'forgot' | 'remembered'

  if (!result || !['forgot', 'remembered'].includes(result)) {
    return res.status(400).json({ error: 'result must be "forgot" or "remembered"' });
  }

  const word = db.prepare('SELECT * FROM words WHERE id = ? AND user_id = ?').get(id, userId) as any;
  if (!word) return res.status(404).json({ error: 'Word not found' });

  const now = new Date().toISOString();

  if (result === 'remembered') {
    const newDots = Math.max(0, word.black_dots - 1);
    const newStatus = newDots <= 0 ? 'learned' : 'learning';

    // SRS: exponential backoff (1 -> 2 -> 4 -> 8 days)
    let intervalDays = 1;
    if (word.last_reviewed && word.next_review) {
      const lastReview = new Date(word.last_reviewed).getTime();
      const nextReview = new Date(word.next_review).getTime();
      const prevInterval = (nextReview - lastReview) / (1000 * 60 * 60 * 24);
      intervalDays = Math.max(1, Math.round(prevInterval * 2));
    }

    const nextReview = new Date(Date.now() + intervalDays * 24 * 60 * 60 * 1000).toISOString();

    db.prepare('UPDATE words SET black_dots = ?, status = ?, last_reviewed = ?, next_review = ? WHERE id = ?').run(
      newDots, newStatus, now, nextReview, id
    );
  } else {
    // Forgot: +1 dot, reset interval to 1 day
    const nextReview = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    db.prepare('UPDATE words SET black_dots = ?, status = ?, last_reviewed = ?, next_review = ? WHERE id = ?').run(
      word.black_dots + 1, 'learning', now, nextReview, id
    );
  }

  // Record review history
  db.prepare('INSERT INTO review_history (user_id, word_id, result) VALUES (?, ?, ?)').run(userId, id, result);

  const updated = db.prepare('SELECT * FROM words WHERE id = ?').get(id) as any;
  res.json({
    id: updated.id,
    english: updated.english,
    chinese: updated.chinese,
    blackDots: updated.black_dots,
    level: updated.level,
    status: updated.status,
    lastReviewed: updated.last_reviewed,
    nextReview: updated.next_review,
  });
});

// DELETE /api/words/:id - Delete a word
router.delete('/:id', (req: Request, res: Response) => {
  const userId = getUser(req);
  const { id } = req.params;
  db.prepare('DELETE FROM words WHERE id = ? AND user_id = ?').run(id, userId);
  res.json({ success: true });
});

// GET /api/words/recommended - List recommended words (system words)
router.get('/recommended', (req: Request, res: Response) => {
  const userId = getUser(req);
  const { level } = req.query;
  let rows;
  if (level && typeof level === 'string') {
    rows = db.prepare(
      "SELECT * FROM words WHERE user_id = 'system' AND level = ? ORDER BY english ASC"
    ).all(level);
  } else {
    rows = db.prepare("SELECT * FROM words WHERE user_id = 'system' ORDER BY level, english ASC").all();
  }
  // Filter out words already in user's book
  const userWords = db.prepare("SELECT english FROM words WHERE user_id = ?").all(userId) as any[];
  const userEnglishSet = new Set(userWords.map(w => w.english.toLowerCase()));

  const words = (rows as any[])
    .filter(row => !userEnglishSet.has(row.english.toLowerCase()))
    .map(row => ({
      id: row.id,
      english: row.english,
      chinese: row.chinese,
      level: row.level,
    }));
  res.json(words);
});

// POST /api/words/copy - Copy recommended words to user's book
router.post('/copy', (req: Request, res: Response) => {
  const userId = getUser(req);
  const { wordIds } = req.body; // array of system word IDs

  if (!Array.isArray(wordIds) || wordIds.length === 0) {
    return res.status(400).json({ error: 'wordIds must be a non-empty array' });
  }

  const insert = db.prepare('INSERT OR IGNORE INTO words (id, user_id, english, chinese, level) VALUES (?, ?, ?, ?, ?)');
  let added = 0;

  const run = db.transaction(() => {
    for (const wordId of wordIds) {
      const sysWord = db.prepare("SELECT * FROM words WHERE id = ? AND user_id = 'system'").get(wordId) as any;
      if (sysWord) {
        const newId = `w_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        insert.run(newId, userId, sysWord.english, sysWord.chinese, sysWord.level);
        added++;
      }
    }
  });
  run();

  res.json({ success: true, added });
});

export default router;
