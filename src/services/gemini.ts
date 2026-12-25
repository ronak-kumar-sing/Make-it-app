import { getApiKey } from './apiKey';

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
/** Tried in order. https://ai.google.dev/gemini-api/docs/models */
export const MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const ATTEMPTS_PER_MODEL = 2;
const TIMEOUT_MS = 30_000;

export type GeminiErrorKind = 'no-key' | 'auth' | 'busy' | 'network' | 'bad-response';

const MESSAGES: Record<GeminiErrorKind, string> = {
  'no-key': 'Add your Gemini API key in Settings to use AI features.',
  auth: 'Gemini rejected the API key. Check it in Settings.',
  busy: 'Gemini is busy right now. Please try again in a minute.',
  network: 'Could not reach Gemini. Check your internet connection.',
  'bad-response': 'Gemini sent an answer the app could not read. Please try again.',
};

export class GeminiError extends Error {
  constructor(readonly kind: GeminiErrorKind) {
    super(MESSAGES[kind]);
    this.name = 'GeminiError';
  }
}

export interface StudyResource {
  title: string;
  description: string;
  keyPoints: string[];
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface GeminiOptions {
  fetchImpl?: typeof fetch;
  retryDelayMs?: number;
}

const text = { type: 'STRING' };

/** The schema makes Gemini return JSON, so no scraping of free text is needed. */
const listSchema = (properties: Record<string, object>) => ({
  type: 'ARRAY',
  items: { type: 'OBJECT', properties, required: Object.keys(properties) },
});

async function request(model: string, key: string, body: string, fetchImpl: typeof fetch): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetchImpl(`${BASE_URL}/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Retries overload and network errors, then falls back to the next model.
 * A rejected key fails at once: retrying cannot fix it.
 */
async function generateJson(prompt: string, schema: object, options: GeminiOptions): Promise<unknown> {
  const { fetchImpl = fetch, retryDelayMs = 1000 } = options;
  const key = await getApiKey();
  if (!key) throw new GeminiError('no-key');

  const body = JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: schema, maxOutputTokens: 8192 },
  });

  let failure: GeminiErrorKind = 'busy';
  for (const model of MODELS) {
    for (let attempt = 1; attempt <= ATTEMPTS_PER_MODEL; attempt++) {
      let response: Response;
      try {
        response = await request(model, key, body, fetchImpl);
      } catch {
        failure = 'network';
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
        continue;
      }

      if (response.ok) return readJson(response);

      // A retired model: move on without retrying.
      if (response.status === 404) {
        failure = 'bad-response';
        break;
      }
      if (response.status === 429 || response.status >= 500) {
        failure = 'busy';
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
        continue;
      }
      const detail = await response.text().catch(() => '');
      const badKey = response.status === 401 || response.status === 403 || /API[_ ]key/i.test(detail);
      throw new GeminiError(badKey ? 'auth' : 'bad-response');
    }
  }
  throw new GeminiError(failure);
}

async function readJson(response: Response): Promise<unknown> {
  try {
    const payload = await response.json();
    const parts: { text?: string }[] = payload.candidates[0].content.parts;
    return JSON.parse(parts.map((p) => p.text ?? '').join(''));
  } catch {
    throw new GeminiError('bad-response');
  }
}

function assertList<T>(value: unknown, isItem: (item: any) => boolean): T[] {
  if (Array.isArray(value) && value.length > 0 && value.every((item) => item && isItem(item))) {
    return value as T[];
  }
  throw new GeminiError('bad-response');
}

export async function generateStudyResources(topic: string, options: GeminiOptions = {}): Promise<StudyResource[]> {
  const prompt =
    `Write 3 study resources for a student about the topic below. Give each a title, ` +
    `a 2-3 sentence description and 3-5 key points.\nTopic: ${topic}`;
  const schema = listSchema({ title: text, description: text, keyPoints: { type: 'ARRAY', items: text } });
  return assertList<StudyResource>(
    await generateJson(prompt, schema, options),
    (r) => typeof r.title === 'string' && typeof r.description === 'string' && Array.isArray(r.keyPoints),
  );
}

export async function generateFlashcards(topic: string, options: GeminiOptions = {}): Promise<Flashcard[]> {
  const prompt = `Write 5 study flashcards about the topic below: a question on the front, the answer on the back.\nTopic: ${topic}`;
  return assertList<Flashcard>(
    await generateJson(prompt, listSchema({ front: text, back: text }), options),
    (c) => typeof c.front === 'string' && typeof c.back === 'string',
  );
}
