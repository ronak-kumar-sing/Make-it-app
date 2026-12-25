import { subMinutes } from 'date-fns';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { examDay, taskDueAt } from '../state/dates';
import type { Exam, Settings, Task } from '../state/types';
import { ensureNotificationPermission } from './notifications';

export interface Reminder {
  id: string;
  title: string;
  body: string;
  at: Date;
  channelId: 'tasks' | 'exams';
}

/** iOS keeps at most 64 pending notifications; leave room for the timer. */
const MAX_REMINDERS = 60;
const EXAM_HOUR = 5;

/** Every reminder that should be pending, worked out from the current data. */
export function plannedReminders(
  tasks: Task[],
  exams: Exam[],
  settings: Pick<Settings, 'notifications' | 'taskReminderMinutes'>,
  now: Date = new Date(),
): Reminder[] {
  if (!settings.notifications) return [];
  const reminders: Reminder[] = [];

  for (const task of tasks) {
    const due = task.completed || task.archived ? null : taskDueAt(task);
    if (!due) continue;
    const minutes = settings.taskReminderMinutes;
    if (minutes > 0) {
      reminders.push({
        id: `task:${task.id}:soon`,
        title: `Reminder: ${task.title}`,
        body: `Task due in ${minutes} minutes`,
        at: subMinutes(due, minutes),
        channelId: 'tasks',
      });
    }
    reminders.push({
      id: `task:${task.id}:due`,
      title: 'Task due',
      body: `${task.title} is due now`,
      at: due,
      channelId: 'tasks',
    });
  }

  for (const exam of exams) {
    if (exam.completed || !exam.date) continue;
    const at = examDay(exam);
    at.setHours(EXAM_HOUR, 0, 0, 0);
    reminders.push({
      id: `exam:${exam.id}`,
      title: 'Exam today',
      body: `${exam.title} exam is today`,
      at,
      channelId: 'exams',
    });
  }

  return reminders
    .filter((r) => r.at > now)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_REMINDERS);
}

async function replaceReminders(reminders: Reminder[]): Promise<void> {
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    pending
      .filter((n) => /^(task|exam):/.test(n.identifier))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  if (reminders.length === 0 || !(await ensureNotificationPermission())) return;
  for (const { id, title, body, at, channelId } of reminders) {
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title, body, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId },
    });
  }
}

// Runs one sync at a time, so a quick second edit cannot interleave with the first.
let queue: Promise<void> = Promise.resolve();

export function syncReminders(reminders: Reminder[]): Promise<void> {
  if (Platform.OS === 'web') return queue;
  queue = queue
    .then(() => replaceReminders(reminders))
    .catch((error) => console.warn('Could not schedule reminders', error));
  return queue;
}
