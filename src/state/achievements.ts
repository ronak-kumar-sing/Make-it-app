import type { AppData } from './types';

export const ACHIEVEMENT_GOALS = {
  streak_3: { metric: 'streak', threshold: 3 },
  streak_7: { metric: 'streak', threshold: 7 },
  streak_14: { metric: 'streak', threshold: 14 },
  streak_30: { metric: 'streak', threshold: 30 },
  study_time_10h: { metric: 'studyMinutes', threshold: 600 },
  study_time_50h: { metric: 'studyMinutes', threshold: 3000 },
  tasks_completed_50: { metric: 'tasks', threshold: 50 },
  tasks_completed_100: { metric: 'tasks', threshold: 100 },
  sessions_completed_20: { metric: 'sessions', threshold: 20 },
  sessions_completed_50: { metric: 'sessions', threshold: 50 },
} as const;

export type AchievementId = keyof typeof ACHIEVEMENT_GOALS;

/**
 * Recomputes progress from the data itself. Unlocked badges are never removed,
 * for example when a streak ends.
 */
export function withAchievements(data: AppData): AppData {
  const metrics = {
    streak: data.streaks.current,
    studyMinutes: data.stats.totalStudyTime,
    tasks: data.stats.tasksCompleted,
    sessions: data.stats.sessionsCompleted,
  };
  const unlocked = new Set(data.achievements.unlocked);
  const progress: Record<string, number> = {};
  for (const [id, goal] of Object.entries(ACHIEVEMENT_GOALS)) {
    progress[id] = metrics[goal.metric];
    if (progress[id] >= goal.threshold) unlocked.add(id);
  }
  return { ...data, achievements: { unlocked: [...unlocked], progress } };
}

export const achievementTitle = (id: string): string =>
  id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
