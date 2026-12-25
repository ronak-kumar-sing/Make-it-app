import * as SecureStore from 'expo-secure-store';
import { getApiKey } from '../src/services/apiKey';

jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(), setItemAsync: jest.fn(), deleteItemAsync: jest.fn() }));

const globals = globalThis as unknown as { __DEV__: boolean };
const stored = jest.mocked(SecureStore.getItemAsync);

afterEach(() => {
  globals.__DEV__ = true;
  delete process.env.EXPO_PUBLIC_GEMINI_API_KEY;
});

it('uses the key saved on the device', async () => {
  stored.mockResolvedValue('saved-key');
  await expect(getApiKey()).resolves.toBe('saved-key');
});

it('ignores the developer .env key in a release build', async () => {
  stored.mockResolvedValue(null);
  process.env.EXPO_PUBLIC_GEMINI_API_KEY = 'developer-key';
  globals.__DEV__ = false;
  await expect(getApiKey()).resolves.toBeNull();
});
