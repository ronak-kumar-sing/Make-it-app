import { differenceInCalendarDays, parseISO, subDays, subWeeks } from 'date-fns';
import { withAchievements } from './achievements';
import { dayKey, taskDueAt } from './dates';
import { initialData } from './defaults';
import type { AppData, Exam, Resource, Settings, StudySession, Subject, Task } from './types';

export type Action =
  | { type: 'LOAD'; data: AppData }
  | { type: 'RESET' }
  | { type: 'ADD_TASK'; task: Task }
  | { type: 'UPDATE_TASK'; id: string; updates: Partial<Task>; now: Date }
  | { type: 'DELETE_TASK'; id: string }
  | { type: 'ARCHIVE_TASKS'; days: number; now: Date }
  | { type: 'RECORD_SESSION'; session: StudySession }
  | { type: 'ADD_EXAM'; exam: Exam }
  | { type: 'UPDATE_EXAM'; id: string; updates: Partial<Exam> }
  | { type: 'DELETE_EXAM'; id: string }
  | { type: 'ADD_RESOURCE'; resource: Resource }
  | { type: 'UPDATE_RESOURCE'; id: string; updates: Partial<Resource> }
  | { type: 'DELETE_RESOURCE'; id: string }
  | { type: 'ADD_SUBJECT'; subject: Subject }
  | { type: 'UPDATE_SUBJECT'; id: string; updates: Partial<Subject> }
  | { type: 'DELETE_SUBJECT'; id: string }
  | { type: 'UPDATE_SETTINGS'; updates: Partial<Settings> }
  | { type: 'SET_LAST_BACKUP'; at: string };

const patch = <T extends { id: string }>(items: T[], id: string, updates: Partial<T>): T[] =>
  items.map((item) => (item.id === id ? { ...item, ...updates } : item));

const without = <T extends { id: string }>(items: T[], id: string): T[] => items.filter((item) => item.id !== id);

/** Applies edits to one task and keeps the completed-task counter in step. */
function updateTask(data: AppData, id: string, updates: Partial<Task>, now: Date): AppData {
  const before = data.tasks.find((t) => t.id === id);
  if (!before) return data;

  const after: Task = { ...before, ...updates, lastModified: now.toISOString() };
  const change = Number(after.completed) - Number(before.completed);
  if (change === 1) {
    after.completedAt = now.toISOString();
    after.progress = 100;
  } else if (change === -1) {
    after.completedAt = undefined;
  }

  return {
    ...data,
    tasks: data.tasks.map((t) => (t.id === id ? after : t)),
    stats: { ...data.stats, tasksCompleted: Math.max(0, data.stats.tasksCompleted + change) },
  };
}

/**
 * A completed task is archived once it has been done for a day and is either
 * past due or older than `days`. Archived tasks are deleted after the
 * retention period.
 */
function archiveTasks(data: AppData, days: number, now: Date): AppData {
  const graceEnd = subDays(now, 1);
  const archiveBefore = subDays(now, days);
  const deleteBefore = subWeeks(now, data.settings.taskRetentionWeeks);

  let changed = false;
  const tasks: Task[] = [];
  for (const task of data.tasks) {
    const doneAt = task.completedAt ? parseISO(task.completedAt) : null;
    if (task.archived && (doneAt ?? parseISO(task.createdAt)) < deleteBefore) {
      changed = true;
      continue;
    }
    const due = taskDueAt(task);
    const ready = !task.archived && task.completed && doneAt !== null && doneAt < graceEnd;
    if (ready && (doneAt < archiveBefore || (due !== null && due <= now))) {
      changed = true;
      tasks.push({ ...task, archived: true });
    } else {
      tasks.push(task);
    }
  }
  return changed ? { ...data, tasks } : data;
}

function recordSession(data: AppData, session: StudySession): AppData {
  // The same timer run can be reported twice (tick and app resume). Count it once.
  if (data.stats.recentSessions.some((s) => s.id === session.id)) return data;

  const at = parseISO(session.timestamp);
  const today = dayKey(at);
  const { duration: minutes, subject, taskId } = session;
  const { streaks, stats } = data;

  const gap = streaks.lastStudyDate ? differenceInCalendarDays(at, parseISO(streaks.lastStudyDate)) : null;
  const current = gap === null || gap > 1 ? 1 : gap === 1 ? streaks.current + 1 : streaks.current;
  const add = (record: Record<string, number>, key: string | number) => ({
    ...record,
    [key]: (record[key] ?? 0) + minutes,
  });

  return {
    ...data,
    streaks: {
      current,
      longest: Math.max(streaks.longest, current),
      lastStudyDate: today,
      studyDays: add(streaks.studyDays, today),
    },
    stats: {
      ...stats,
      totalStudyTime: stats.totalStudyTime + minutes,
      sessionsCompleted: stats.sessionsCompleted + 1,
      subjectDistribution: subject ? add(stats.subjectDistribution, subject) : stats.subjectDistribution,
      productivityByHour: add(stats.productivityByHour, at.getHours()),
      recentSessions: [session, ...stats.recentSessions].slice(0, 30),
    },
    tasks: data.tasks.map((t) =>
      t.id === taskId && !t.completed
        ? { ...t, progress: Math.min(100, (t.progress ?? 0) + 20), lastModified: session.timestamp }
        : t,
    ),
  };
}

function apply(data: AppData, action: Action): AppData {
  switch (action.type) {
    case 'LOAD':
      return action.data;
    case 'RESET':
      return initialData;
    case 'ADD_TASK':
      return {
        ...data,
        tasks: [...data.tasks, action.task],
        stats: { ...data.stats, tasksCreated: data.stats.tasksCreated + 1 },
      };
    case 'UPDATE_TASK':
      return updateTask(data, action.id, action.updates, action.now);
    case 'DELETE_TASK':
      return { ...data, tasks: without(data.tasks, action.id) };
    case 'ARCHIVE_TASKS':
      return archiveTasks(data, action.days, action.now);
    case 'RECORD_SESSION':
      return recordSession(data, action.session);
    case 'ADD_EXAM':
      return { ...data, exams: [...data.exams, action.exam] };
    case 'UPDATE_EXAM':
      return { ...data, exams: patch(data.exams, action.id, action.updates) };
    case 'DELETE_EXAM':
      return { ...data, exams: without(data.exams, action.id) };
    case 'ADD_RESOURCE':
      return { ...data, resources: [...data.resources, action.resource] };
    case 'UPDATE_RESOURCE':
      return { ...data, resources: patch(data.resources, action.id, action.updates) };
    case 'DELETE_RESOURCE':
      return { ...data, resources: without(data.resources, action.id) };
    case 'ADD_SUBJECT':
      return { ...data, subjects: [...data.subjects, action.subject] };
    case 'UPDATE_SUBJECT':
      return { ...data, subjects: patch(data.subjects, action.id, action.updates) };
    case 'DELETE_SUBJECT':
      return { ...data, subjects: without(data.subjects, action.id) };
    case 'UPDATE_SETTINGS':
      return { ...data, settings: { ...data.settings, ...action.updates } };
    case 'SET_LAST_BACKUP':
      return { ...data, lastBackup: action.at };
  }
}

export function reducer(data: AppData, action: Action): AppData {
  const next = apply(data, action);
  return next === data || action.type === 'RESET' ? next : withAchievements(next);
}
