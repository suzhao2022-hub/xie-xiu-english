import { Router } from 'express';
import db from '../db.js';
const router = Router();
function getUser(req) {
    return req.user?.username || 'default';
}
// POST /api/checkin — Do today's check-in
router.post('/', (req, res) => {
    const userId = getUser(req);
    const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    // Check if already checked in today
    const existing = db.prepare('SELECT * FROM checkins WHERE user_id = ? AND checkin_date = ?').get(userId, today);
    if (existing) {
        // Calculate streak
        const streak = calculateStreak(userId);
        return res.json({ success: true, alreadyCheckedIn: true, streak, checkinDate: today });
    }
    // Insert check-in
    const id = `ci_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    db.prepare('INSERT INTO checkins (id, user_id, checkin_date) VALUES (?, ?, ?)').run(id, userId, today);
    const streak = calculateStreak(userId);
    res.json({ success: true, alreadyCheckedIn: false, streak, checkinDate: today });
});
// GET /api/checkin/status — Get check-in status
router.get('/status', (req, res) => {
    const userId = getUser(req);
    const today = new Date().toISOString().slice(0, 10);
    // Checked in today?
    const todayRecord = db.prepare('SELECT * FROM checkins WHERE user_id = ? AND checkin_date = ?').get(userId, today);
    const checkedInToday = !!todayRecord;
    // Streak
    const streak = calculateStreak(userId);
    // Last 7 days history
    const history = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().slice(0, 10);
        const record = db.prepare('SELECT id FROM checkins WHERE user_id = ? AND checkin_date = ?').get(userId, dateStr);
        history.push({ date: dateStr, checkedIn: !!record });
    }
    // Total check-ins
    const total = db.prepare('SELECT COUNT(*) as cnt FROM checkins WHERE user_id = ?').get(userId).cnt;
    res.json({ checkedInToday, streak, total, history });
});
function calculateStreak(userId) {
    const rows = db.prepare('SELECT checkin_date FROM checkins WHERE user_id = ? ORDER BY checkin_date DESC').all(userId);
    if (rows.length === 0)
        return 0;
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 0; i < rows.length; i++) {
        const expected = new Date(today);
        expected.setDate(expected.getDate() - i);
        const expectedStr = expected.toISOString().slice(0, 10);
        if (rows[i].checkin_date === expectedStr) {
            streak++;
        }
        else {
            // Allow one-day gap (if checked in yesterday but not today, still count)
            if (i === 0) {
                const yesterday = new Date(today);
                yesterday.setDate(yesterday.getDate() - 1);
                if (rows[i].checkin_date === yesterday.toISOString().slice(0, 10)) {
                    streak++;
                    continue;
                }
            }
            break;
        }
    }
    return streak;
}
export default router;
