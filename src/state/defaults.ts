import type { AppData } from './types';

export const initialData: AppData = {
  tasks: [],
  streaks: { current: 0, longest: 0, lastStudyDate: null, studyDays: {} },
  settings: {
    pomodoroLength: 25,
    shortBreakLength: 5,
    longBreakLength: 15,
    longBreakInterval: 4,
    dailyGoalMinutes: 120,
    weeklyTaskGoal: 15,
    notifications: true,
    taskReminderMinutes: 5,
    autoArchive: false,
    archiveDays: 30,
    taskRetentionWeeks: 12,
    enabledFilters: {
      today: true,
      upcoming: true,
      overdue: true,
      ongoing: true,
      thisWeek: true,
      priority: true,
      completed: true,
      archived: false,
    },
    prioritizeOverdue: true,
  },
  stats: {
    totalStudyTime: 0,
    tasksCompleted: 0,
    tasksCreated: 0,
    sessionsCompleted: 0,
    subjectDistribution: {},
    productivityByHour: {},
    recentSessions: [],
  },
  subjects: [
    { id: '1', name: 'Math', color: '#FF5252' },
    { id: '2', name: 'Science', color: '#4CAF50' },
    { id: '3', name: 'History', color: '#FFC107' },
    { id: '4', name: 'English', color: '#2196F3' },
    { id: '5', name: 'Computer Science', color: '#9C27B0' },
    { id: '6', name: 'Other', color: '#607D8B' },
  ],
  resources: [],
  exams: [],
  achievements: { unlocked: [], progress: {} },
  lastBackup: null,
};

/** Fills in fields that older saved data (or a backup file) may be missing. */
export function withDefaults(partial: Partial<AppData>): AppData {
  const d = initialData;
  return {
    tasks: partial.tasks ?? d.tasks,
    streaks: { ...d.streaks, ...partial.streaks },
    settings: {
      ...d.settings,
      ...partial.settings,
      enabledFilters: { ...d.settings.enabledFilters, ...partial.settings?.enabledFilters },
    },
    stats: { ...d.stats, ...partial.stats },
    subjects: partial.subjects ?? d.subjects,
    resources: partial.resources ?? d.resources,
    exams: partial.exams ?? d.exams,
    achievements: { ...d.achievements, ...partial.achievements },
    lastBackup: partial.lastBackup ?? d.lastBackup,
  };
}
