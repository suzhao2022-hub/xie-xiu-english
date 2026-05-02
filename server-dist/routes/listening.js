import { Router } from 'express';
import db from '../db.js';
const router = Router();
function getUser(req) {
    return req.user?.username || 'default';
}
// GET /api/listening — List listening tracks
router.get('/', (req, res) => {
    const userId = getUser(req);
    const { level } = req.query;
    let rows;
    if (level && typeof level === 'string') {
        rows = db.prepare("SELECT * FROM listening_tracks WHERE (user_id = ? OR user_id = 'system') AND level = ? ORDER BY created_at DESC").all(userId, level);
    }
    else {
        rows = db.prepare("SELECT * FROM listening_tracks WHERE user_id = ? OR user_id = 'system' ORDER BY created_at DESC").all(userId);
    }
    const tracks = rows.map(row => ({
        id: row.id,
        title: row.title,
        audioUrl: row.audio_url,
        level: row.level,
        durationSeconds: row.duration_seconds,
        transcript: row.transcript,
        articleId: row.article_id,
        userId: row.user_id,
    }));
    res.json(tracks);
});
// GET /api/listening/:id — Get single track
router.get('/:id', (req, res) => {
    const { id } = req.params;
    const row = db.prepare('SELECT * FROM listening_tracks WHERE id = ?').get(id);
    if (!row)
        return res.status(404).json({ error: 'Track not found' });
    res.json({
        id: row.id,
        title: row.title,
        audioUrl: row.audio_url,
        level: row.level,
        durationSeconds: row.duration_seconds,
        transcript: row.transcript,
        articleId: row.article_id,
        userId: row.user_id,
    });
});
// DELETE /api/listening/:id — Delete track
router.delete('/:id', (req, res) => {
    const userId = getUser(req);
    const { id } = req.params;
    db.prepare("DELETE FROM listening_tracks WHERE id = ? AND user_id = ?").run(id, userId);
    res.json({ success: true });
});
export default router;
