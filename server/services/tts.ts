import fs from 'fs';
import path from 'path';

export interface TtsConfig {
  provider: 'edge-tts' | 'openai-tts';
  voice: string;
  apiKey?: string;
}

async function generateWithEdgeTTS(
  voice: string,
  text: string,
  outputPath: string
): Promise<void> {
  const { EdgeTTS } = await import('node-edge-tts');

  // Ensure output directory exists
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const tts = new EdgeTTS({ voice: voice || 'en-US-AriaNeural' });
  await tts.ttsPromise(text, outputPath);
}

async function generateWithOpenAITTS(
  apiKey: string,
  voice: string,
  text: string,
  outputPath: string
): Promise<void> {
  const response = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'tts-1',
      input: text,
      voice: voice || 'alloy',
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI TTS error ${response.status}: ${errText.slice(0, 200)}`);
  }

  // Ensure output directory exists
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  fs.writeFileSync(outputPath, buffer);
}

export async function generateAudio(
  config: TtsConfig,
  text: string,
  outputPath: string
): Promise<void> {
  if (config.provider === 'edge-tts') {
    await generateWithEdgeTTS(config.voice, text, outputPath);
  } else if (config.provider === 'openai-tts') {
    if (!config.apiKey) {
      throw new Error('OpenAI TTS requires an API key');
    }
    await generateWithOpenAITTS(config.apiKey, config.voice, text, outputPath);
  } else {
    throw new Error(`Unknown TTS provider: ${config.provider}`);
  }
}
