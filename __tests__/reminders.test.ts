import * as Notifications from 'expo-notifications';
import { plannedReminders, syncReminders } from '../src/services/reminders';
import type { Task } from '../src/state/types';

jest.mock('expo-notifications', () => ({
  getAllScheduledNotificationsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));
jest.mock('../src/services/notifications', () => ({ ensureNotificationPermission: jest.fn(async () => true) }));

const settings = { notifications: true, taskReminderMinutes: 15 };
const task: Task = {
  id: '1',
  title: 'Lab report',
  dueDate: '2026-03-10T00:00:00.000Z',
  dueTime: '18:00',
  createdAt: '2026-03-01T00:00:00.000Z',
  completed: false,
  archived: false,
};
const exam = { id: '2', title: 'Physics', date: '2026-03-12', completed: false, createdAt: '' };
const now = new Date(2026, 2, 9, 12);

it('plans reminders around the due time and early on exam day', () => {
  const planned = plannedReminders([task], [exam], settings, now);
  expect(planned.map((r) => [r.id, r.at])).toEqual([
    ['task:1:soon', new Date(2026, 2, 10, 17, 45)],
    ['task:1:due', new Date(2026, 2, 10, 18, 0)],
    ['exam:2', new Date(2026, 2, 12, 5, 0)],
  ]);
});

it('plans nothing for finished tasks or when notifications are off', () => {
  expect(plannedReminders([{ ...task, completed: true }], [], settings, now)).toEqual([]);
  expect(plannedReminders([task], [exam], { ...settings, notifications: false }, now)).toEqual([]);
});

it('replaces task and exam reminders but leaves the timer alert alone', async () => {
  jest
    .mocked(Notifications.getAllScheduledNotificationsAsync)
    .mockResolvedValue([{ identifier: 'task:old:due' }, { identifier: 'timer:done' }] as never);

  await syncReminders(plannedReminders([task], [], settings, now));

  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('task:old:due');
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
});
