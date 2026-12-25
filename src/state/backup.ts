import { withDefaults } from './defaults';
import type { AppData } from './types';

const APP_ID = 'make-it';
const VERSION = 1;

/** The Gemini API key lives in secure storage, so it is never part of a backup. */
export function buildBackup(data: AppData, now: Date = new Date()): string {
  return JSON.stringify({ app: APP_ID, version: VERSION, exportedAt: now.toISOString(), data }, null, 2);
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hasIdAndText = (items: unknown, textField: string): boolean =>
  Array.isArray(items) &&
  items.every((i) => isObject(i) && typeof i.id === 'string' && typeof i[textField] === 'string');

/** Reads a backup file. Throws with a message that can be shown to the user. */
export function parseBackup(text: string): AppData {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  if (!isObject(file) || file.app !== APP_ID || !isObject(file.data)) {
    throw new Error('That file is not a Make-it backup.');
  }
  if (file.version !== VERSION) {
    throw new Error('That backup was made by a different version of the app.');
  }
  const { data } = file;
  const lists: [keyof AppData, string][] = [
    ['tasks', 'title'],
    ['exams', 'title'],
    ['resources', 'title'],
    ['subjects', 'name'],
  ];
  const broken = lists.some(([key, field]) => !hasIdAndText(data[key], field));
  if (broken || !isObject(data.settings) || !isObject(data.stats) || !isObject(data.streaks)) {
    throw new Error('That backup is damaged or incomplete.');
  }
  return withDefaults(data as Partial<AppData>);
}
