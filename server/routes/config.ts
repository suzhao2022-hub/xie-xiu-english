import { Router, Request, Response } from 'express';
import path from 'path';
import db from '../db.js';

const router = Router();

function getUser(req: Request): string {
  return (req as any).user?.username || 'default';
}

function isAdmin(req: Request): boolean {
  const username = getUser(req);
  if (username === 'default') return false;
  const user = db.prepare('SELECT is_admin FROM users WHERE username = ?').get(username) as any;
  return !!user?.is_admin;
}

// GET /api/config - Return merged config (system + user)
router.get('/', (req: Request, res: Response) => {
  const userId = getUser(req);

  // System config
  const sysRows = db.prepare("SELECT key, value FROM config WHERE user_id = '_system'").all() as { key: string; value: string }[];
  const config: Record<string, string> = {};
  for (const row of sysRows) {
    config[row.key] = row.value;
  }

  // User-specific learning config (overrides system defaults)
  if (userId !== 'default') {
    const userRows = db.prepare("SELECT key, value FROM config WHERE user_id = ?").all(userId) as { key: string; value: string }[];
    for (const row of userRows) {
      config[row.key] = row.value;
    }
  }

  res.json(config);
});

// POST /api/config - Save config (admin for system, user for learning prefs)
router.post('/', (req: Request, res: Response) => {
  const userId = getUser(req);
  const { ai, tts, learning } = req.body;

  const upsert = db.prepare('INSERT INTO config (key, user_id, value) VALUES (?, ?, ?) ON CONFLICT(key, user_id) DO UPDATE SET value = ?');

  const admin = isAdmin(req);

  const run = db.transaction(() => {
    // AI and TTS config: only admin can save (to _system)
    if ((ai || tts) && !admin) {
      throw new Error('只有管理员可以修改 AI/TTS 配置');
    }
    if (ai && admin) {
      if (ai.provider !== undefined) upsert.run('ai_provider', '_system', ai.provider, ai.provider);
      if (ai.apiKey !== undefined) upsert.run('ai_api_key', '_system', ai.apiKey, ai.apiKey);
      if (ai.model !== undefined) upsert.run('ai_model', '_system', ai.model, ai.model);
      if (ai.baseUrl !== undefined) upsert.run('ai_base_url', '_system', ai.baseUrl, ai.baseUrl);
    }
    if (tts && admin) {
      if (tts.provider !== undefined) upsert.run('tts_provider', '_system', tts.provider, tts.provider);
      if (tts.voice !== undefined) upsert.run('tts_voice', '_system', tts.voice, tts.voice);
      if (tts.apiKey !== undefined) upsert.run('tts_api_key', '_system', tts.apiKey, tts.apiKey);
    }
    // Learning config: saved per user
    if (learning && userId !== 'default') {
      if (learning.dailyWordCount !== undefined) upsert.run('daily_word_count', userId, String(learning.dailyWordCount), String(learning.dailyWordCount));
      if (learning.defaultLevel !== undefined) upsert.run('default_level', userId, learning.defaultLevel, learning.defaultLevel);
    }
  });

  try {
    run();
    res.json({ success: true });
  } catch (err: any) {
    res.status(403).json({ error: err.message || '保存失败' });
  }
});

// POST /api/config/test-ai - Test AI connection (admin only via body config)
router.post('/test-ai', async (req: Request, res: Response) => {
  try {
    const { provider, apiKey, model, baseUrl } = req.body;

    let url: string;
    if (baseUrl) {
      url = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
    } else if (provider === 'openai') {
      url = 'https://api.openai.com/v1/chat/completions';
    } else if (provider === 'claude') {
      url = 'https://api.anthropic.com/v1/chat/completions';
    } else {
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
  } catch (err: any) {
    res.json({ success: false, error: err.message || 'Connection failed' });
  }
});

// POST /api/config/test-tts - Test TTS connection
router.post('/test-tts', async (req: Request, res: Response) => {
  try {
    const { provider, voice, apiKey } = req.body;

    if (provider === 'edge-tts') {
      const { EdgeTTS } = await import('node-edge-tts');
      const outputPath = path.join(process.cwd(), 'data', 'audio', 'test-tts.mp3');
      const tts = new EdgeTTS({ voice: voice || 'en-US-AriaNeural' });
      await tts.ttsPromise('Hello, this is a test.', outputPath);
      res.json({ success: true });
    } else if (provider === 'openai-tts') {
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
    } else {
      res.status(400).json({ success: false, error: 'Unknown TTS provider' });
    }
  } catch (err: any) {
    res.json({ success: false, error: err.message || 'TTS test failed' });
  }
});

export default router;
