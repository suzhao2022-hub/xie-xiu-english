import { Router } from 'express';
import db from '../db.js';
const router = Router();
// GET /api/admin/dashboard
router.get('/dashboard', (_req, res) => {
    const wordCount = db.prepare('SELECT COUNT(*) as c FROM words').get().c;
    const articleCount = db.prepare('SELECT COUNT(*) as c FROM articles').get().c;
    const learnedWords = db.prepare("SELECT COUNT(*) as c FROM words WHERE status = 'learned'").get().c;
    const completedArticles = db.prepare('SELECT COUNT(*) as c FROM articles WHERE completed = 1').get().c;
    const logCount = db.prepare('SELECT COUNT(*) as c FROM logs').get().c;
    const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
    const activeAnnouncements = db.prepare('SELECT COUNT(*) as c FROM announcements WHERE active = 1').get().c;
    const stats = {};
    const statRows = db.prepare('SELECT key, SUM(value) as value FROM stats GROUP BY key').all();
    for (const row of statRows) {
        stats[row.key] = row.value;
    }
    const recentLogs = db.prepare('SELECT * FROM logs ORDER BY created_at DESC LIMIT 10').all();
    res.json({
        overview: {
            totalWords: wordCount,
            learnedWords,
            totalArticles: articleCount,
            completedArticles,
            logCount,
            userCount,
            activeAnnouncements,
        },
        stats,
        recentLogs,
    });
});
// GET /api/admin/users
router.get('/users', (_req, res) => {
    const users = db.prepare('SELECT id, username, is_admin, created_at FROM users').all();
    res.json(users);
});
// DELETE /api/admin/users/:id
router.delete('/users/:id', (req, res) => {
    const { id } = req.params;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!user)
        return res.status(404).json({ error: '用户不存在' });
    if (user.is_admin)
        return res.status(400).json({ error: '不能删除管理员' });
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    db.prepare('DELETE FROM words WHERE user_id = ?').run(user.username);
    db.prepare('DELETE FROM articles WHERE user_id = ?').run(user.username);
    db.prepare('DELETE FROM stats WHERE user_id = ?').run(user.username);
    res.json({ success: true });
});
// GET /api/admin/words — list all words (all users)
router.get('/words', (req, res) => {
    const { user_id, level, search } = req.query;
    let sql = 'SELECT w.*, u.username FROM words w LEFT JOIN users u ON w.user_id = u.username WHERE 1=1';
    const params = [];
    if (user_id) {
        sql += ' AND w.user_id = ?';
        params.push(user_id);
    }
    if (level) {
        sql += ' AND w.level = ?';
        params.push(level);
    }
    if (search) {
        sql += ' AND (w.english LIKE ? OR w.chinese LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
    }
    sql += ' ORDER BY w.created_at DESC';
    const words = db.prepare(sql).all(...params);
    res.json(words);
});
// POST /api/admin/words — add word (to specific user or global)
router.post('/words', (req, res) => {
    const { english, chinese, level, user_id } = req.body;
    if (!english || !chinese)
        return res.status(400).json({ error: '英文和中文不能为空' });
    const wordId = `w_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const uid = user_id || 'default';
    db.prepare('INSERT INTO words (id, user_id, english, chinese, level) VALUES (?, ?, ?, ?, ?)').run(wordId, uid, english, chinese, level || 'A1');
    res.json({ id: wordId, english, chinese, level: level || 'A1', blackDots: 0, status: 'new', user_id: uid });
});
// POST /api/admin/words/batch — batch import words
router.post('/words/batch', (req, res) => {
    const { words, user_id } = req.body;
    if (!Array.isArray(words) || words.length === 0)
        return res.status(400).json({ error: '单词列表不能为空' });
    const uid = user_id || 'default';
    const insert = db.prepare('INSERT INTO words (id, user_id, english, chinese, level) VALUES (?, ?, ?, ?, ?)');
    let count = 0;
    const run = db.transaction(() => {
        for (const w of words) {
            if (w.english && w.chinese) {
                const wordId = `w_${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${count}`;
                insert.run(wordId, uid, w.english, w.chinese, w.level || 'A1');
                count++;
            }
        }
    });
    run();
    res.json({ success: true, imported: count });
});
// POST /api/admin/generate-words — AI generate words
router.post('/generate-words', async (req, res) => {
    try {
        const { topic, level, count: wordCount } = req.body;
        if (!topic || !level || !wordCount)
            return res.status(400).json({ error: '请填写主题、级别和数量' });
        const configRows = db.prepare('SELECT key, value FROM config').all();
        const config = {};
        for (const row of configRows)
            config[row.key] = row.value;
        if (!config.ai_api_key)
            return res.status(400).json({ error: 'AI 未配置' });
        const { generateArticle } = await import('../services/ai.js');
        // Reuse AI service to generate words (using a word-list prompt)
        const baseUrl = config.ai_base_url || (config.ai_provider === 'openai' ? 'https://api.openai.com/v1' : 'https://api.anthropic.com/v1');
        const url = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${config.ai_api_key}` },
            body: JSON.stringify({
                model: config.ai_model || 'gpt-4',
                messages: [
                    { role: 'system', content: `Generate a list of ${wordCount} English vocabulary words at CEFR level ${level} related to "${topic}". Return ONLY a JSON array: [{"english":"word","chinese":"中文意思","level":"${level}"}]` },
                    { role: 'user', content: `Generate ${wordCount} words about ${topic} at ${level} level.` },
                ],
                temperature: 0.7,
                max_tokens: 2000,
            }),
        });
        if (!response.ok) {
            const text = await response.text();
            return res.status(500).json({ error: `AI error: ${text.slice(0, 200)}` });
        }
        const data = await response.json();
        let content = data.choices?.[0]?.message?.content || '[]';
        // Extract JSON from markdown if needed
        if (content.includes('```')) {
            const match = content.match(/```(?:json)?\s*([\s\S]*?)```/);
            if (match)
                content = match[1].trim();
        }
        const words = JSON.parse(content);
        res.json({ words });
    }
    catch (err) {
        console.error('AI word generation failed:', err);
        res.status(500).json({ error: err.message || 'AI 生成失败' });
    }
});
// DELETE /api/admin/words/:id
router.delete('/words/:id', (req, res) => {
    const { id } = req.params;
    db.prepare('DELETE FROM words WHERE id = ?').run(id);
    res.json({ success: true });
});
// GET /api/admin/articles — list all articles
router.get('/articles', (_req, res) => {
    const articles = db.prepare('SELECT a.*, u.username FROM articles a LEFT JOIN users u ON a.user_id = u.username ORDER BY a.created_at DESC').all();
    res.json(articles);
});
// DELETE /api/admin/articles/:id
router.delete('/articles/:id', (req, res) => {
    const { id } = req.params;
    db.prepare('DELETE FROM articles WHERE id = ?').run(id);
    res.json({ success: true });
});
export default router;
