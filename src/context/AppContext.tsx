import React, { createContext, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { pickTextFile, shareTextFile } from '../services/files';
import { plannedReminders, syncReminders } from '../services/reminders';
import { achievementTitle } from '../state/achievements';
import { buildBackup, parseBackup } from '../state/backup';
import { dayKey } from '../state/dates';
import { initialData } from '../state/defaults';
import { reducer } from '../state/reducer';
import { activeStreak, minutesOn, tasksCompletedThisWeek, weekMinutesByDay } from '../state/selectors';
import { loadData, saveData } from '../state/storage';
import type { AppData, Exam, Resource, Settings, Stats, Subject, Task } from '../state/types';

export interface FocusRecord {
  sessionId: string;
  minutes: number;
  endedAt: number;
  taskId: string | null;
}

export interface DerivedStats extends Stats {
  todayStudyTime: number;
  weeklyStudyTime: number;
  weeklyStudyByDay: number[];
  weeklyTasksCompleted: number;
}

type NewTask = Omit<Task, 'id' | 'createdAt' | 'completed' | 'archived'>;
type NewExam = Omit<Exam, 'id' | 'createdAt' | 'completed'>;

export interface AppContextType extends Omit<AppData, 'stats'> {
  stats: DerivedStats;
  addTask: (task: NewTask) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTaskCompletion: (id: string) => void;
  recordStudySession: (focus: FocusRecord) => void;
  addExam: (exam: NewExam) => void;
  updateExam: (id: string, updates: Partial<Exam>) => void;
  deleteExam: (id: string) => void;
  addResource: (resource: Omit<Resource, 'id' | 'createdAt'>) => void;
  updateResource: (id: string, updates: Partial<Resource>) => void;
  deleteResource: (id: string) => void;
  addSubject: (subject: Omit<Subject, 'id'>) => void;
  updateSubject: (id: string, updates: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;
  updateSettings: (updates: Partial<Settings>) => void;
  archiveOldTasks: (days: number) => number;
  exportData: () => Promise<boolean>;
  importData: () => Promise<boolean>;
  resetData: () => void;
}

export const AppContext = createContext<AppContextType>({} as AppContextType);

let lastId = 0;
/** Time based, and still unique when two items are made in the same millisecond. */
function newId(): string {
  lastId = Math.max(Date.now(), lastId + 1);
  return String(lastId);
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, dispatch] = useReducer(reducer, initialData);
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const seenBadges = useRef<Set<string> | null>(null);

  // Load once. Nothing renders or saves until this is done, so the empty
  // starting state can never overwrite what is on disk.
  useEffect(() => {
    loadData()
      .then((saved) => {
        seenBadges.current = new Set(saved.achievements.unlocked);
        dispatch({ type: 'LOAD', data: saved });
        if (saved.settings.autoArchive) {
          dispatch({ type: 'ARCHIVE_TASKS', days: saved.settings.archiveDays, now: new Date() });
        }
        setHydrated(true);
      })
      .catch((error) => {
        console.error('Could not load saved data', error);
        Alert.alert('Could not load your data', 'Please close the app and open it again.');
      });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveData(data).catch((error) => console.error('Could not save data', error));
  }, [data, hydrated]);

  // "Today" and the streak depend on the date, so refresh them on resume.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      setNow(new Date());
      if (data.settings.autoArchive) {
        dispatch({ type: 'ARCHIVE_TASKS', days: data.settings.archiveDays, now: new Date() });
      }
    });
    return () => subscription.remove();
  }, [data.settings.autoArchive, data.settings.archiveDays]);

  const { tasks, exams } = data;
  const { notifications, taskReminderMinutes } = data.settings;
  useEffect(() => {
    if (!hydrated) return;
    void syncReminders(plannedReminders(tasks, exams, { notifications, taskReminderMinutes }));
  }, [hydrated, tasks, exams, notifications, taskReminderMinutes]);

  useEffect(() => {
    const seen = seenBadges.current;
    if (!hydrated || !seen) return;
    const fresh = data.achievements.unlocked.filter((id) => !seen.has(id));
    if (fresh.length === 0) return;
    fresh.forEach((id) => seen.add(id));
    Alert.alert('Achievement unlocked! 🏆', fresh.map(achievementTitle).join(', '));
  }, [data.achievements.unlocked, hydrated]);

  const addTask = useCallback((task: NewTask) => {
    dispatch({
      type: 'ADD_TASK',
      task: { ...task, id: newId(), createdAt: new Date().toISOString(), completed: false, archived: false },
    });
  }, []);

  const updateTask = useCallback((id: string, updates: Partial<Task>) => {
    dispatch({ type: 'UPDATE_TASK', id, updates, now: new Date() });
  }, []);

  const toggleTaskCompletion = useCallback(
    (id: string) => {
      const task = data.tasks.find((t) => t.id === id);
      if (task) updateTask(id, { completed: !task.completed });
    },
    [data.tasks, updateTask],
  );

  const recordStudySession = useCallback(
    (focus: FocusRecord) => {
      setNow(new Date());
      dispatch({
        type: 'RECORD_SESSION',
        session: {
          id: focus.sessionId,
          timestamp: new Date(focus.endedAt).toISOString(),
          duration: focus.minutes,
          taskId: focus.taskId ?? undefined,
          subject: data.tasks.find((t) => t.id === focus.taskId)?.subject || undefined,
        },
      });
    },
    [data.tasks],
  );

  const archiveOldTasks = useCallback(
    (days: number) => {
      const action = { type: 'ARCHIVE_TASKS' as const, days, now: new Date() };
      const archived = (list: Task[]) => list.filter((t) => t.archived).length;
      const count = Math.max(0, archived(reducer(data, action).tasks) - archived(data.tasks));
      dispatch(action);
      return count;
    },
    [data],
  );

  const exportData = useCallback(async () => {
    try {
      const at = new Date();
      await shareTextFile(`make-it-backup-${dayKey(at)}.json`, buildBackup(data, at));
      dispatch({ type: 'SET_LAST_BACKUP', at: at.toISOString() });
      return true;
    } catch (error) {
      console.error('Export failed', error);
      Alert.alert('Export failed', 'Your data could not be exported.');
      return false;
    }
  }, [data]);

  const importData = useCallback(async () => {
    try {
      const text = await pickTextFile();
      if (text === null) return false;
      const restored = parseBackup(text);
      seenBadges.current = new Set(restored.achievements.unlocked);
      dispatch({ type: 'LOAD', data: restored });
      return true;
    } catch (error) {
      Alert.alert('Import failed', error instanceof Error ? error.message : 'That file could not be read.');
      return false;
    }
  }, []);

  const resetData = useCallback(() => {
    seenBadges.current = new Set();
    dispatch({ type: 'RESET' });
  }, []);

  const value = useMemo<AppContextType>(() => {
    const weeklyStudyByDay = weekMinutesByDay(data.streaks, now);
    return {
      ...data,
      streaks: { ...data.streaks, current: activeStreak(data.streaks, now) },
      stats: {
        ...data.stats,
        todayStudyTime: minutesOn(data.streaks, now),
        weeklyStudyByDay,
        weeklyStudyTime: weeklyStudyByDay.reduce((sum, minutes) => sum + minutes, 0),
        weeklyTasksCompleted: tasksCompletedThisWeek(data.tasks, now),
      },
      addTask,
      updateTask,
      toggleTaskCompletion,
      recordStudySession,
      archiveOldTasks,
      exportData,
      importData,
      resetData,
      deleteTask: (id) => dispatch({ type: 'DELETE_TASK', id }),
      addExam: (exam) =>
        dispatch({
          type: 'ADD_EXAM',
          exam: { ...exam, id: newId(), createdAt: new Date().toISOString(), completed: false },
        }),
      updateExam: (id, updates) => dispatch({ type: 'UPDATE_EXAM', id, updates }),
      deleteExam: (id) => dispatch({ type: 'DELETE_EXAM', id }),
      addResource: (resource) =>
        dispatch({
          type: 'ADD_RESOURCE',
          resource: { ...resource, id: newId(), createdAt: new Date().toISOString() },
        }),
      updateResource: (id, updates) => dispatch({ type: 'UPDATE_RESOURCE', id, updates }),
      deleteResource: (id) => dispatch({ type: 'DELETE_RESOURCE', id }),
      addSubject: (subject) => dispatch({ type: 'ADD_SUBJECT', subject: { ...subject, id: newId() } }),
      updateSubject: (id, updates) => dispatch({ type: 'UPDATE_SUBJECT', id, updates }),
      deleteSubject: (id) => dispatch({ type: 'DELETE_SUBJECT', id }),
      updateSettings: (updates) => dispatch({ type: 'UPDATE_SETTINGS', updates }),
    };
  }, [data, now, addTask, updateTask, toggleTaskCompletion, recordStudySession, archiveOldTasks, exportData, importData, resetData]);

  if (!hydrated) return null;
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
