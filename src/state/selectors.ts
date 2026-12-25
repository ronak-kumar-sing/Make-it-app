import { addDays, differenceInCalendarDays, isSameWeek, parseISO, startOfWeek } from 'date-fns';
import { dayKey } from './dates';
import type { Streaks, Task } from './types';

/**
 * The streak stored on disk only changes when you study, so it has to be
 * checked against today: after a missed day it is over.
 */
export function activeStreak(streaks: Streaks, now: Date = new Date()): number {
  if (!streaks.lastStudyDate) return 0;
  const gap = differenceInCalendarDays(now, parseISO(streaks.lastStudyDate));
  return gap <= 1 ? streaks.current : 0;
}

export const minutesOn = (streaks: Streaks, day: Date): number => streaks.studyDays[dayKey(day)] ?? 0;

/** Minutes studied on each day of the current week, Sunday first. */
export function weekMinutesByDay(streaks: Streaks, now: Date = new Date()): number[] {
  const sunday = startOfWeek(now);
  return Array.from({ length: 7 }, (_, i) => minutesOn(streaks, addDays(sunday, i)));
}

export function tasksCompletedThisWeek(tasks: Task[], now: Date = new Date()): number {
  return tasks.filter((t) => t.completed && t.completedAt && isSameWeek(parseISO(t.completedAt), now)).length;
}
