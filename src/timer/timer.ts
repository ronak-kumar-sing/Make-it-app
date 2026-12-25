/**
 * The focus timer as plain functions. A running timer stores when it ends
 * instead of counting down, so it stays correct after the app sleeps.
 */
import type { Settings } from '../state/types';

export type TimerMode = 'pomodoro' | 'shortBreak' | 'longBreak';

export interface TimerState {
  mode: TimerMode;
  /** Set while running. */
  endsAt: number | null;
  /** Set while paused. Both are null when the timer has not started. */
  remainingMs: number | null;
  /** Identifies one focus run, so it can only be recorded once. */
  sessionId: string | null;
  /** Length of the current run, fixed when it starts. */
  durationMinutes: number | null;
  completedInCycle: number;
  taskId: string | null;
}

type Durations = Pick<Settings, 'pomodoroLength' | 'shortBreakLength' | 'longBreakLength' | 'longBreakInterval'>;

export const idleTimer: TimerState = {
  mode: 'pomodoro',
  endsAt: null,
  remainingMs: null,
  sessionId: null,
  durationMinutes: null,
  completedInCycle: 0,
  taskId: null,
};

export const modeMinutes = (mode: TimerMode, settings: Durations): number =>
  ({
    pomodoro: settings.pomodoroLength,
    shortBreak: settings.shortBreakLength,
    longBreak: settings.longBreakLength,
  })[mode];

export const isRunning = (state: TimerState): boolean => state.endsAt !== null;

export function remainingMs(state: TimerState, settings: Durations, now: number): number {
  if (state.endsAt !== null) return Math.max(0, state.endsAt - now);
  return state.remainingMs ?? modeMinutes(state.mode, settings) * 60_000;
}

export function start(state: TimerState, settings: Durations, now: number): TimerState {
  if (isRunning(state)) return state;
  return {
    ...state,
    endsAt: now + remainingMs(state, settings, now),
    remainingMs: null,
    sessionId: state.sessionId ?? `focus-${now}`,
    durationMinutes: state.durationMinutes ?? modeMinutes(state.mode, settings),
  };
}

export function pause(state: TimerState, now: number): TimerState {
  if (state.endsAt === null) return state;
  return { ...state, endsAt: null, remainingMs: Math.max(0, state.endsAt - now) };
}

/** Back to a full, stopped timer in the given mode. */
export function reset(state: TimerState, mode: TimerMode = state.mode): TimerState {
  return { ...idleTimer, mode, completedInCycle: state.completedInCycle, taskId: state.taskId };
}

export interface FinishedFocus {
  sessionId: string;
  minutes: number;
  endedAt: number;
  taskId: string | null;
}

/** If the running timer has ended, returns the next state and what was studied. */
export function finishIfDue(
  state: TimerState,
  settings: Durations,
  now: number,
): { state: TimerState; focus: FinishedFocus | null } | null {
  if (state.endsAt === null || now < state.endsAt) return null;
  if (state.mode !== 'pomodoro') return { state: reset(state, 'pomodoro'), focus: null };

  const completed = state.completedInCycle + 1;
  const longBreak = completed >= settings.longBreakInterval;
  return {
    state: { ...reset(state, longBreak ? 'longBreak' : 'shortBreak'), completedInCycle: longBreak ? 0 : completed },
    focus: {
      sessionId: state.sessionId ?? `focus-${state.endsAt}`,
      minutes: state.durationMinutes ?? settings.pomodoroLength,
      endedAt: state.endsAt,
      taskId: state.taskId,
    },
  };
}

/** Reads a saved timer, ignoring anything an older version wrote. */
export function parseTimer(raw: string | null): TimerState {
  try {
    const value = JSON.parse(raw ?? 'null');
    const known = value && ['pomodoro', 'shortBreak', 'longBreak'].includes(value.mode);
    if (known && 'endsAt' in value && 'completedInCycle' in value) return { ...idleTimer, ...value };
  } catch {
    // Unreadable: start fresh.
  }
  return idleTimer;
}
