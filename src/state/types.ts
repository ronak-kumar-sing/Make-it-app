export type Priority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description?: string;
  /** ISO timestamp. Only the calendar day matters; see `dueTime`. */
  dueDate: string;
  /** Optional local time, "HH:mm". */
  dueTime?: string;
  createdAt: string;
  completed: boolean;
  completedAt?: string;
  archived: boolean;
  subject?: string;
  priority?: Priority;
  progress?: number;
  lastModified?: string;
}

export interface Exam {
  id: string;
  title: string;
  description?: string;
  subject?: string;
  /** Local calendar day, "yyyy-MM-dd". */
  date: string;
  time?: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  completed: boolean;
  createdAt: string;
}

export interface Resource {
  id: string;
  title: string;
  description?: string;
  subject?: string;
  type?: 'note' | 'document' | 'link';
  content?: string;
  uri?: string;
  url?: string;
  imageUrl?: string;
  aiGenerated?: boolean;
  createdAt: string;
}

export interface Subject {
  id: string;
  name: string;
  color: string;
}

export interface TaskFilters {
  today: boolean;
  upcoming: boolean;
  overdue: boolean;
  ongoing: boolean;
  thisWeek: boolean;
  priority: boolean;
  completed: boolean;
  archived: boolean;
}

export interface Settings {
  pomodoroLength: number;
  shortBreakLength: number;
  longBreakLength: number;
  longBreakInterval: number;
  dailyGoalMinutes: number;
  weeklyTaskGoal: number;
  notifications: boolean;
  taskReminderMinutes: number;
  autoArchive: boolean;
  archiveDays: number;
  taskRetentionWeeks: number;
  enabledFilters: TaskFilters;
  prioritizeOverdue: boolean;
}

export interface Streaks {
  current: number;
  longest: number;
  /** "yyyy-MM-dd" of the last day with a focus session. */
  lastStudyDate: string | null;
  /** Minutes studied per local day. */
  studyDays: Record<string, number>;
}

export interface StudySession {
  id: string;
  timestamp: string;
  duration: number;
  subject?: string;
  taskId?: string;
}

export interface Stats {
  totalStudyTime: number;
  tasksCompleted: number;
  tasksCreated: number;
  sessionsCompleted: number;
  subjectDistribution: Record<string, number>;
  productivityByHour: Record<string, number>;
  recentSessions: StudySession[];
}

export interface Achievements {
  unlocked: string[];
  progress: Record<string, number>;
}

export interface AppData {
  tasks: Task[];
  streaks: Streaks;
  settings: Settings;
  stats: Stats;
  subjects: Subject[];
  resources: Resource[];
  exams: Exam[];
  achievements: Achievements;
  lastBackup: string | null;
}
