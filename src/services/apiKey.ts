import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const STORE_KEY = 'gemini_api_key';

// SecureStore has no web implementation, so on web the key lasts until reload.
let webKey: string | null = null;

export async function getSavedApiKey(): Promise<string | null> {
  if (Platform.OS === 'web') return webKey;
  // Reading fails if Android restored the stored value onto another phone.
  return SecureStore.getItemAsync(STORE_KEY).catch(() => null);
}

export async function saveApiKey(key: string): Promise<void> {
  if (Platform.OS === 'web') webKey = key.trim();
  else await SecureStore.setItemAsync(STORE_KEY, key.trim());
}

export async function deleteApiKey(): Promise<void> {
  if (Platform.OS === 'web') webKey = null;
  else await SecureStore.deleteItemAsync(STORE_KEY);
}

/**
 * The user's own key, or in development builds the one from `.env.local`.
 * The `__DEV__` branch is removed from release bundles, so a developer's key
 * cannot end up inside a shipped APK.
 */
export async function getApiKey(): Promise<string | null> {
  const saved = await getSavedApiKey();
  if (saved) return saved;
  if (__DEV__) return process.env.EXPO_PUBLIC_GEMINI_API_KEY || null;
  return null;
}
