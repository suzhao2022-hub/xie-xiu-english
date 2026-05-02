import { Router } from 'express';
import db from '../db.js';
const router = Router();
// Helper: get user from request
function getUser(req) {
    return req.user?.username || 'default';
}
// GET /api/words - List all words for current user
router.get('/', (req, res) => {
    const userId = getUser(req);
    const { level } = req.query;
    let rows;
    if (level && typeof level === 'string') {
        rows = db.prepare('SELECT * FROM words WHERE user_id = ? AND level = ? ORDER BY created_at DESC').all(userId, level);
    }
    else {
        rows = db.prepare('SELECT * FROM words WHERE user_id = ? ORDER BY created_at DESC').all(userId);
    }
    const words = rows.map(row => ({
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
router.post('/', (req, res) => {
    const userId = getUser(req);
    const { id, english, chinese, level } = req.body;
    const wordId = id || `w_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    db.prepare('INSERT INTO words (id, user_id, english, chinese, level) VALUES (?, ?, ?, ?, ?)').run(wordId, userId, english, chinese, level || 'A1');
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
router.put('/:id', (req, res) => {
    const userId = getUser(req);
    const { id } = req.params;
    const { blackDots, status, lastReviewed, nextReview } = req.body;
    // Verify ownership
    const existing = db.prepare('SELECT * FROM words WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existing)
        return res.status(404).json({ error: 'Word not found' });
    const sets = [];
    const values = [];
    if (blackDots !== undefined) {
        sets.push('black_dots = ?');
        values.push(blackDots);
    }
    if (status !== undefined) {
        sets.push('status = ?');
        values.push(status);
    }
    if (lastReviewed !== undefined) {
        sets.push('last_reviewed = ?');
        values.push(lastReviewed);
    }
    if (nextReview !== undefined) {
        sets.push('next_review = ?');
        values.push(nextReview);
    }
    if (sets.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
    }
    values.push(id, userId);
    db.prepare(`UPDATE words SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`).run(...values);
    const row = db.prepare('SELECT * FROM words WHERE id = ?').get(id);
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
// DELETE /api/words/:id - Delete a word
router.delete('/:id', (req, res) => {
    const userId = getUser(req);
    const { id } = req.params;
    db.prepare('DELETE FROM words WHERE id = ? AND user_id = ?').run(id, userId);
    res.json({ success: true });
});
// GET /api/words/recommended - List recommended words (system words)
router.get('/recommended', (req, res) => {
    const userId = getUser(req);
    const { level } = req.query;
    let rows;
    if (level && typeof level === 'string') {
        rows = db.prepare("SELECT * FROM words WHERE user_id = 'system' AND level = ? ORDER BY english ASC").all(level);
    }
    else {
        rows = db.prepare("SELECT * FROM words WHERE user_id = 'system' ORDER BY level, english ASC").all();
    }
    // Filter out words already in user's book
    const userWords = db.prepare("SELECT english FROM words WHERE user_id = ?").all(userId);
    const userEnglishSet = new Set(userWords.map(w => w.english.toLowerCase()));
    const words = rows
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
router.post('/copy', (req, res) => {
    const userId = getUser(req);
    const { wordIds } = req.body; // array of system word IDs
    if (!Array.isArray(wordIds) || wordIds.length === 0) {
        return res.status(400).json({ error: 'wordIds must be a non-empty array' });
    }
    const insert = db.prepare('INSERT OR IGNORE INTO words (id, user_id, english, chinese, level) VALUES (?, ?, ?, ?, ?)');
    let added = 0;
    const run = db.transaction(() => {
        for (const wordId of wordIds) {
            const sysWord = db.prepare("SELECT * FROM words WHERE id = ? AND user_id = 'system'").get(wordId);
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
