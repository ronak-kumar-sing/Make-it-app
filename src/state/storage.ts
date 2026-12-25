import AsyncStorage from '@react-native-async-storage/async-storage';
import { withDefaults } from './defaults';
import type { AppData } from './types';

/** One AsyncStorage key per slice, the same keys earlier versions wrote. */
const KEYS = [
  'tasks',
  'streaks',
  'settings',
  'stats',
  'subjects',
  'resources',
  'exams',
  'achievements',
  'lastBackup',
] as const satisfies readonly (keyof AppData)[];

export async function loadData(): Promise<AppData> {
  const entries = await AsyncStorage.multiGet(KEYS);
  const partial: Record<string, unknown> = {};
  for (const [key, raw] of entries) {
    if (raw === null) continue;
    try {
      partial[key] = JSON.parse(raw);
    } catch (error) {
      console.warn(`Ignoring unreadable saved "${key}"`, error);
    }
  }
  return withDefaults(partial as Partial<AppData>);
}

export async function saveData(data: AppData): Promise<void> {
  await AsyncStorage.multiSet(KEYS.map((key) => [key, JSON.stringify(data[key])]));
}
