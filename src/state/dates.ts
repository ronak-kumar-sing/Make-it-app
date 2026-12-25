import { endOfDay, format, isValid, parseISO } from 'date-fns';
import type { Exam, Task } from './types';

/** Local calendar day as "yyyy-MM-dd". */
export const dayKey = (date: Date): string => format(date, 'yyyy-MM-dd');

/** Applies a local "HH:mm" time to a day. */
function atTime(day: Date, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const result = new Date(day);
  result.setHours(hours || 0, minutes || 0, 0, 0);
  return result;
}

/** When a task is due: its day at `dueTime`, or 9:00 if no time was picked. */
export function taskDueAt(task: Pick<Task, 'dueDate' | 'dueTime'>): Date | null {
  if (!task.dueDate) return null;
  const day = parseISO(task.dueDate);
  return isValid(day) ? atTime(day, task.dueTime || '09:00') : null;
}

/**
 * The day of an exam in local time. `parseISO` reads "2026-12-25" as local
 * midnight; `new Date()` would read it as UTC midnight.
 */
export const examDay = (exam: Pick<Exam, 'date'>): Date => parseISO(exam.date);

/** An exam stays "upcoming" until the end of its day. */
export function isExamPast(exam: Pick<Exam, 'date'>, now: Date = new Date()): boolean {
  return endOfDay(examDay(exam)) < now;
}
