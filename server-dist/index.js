import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import configRouter from './routes/config.js';
import wordsRouter from './routes/words.js';
import articlesRouter from './routes/articles.js';
import statsRouter from './routes/stats.js';
import authRouter from './routes/auth.js';
import logsRouter from './routes/logs.js';
import announcementsRouter from './routes/announcements.js';
import adminRouter from './routes/admin.js';
import checkinRouter from './routes/checkin.js';
import listeningRouter from './routes/listening.js';
import { authMiddleware, optionalAuthMiddleware } from './middleware/auth.js';
import { logApi } from './services/logger.js';
import db from './db.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;
app.use(express.json());
// Request logging middleware
app.use((req, res, next) => {
    res.on('finish', () => {
        logApi(req.method, req.path, res.statusCode);
    });
    next();
});
// Serve generated audio files
app.use('/audio', express.static(path.join(process.cwd(), 'data', 'audio')));
// Auth routes (public)
app.use('/api/auth', authRouter);
// User-facing API routes — optional auth
app.use('/api/config', configRouter);
app.use('/api/words', optionalAuthMiddleware, wordsRouter);
app.use('/api/articles', optionalAuthMiddleware, articlesRouter);
app.use('/api/stats', optionalAuthMiddleware, statsRouter);
app.use('/api/checkin', optionalAuthMiddleware, checkinRouter);
app.use('/api/listening', optionalAuthMiddleware, listeningRouter);
// Public: active announcements for user display
app.get('/api/announcements/active', (_req, res) => {
    const rows = db.prepare('SELECT * FROM announcements WHERE active = 1 ORDER BY created_at DESC').all();
    res.json(rows);
});
// Admin API routes — require admin authentication
app.use('/api/logs', authMiddleware, logsRouter);
app.use('/api/announcements', authMiddleware, announcementsRouter);
app.use('/api/admin', authMiddleware, adminRouter);
// Production: serve frontend static files
const distPath = path.resolve(process.cwd(), 'dist');
if (process.env.NODE_ENV === 'production' || process.env.SERVE_STATIC === 'true') {
    app.use(express.static(distPath));
    // SPA fallback: all non-API routes serve index.html
    app.get('*', (req, res) => {
        if (!req.path.startsWith('/api') && !req.path.startsWith('/audio')) {
            res.sendFile(path.join(distPath, 'index.html'));
        }
    });
}
app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
});
