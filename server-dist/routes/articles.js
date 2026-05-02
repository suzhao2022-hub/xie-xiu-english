import { Router } from 'express';
import db from '../db.js';
import { generateArticle } from '../services/ai.js';
import { generateAudio } from '../services/tts.js';
import path from 'path';
import fs from 'fs';
const router = Router();
function getUser(req) {
    return req.user?.username || 'default';
}
// GET /api/articles - List all articles for current user
router.get('/', (req, res) => {
    const userId = getUser(req);
    const rows = db.prepare('SELECT * FROM articles WHERE user_id = ? ORDER BY created_at DESC').all(userId);
    const articles = rows.map(row => ({
        id: row.id,
        title: row.title,
        description: row.description,
        level: row.level,
        wordCount: row.word_count,
        audioUrl: row.audio_url,
        currentStep: row.current_step,
        completed: !!row.completed,
        pages: [],
    }));
    res.json(articles);
});
// GET /api/articles/:id - Get full article with pages
router.get('/:id', (req, res) => {
    const userId = getUser(req);
    const { id } = req.params;
    const article = db.prepare('SELECT * FROM articles WHERE id = ? AND user_id = ?').get(id, userId);
    if (!article)
        return res.status(404).json({ error: 'Article not found' });
    const pages = db.prepare('SELECT * FROM article_pages WHERE article_id = ? ORDER BY page_order').all(id);
    res.json({
        id: article.id,
        title: article.title,
        description: article.description,
        level: article.level,
        wordCount: article.word_count,
        audioUrl: article.audio_url,
        currentStep: article.current_step,
        completed: !!article.completed,
        pages: pages.map(p => ({
            image: p.image,
            text: p.text,
            translation: p.translation,
        })),
    });
});
// POST /api/articles/generate - Generate article via AI
router.post('/generate', async (req, res) => {
    try {
        const userId = getUser(req);
        const { level, topic, wordCount } = req.body;
        const configRows = db.prepare('SELECT key, value FROM config').all();
        const config = {};
        for (const row of configRows) {
            config[row.key] = row.value;
        }
        if (!config.ai_api_key) {
            return res.status(400).json({ error: 'AI 未配置，请先在设置中填写 API Key' });
        }
        const result = await generateArticle({
            provider: config.ai_provider,
            apiKey: config.ai_api_key,
            model: config.ai_model,
            baseUrl: config.ai_base_url,
        }, { level, topic, wordCount });
        const articleId = `art_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const insertArticle = db.transaction(() => {
            db.prepare('INSERT INTO articles (id, user_id, title, description, level, word_count) VALUES (?, ?, ?, ?, ?, ?)').run(articleId, userId, result.title, result.description, level, wordCount);
            const insertPage = db.prepare('INSERT INTO article_pages (article_id, page_order, image, text, translation) VALUES (?, ?, ?, ?, ?)');
            for (let i = 0; i < result.pages.length; i++) {
                insertPage.run(articleId, i, result.pages[i].image, result.pages[i].text, result.pages[i].translation);
            }
        });
        insertArticle();
        const fullText = result.pages.map(p => p.text).join(' ');
        const audioPath = path.join(process.cwd(), 'data', 'audio', `${articleId}.mp3`);
        generateAudio({ provider: config.tts_provider, voice: config.tts_voice, apiKey: config.tts_api_key }, fullText, audioPath).then(() => {
            const audioUrl = `/audio/${articleId}.mp3`;
            db.prepare('UPDATE articles SET audio_url = ? WHERE id = ?').run(audioUrl, articleId);
            // Auto-create listening track
            const trackId = `lt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
            db.prepare('INSERT INTO listening_tracks (id, user_id, article_id, title, audio_url, level, transcript) VALUES (?, ?, ?, ?, ?, ?, ?)').run(trackId, userId, articleId, result.title, audioUrl, level, fullText);
        }).catch(err => {
            console.error('TTS generation failed:', err);
        });
        res.json({
            id: articleId,
            title: result.title,
            description: result.description,
            level,
            wordCount,
            pages: result.pages,
            audioUrl: undefined,
            currentStep: 1,
            completed: false,
        });
    }
    catch (err) {
        console.error('Article generation failed:', err);
        res.status(500).json({ error: err.message || '文章生成失败' });
    }
});
// POST /api/articles/manual - Create article manually
router.post('/manual', (req, res) => {
    const userId = getUser(req);
    const { title, description, level, pages: inputPages } = req.body;
    if (!title || !inputPages || inputPages.length === 0) {
        return res.status(400).json({ error: '标题和内容不能为空' });
    }
    const articleId = `art_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const insert = db.transaction(() => {
        db.prepare('INSERT INTO articles (id, user_id, title, description, level, word_count) VALUES (?, ?, ?, ?, ?, ?)').run(articleId, userId, title, description || '', level || 'A1', inputPages.reduce((sum, p) => sum + (p.text?.split(/\s+/).length || 0), 0));
        const insertPage = db.prepare('INSERT INTO article_pages (article_id, page_order, image, text, translation) VALUES (?, ?, ?, ?, ?)');
        for (let i = 0; i < inputPages.length; i++) {
            const p = inputPages[i];
            insertPage.run(articleId, i, p.image || `https://picsum.photos/seed/page${i}/800/600`, p.text, p.translation || '');
        }
    });
    insert();
    res.json({
        id: articleId,
        title,
        description,
        level: level || 'A1',
        pages: inputPages,
        currentStep: 1,
        completed: false,
    });
});
// PUT /api/articles/:id/step - Update article step
router.put('/:id/step', (req, res) => {
    const userId = getUser(req);
    const { id } = req.params;
    const { step } = req.body;
    const article = db.prepare('SELECT * FROM articles WHERE id = ? AND user_id = ?').get(id, userId);
    if (!article)
        return res.status(404).json({ error: 'Article not found' });
    const completed = step >= 4 ? 1 : 0;
    db.prepare('UPDATE articles SET current_step = ?, completed = ? WHERE id = ?').run(step, completed, id);
    if (completed) {
        db.prepare("UPDATE stats SET value = value + 1 WHERE key = 'total_articles_read' AND user_id = ?").run(userId);
    }
    res.json({ success: true, step, completed: !!completed });
});
// DELETE /api/articles/:id - Delete an article
router.delete('/:id', (req, res) => {
    const userId = getUser(req);
    const { id } = req.params;
    db.prepare('DELETE FROM articles WHERE id = ? AND user_id = ?').run(id, userId);
    const audioPath = path.join(process.cwd(), 'data', 'audio', `${id}.mp3`);
    if (fs.existsSync(audioPath)) {
        fs.unlinkSync(audioPath);
    }
    res.json({ success: true });
});
export default router;
