import { dayKey, isExamPast, taskDueAt } from '../src/state/dates';
import { initialData } from '../src/state/defaults';
import { reducer } from '../src/state/reducer';
import { activeStreak } from '../src/state/selectors';
import type { AppData, Task } from '../src/state/types';

const task = (over: Partial<Task> = {}): Task => ({
  id: 't1',
  title: 'Read chapter 4',
  dueDate: '2026-03-10T04:30:00.000Z',
  createdAt: '2026-03-01T04:30:00.000Z',
  completed: false,
  archived: false,
  ...over,
});

const session = (id: string, timestamp: string, data: AppData = initialData) =>
  reducer(data, { type: 'RECORD_SESSION', session: { id, timestamp, duration: 25, taskId: 't1' } });

describe('study sessions', () => {
  it('counts a session once even when it is reported twice', () => {
    const start = { ...initialData, tasks: [task()] };
    const once = session('focus-1', '2026-03-10T10:00:00.000Z', start);
    const twice = session('focus-1', '2026-03-10T10:00:00.000Z', once);

    expect(twice.stats.sessionsCompleted).toBe(1);
    expect(twice.stats.totalStudyTime).toBe(25);
    expect(twice.streaks.studyDays['2026-03-10']).toBe(25);
    expect(twice.tasks[0].progress).toBe(20);
  });

  it('extends the streak on consecutive days and restarts it after a gap', () => {
    const first = session('a', '2026-03-10T10:00:00.000Z');
    const second = session('b', '2026-03-11T10:00:00.000Z', first);
    const afterGap = session('c', '2026-03-14T10:00:00.000Z', second);

    expect(second.streaks.current).toBe(2);
    expect(afterGap.streaks.current).toBe(1);
    expect(afterGap.streaks.longest).toBe(2);
  });

  it('stops showing a streak after a missed day', () => {
    const streaks = { ...initialData.streaks, current: 5, lastStudyDate: '2026-03-10' };

    expect(activeStreak(streaks, new Date(2026, 2, 11, 9))).toBe(5);
    expect(activeStreak(streaks, new Date(2026, 2, 12, 9))).toBe(0);
  });
});

describe('tasks', () => {
  const now = new Date('2026-03-10T10:00:00.000Z');

  it('counts completion once, however the task was completed', () => {
    const start = { ...initialData, tasks: [task()] };
    const done = reducer(start, { type: 'UPDATE_TASK', id: 't1', updates: { completed: true }, now });
    const again = reducer(done, { type: 'UPDATE_TASK', id: 't1', updates: { completed: true }, now });
    const undone = reducer(again, { type: 'UPDATE_TASK', id: 't1', updates: { completed: false }, now });

    expect(again.stats.tasksCompleted).toBe(1);
    expect(again.tasks[0].completedAt).toBe(now.toISOString());
    expect(undone.stats.tasksCompleted).toBe(0);
    expect(undone.tasks[0].completedAt).toBeUndefined();
  });

  it('is due at the chosen time of day', () => {
    expect(taskDueAt(task({ dueTime: '18:45' }))).toEqual(new Date(2026, 2, 10, 18, 45));
    expect(taskDueAt(task())).toEqual(new Date(2026, 2, 10, 9, 0));
  });
});

describe('dates in India time', () => {
  it('keeps an exam upcoming for the whole of its day', () => {
    expect(isExamPast({ date: '2026-03-10' }, new Date(2026, 2, 10, 23, 0))).toBe(false);
    expect(isExamPast({ date: '2026-03-10' }, new Date(2026, 2, 11, 0, 1))).toBe(true);
  });

  it('uses the local day just after midnight', () => {
    // 00:30 in India is still the previous day in UTC.
    expect(dayKey(new Date('2026-03-09T19:00:00.000Z'))).toBe('2026-03-10');
  });
});
