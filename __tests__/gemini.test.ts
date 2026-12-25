import { getApiKey } from '../src/services/apiKey';
import { generateFlashcards, MODELS } from '../src/services/gemini';

jest.mock('../src/services/apiKey', () => ({ getApiKey: jest.fn() }));
const mockedKey = jest.mocked(getApiKey);

const cards = [{ front: 'Q', back: 'A' }];
const reply = (status: number, body: unknown) =>
  ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) }) as Response;
const ok = () => reply(200, { candidates: [{ content: { parts: [{ text: JSON.stringify(cards) }] } }] });

const run = (fetchImpl: jest.Mock) => generateFlashcards('Cells', { fetchImpl, retryDelayMs: 0 });

beforeEach(() => mockedKey.mockResolvedValue('test-key'));

it('does not call Gemini without a key', async () => {
  mockedKey.mockResolvedValue(null);
  const fetchImpl = jest.fn();
  await expect(run(fetchImpl)).rejects.toMatchObject({ kind: 'no-key' });
  expect(fetchImpl).not.toHaveBeenCalled();
});

it('sends the key in a header, never in the URL', async () => {
  const fetchImpl = jest.fn().mockResolvedValue(ok());
  await expect(run(fetchImpl)).resolves.toEqual(cards);

  const [url, init] = fetchImpl.mock.calls[0];
  expect(url).not.toContain('test-key');
  expect(init.headers['x-goog-api-key']).toBe('test-key');
});

it('fails at once when the key is rejected', async () => {
  const fetchImpl = jest.fn().mockResolvedValue(reply(400, { error: { message: 'API key not valid' } }));
  await expect(run(fetchImpl)).rejects.toMatchObject({ kind: 'auth' });
  expect(fetchImpl).toHaveBeenCalledTimes(1);
});

it('retries an overloaded model, then falls back to the next one', async () => {
  const fetchImpl = jest
    .fn()
    .mockResolvedValueOnce(reply(503, {}))
    .mockResolvedValueOnce(reply(503, {}))
    .mockResolvedValue(ok());

  await expect(run(fetchImpl)).resolves.toEqual(cards);
  expect(fetchImpl.mock.calls.map(([url]) => url.split('/').pop())).toEqual([
    `${MODELS[0]}:generateContent`,
    `${MODELS[0]}:generateContent`,
    `${MODELS[1]}:generateContent`,
  ]);
});

it('reports a network failure', async () => {
  const fetchImpl = jest.fn().mockRejectedValue(new TypeError('offline'));
  await expect(run(fetchImpl)).rejects.toMatchObject({ kind: 'network' });
});

it('rejects an answer in the wrong shape', async () => {
  const fetchImpl = jest.fn().mockResolvedValue(reply(200, { candidates: [] }));
  await expect(run(fetchImpl)).rejects.toMatchObject({ kind: 'bad-response' });
});
