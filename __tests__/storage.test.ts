import AsyncStorage from '@react-native-async-storage/async-storage';
import { buildBackup, parseBackup } from '../src/state/backup';
import { initialData } from '../src/state/defaults';
import { loadData, saveData } from '../src/state/storage';

const data = {
  ...initialData,
  tasks: [{ id: '1', title: 'Essay', dueDate: '2026-03-10T00:00:00.000Z', createdAt: '2026-03-01T00:00:00.000Z', completed: false, archived: false }],
};

beforeEach(() => AsyncStorage.clear());

describe('storage', () => {
  it('reads back what it saved', async () => {
    await saveData(data);
    expect(await loadData()).toEqual(data);
  });

  it('keeps the other data when one saved value is unreadable', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await saveData(data);
    await AsyncStorage.setItem('stats', '{not json');

    const loaded = await loadData();
    expect(loaded.tasks).toHaveLength(1);
    expect(loaded.stats).toEqual(initialData.stats);
  });

  it('fills in settings that older versions did not save', async () => {
    await AsyncStorage.setItem('settings', JSON.stringify({ pomodoroLength: 50 }));

    const { settings } = await loadData();
    expect(settings.pomodoroLength).toBe(50);
    expect(settings.longBreakInterval).toBe(4);
  });
});

describe('backup files', () => {
  it('restores everything that was exported', () => {
    expect(parseBackup(buildBackup(data))).toEqual(data);
  });

  it.each([
    ['not json', 'That file is not valid JSON.'],
    ['{"tasks": []}', 'That file is not a Make-it backup.'],
    [JSON.stringify({ app: 'make-it', version: 2, data: {} }), 'That backup was made by a different version of the app.'],
    [JSON.stringify({ app: 'make-it', version: 1, data: { tasks: [{ id: 1 }] } }), 'That backup is damaged or incomplete.'],
  ])('rejects %s', (file, message) => {
    expect(() => parseBackup(file)).toThrow(message);
  });
});
