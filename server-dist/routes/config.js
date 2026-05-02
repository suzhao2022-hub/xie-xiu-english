import { Router } from 'express';
import path from 'path';
import db from '../db.js';
const router = Router();
// GET /api/config - Return all config
router.get('/', (_req, res) => {
    const rows = db.prepare('SELECT key, value FROM config').all();
    const config = {};
    for (const row of rows) {
        config[row.key] = row.value;
    }
    res.json(config);
});
// POST /api/config - Save config
router.post('/', (req, res) => {
    const { ai, tts, learning } = req.body;
    const upsert = db.prepare('INSERT INTO config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?');
    const run = db.transaction(() => {
        if (ai) {
            if (ai.provider !== undefined)
                upsert.run('ai_provider', ai.provider, ai.provider);
            if (ai.apiKey !== undefined)
                upsert.run('ai_api_key', ai.apiKey, ai.apiKey);
            if (ai.model !== undefined)
                upsert.run('ai_model', ai.model, ai.model);
            if (ai.baseUrl !== undefined)
                upsert.run('ai_base_url', ai.baseUrl, ai.baseUrl);
        }
        if (tts) {
            if (tts.provider !== undefined)
                upsert.run('tts_provider', tts.provider, tts.provider);
            if (tts.voice !== undefined)
                upsert.run('tts_voice', tts.voice, tts.voice);
            if (tts.apiKey !== undefined)
                upsert.run('tts_api_key', tts.apiKey, tts.apiKey);
        }
        if (learning) {
            if (learning.dailyWordCount !== undefined)
                upsert.run('daily_word_count', String(learning.dailyWordCount), String(learning.dailyWordCount));
            if (learning.defaultLevel !== undefined)
                upsert.run('default_level', learning.defaultLevel, learning.defaultLevel);
        }
    });
    run();
    res.json({ success: true });
});
// POST /api/config/test-ai - Test AI connection
router.post('/test-ai', async (req, res) => {
    try {
        const { provider, apiKey, model, baseUrl } = req.body;
        let url;
        if (baseUrl) {
            url = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
        }
        else if (provider === 'openai') {
            url = 'https://api.openai.com/v1/chat/completions';
        }
        else if (provider === 'claude') {
            url = 'https://api.anthropic.com/v1/chat/completions';
        }
        else {
            return res.status(400).json({ success: false, error: 'Unknown provider' });
        }
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: model || 'gpt-4',
                messages: [{ role: 'user', content: 'Say hello in one word.' }],
                max_tokens: 10,
            }),
        });
        if (!response.ok) {
            const text = await response.text();
            return res.json({ success: false, error: `${response.status}: ${text.slice(0, 200)}` });
        }
        res.json({ success: true });
    }
    catch (err) {
        res.json({ success: false, error: err.message || 'Connection failed' });
    }
});
// POST /api/config/test-tts - Test TTS connection
router.post('/test-tts', async (req, res) => {
    try {
        const { provider, voice, apiKey } = req.body;
        if (provider === 'edge-tts') {
            const { EdgeTTS } = await import('node-edge-tts');
            const outputPath = path.join(process.cwd(), 'data', 'audio', 'test-tts.mp3');
            const tts = new EdgeTTS({ voice: voice || 'en-US-AriaNeural' });
            await tts.ttsPromise('Hello, this is a test.', outputPath);
            res.json({ success: true });
        }
        else if (provider === 'openai-tts') {
            const response = await fetch('https://api.openai.com/v1/audio/speech', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: 'tts-1',
                    input: 'Hello, this is a test.',
                    voice: voice || 'alloy',
                }),
            });
            if (!response.ok) {
                const text = await response.text();
                return res.json({ success: false, error: `${response.status}: ${text.slice(0, 200)}` });
            }
            res.json({ success: true });
        }
        else {
            res.status(400).json({ success: false, error: 'Unknown TTS provider' });
        }
    }
    catch (err) {
        res.json({ success: false, error: err.message || 'TTS test failed' });
    }
});
export default router;
