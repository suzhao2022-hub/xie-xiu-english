export interface AiConfig {
  provider: 'openai' | 'claude' | 'custom';
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface ArticlePage {
  image: string;
  text: string;
  translation: string;
}

export interface GeneratedArticle {
  title: string;
  description: string;
  pages: ArticlePage[];
}

function getBaseUrl(config: AiConfig): string {
  if (config.baseUrl) {
    return config.baseUrl.replace(/\/$/, '');
  }
  switch (config.provider) {
    case 'openai':
      return 'https://api.openai.com/v1';
    case 'claude':
      return 'https://api.anthropic.com/v1';
    default:
      throw new Error('Custom provider requires baseUrl');
  }
}

function buildPrompt(level: string, topic: string, wordCount: number): { system: string; user: string } {
  const pageCount = Math.ceil(wordCount / 10);
  const maxPages = Math.ceil(wordCount / 8);

  const system = `You are an English learning content creator for Chinese speakers.
Generate a graded English reading article at CEFR level ${level}.
The article should be engaging and appropriate for young adult learners.

You MUST respond with valid JSON matching this exact schema:
{
  "title": "string - an engaging English title",
  "description": "string - one sentence in Chinese describing the article",
  "pages": [
    {
      "image": "string - a picsum.photos URL using a seed related to the content, format: https://picsum.photos/seed/{seed-word}/800/600",
      "text": "string - 1-3 sentences of the article in English",
      "translation": "string - natural Chinese translation of this page's text"
    }
  ]
}

Rules:
- Split the article into ${pageCount} to ${maxPages} pages, each with 1-3 sentences
- Each page MUST have a unique picsum seed word related to the content
- Use vocabulary and grammar appropriate for CEFR ${level} level
- A1: simple present, basic vocabulary, short sentences
- A2: simple past, everyday topics, compound sentences
- B1: various tenses, opinions, longer texts
- B2: complex grammar, abstract topics, nuanced vocabulary
- Make the story interesting and fun to read
- Provide natural, fluent Chinese translations
- Do NOT include any text outside the JSON object`;

  const user = `Generate an English article about: ${topic}
Target word count: approximately ${wordCount} words
CEFR level: ${level}`;

  return { system, user };
}

async function callAi(config: AiConfig, system: string, user: string): Promise<string> {
  const baseUrl = getBaseUrl(config);
  const url = `${baseUrl}/chat/completions`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const body = JSON.stringify({
    model: config.model || 'gpt-4',
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    temperature: 0.8,
    max_tokens: 4000,
  });

  const response = await fetch(url, { method: 'POST', headers, body });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`AI API error ${response.status}: ${text.slice(0, 500)}`);
  }

  const data = await response.json() as {
    choices?: { message?: { content?: string } }[];
  };

  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('AI returned empty response');
  }

  return content;
}

function parseJsonResponse(content: string): GeneratedArticle {
  // Try to extract JSON from the response (in case AI wraps it in markdown)
  let jsonStr = content.trim();

  // Remove markdown code blocks if present
  if (jsonStr.startsWith('```')) {
    const firstNewline = jsonStr.indexOf('\n');
    const lastBlock = jsonStr.lastIndexOf('```');
    if (firstNewline !== -1 && lastBlock > firstNewline) {
      jsonStr = jsonStr.slice(firstNewline + 1, lastBlock).trim();
    }
  }

  try {
    const parsed = JSON.parse(jsonStr);

    // Validate structure
    if (!parsed.title || !parsed.description || !Array.isArray(parsed.pages)) {
      throw new Error('Invalid article structure: missing title, description, or pages');
    }

    for (const page of parsed.pages) {
      if (!page.text || !page.translation) {
        throw new Error('Invalid page structure: missing text or translation');
      }
      // Generate image URL if not provided
      if (!page.image) {
        const seed = page.text.split(' ').slice(0, 3).join('-').toLowerCase().replace(/[^a-z-]/g, '');
        page.image = `https://picsum.photos/seed/${seed}/800/600`;
      }
    }

    return parsed as GeneratedArticle;
  } catch (err: any) {
    throw new Error(`Failed to parse AI response: ${err.message}`);
  }
}

export async function generateArticle(
  config: AiConfig,
  params: { level: string; topic: string; wordCount: number }
): Promise<GeneratedArticle> {
  const { system, user } = buildPrompt(params.level, params.topic, params.wordCount);

  // First attempt
  try {
    const content = await callAi(config, system, user);
    return parseJsonResponse(content);
  } catch (firstError: any) {
    // Retry once
    console.log('First AI call failed, retrying...', firstError.message);
    try {
      const content = await callAi(config, system, user);
      return parseJsonResponse(content);
    } catch (secondError: any) {
      throw new Error(`AI generation failed after retry: ${secondError.message}`);
    }
  }
}
