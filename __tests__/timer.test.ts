import { initialData } from '../src/state/defaults';
import { finishIfDue, idleTimer, parseTimer, pause, remainingMs, start } from '../src/timer/timer';

const { settings } = initialData;
const minutes = (n: number) => n * 60_000;

it('keeps the remaining time across pause and resume', () => {
  const paused = pause(start(idleTimer, settings, 0), minutes(10));
  expect(remainingMs(paused, settings, minutes(99))).toBe(minutes(15));

  const resumed = start(paused, settings, minutes(100));
  expect(remainingMs(resumed, settings, minutes(101))).toBe(minutes(14));
  expect(resumed.sessionId).toBe(paused.sessionId);
});

it('reports a finished focus run and moves to a short break', () => {
  const running = start(idleTimer, settings, 0);
  expect(finishIfDue(running, settings, minutes(24))).toBeNull();

  // The app was closed and reopened an hour later.
  const done = finishIfDue(running, settings, minutes(60))!;
  expect(done.focus).toEqual({ sessionId: 'focus-0', minutes: 25, endedAt: minutes(25), taskId: null });
  expect(done.state.mode).toBe('shortBreak');
  expect(finishIfDue(done.state, settings, minutes(61))).toBeNull();
});

it('takes a long break after the fourth focus run', () => {
  const fourth = start({ ...idleTimer, completedInCycle: 3 }, settings, 0);
  const done = finishIfDue(fourth, settings, minutes(25))!;
  expect(done.state.mode).toBe('longBreak');
  expect(done.state.completedInCycle).toBe(0);
});

it('starts fresh when the saved timer is from an older version', () => {
  expect(parseTimer('{"timeLeft": 12, "isRunning": true}')).toEqual(idleTimer);
  expect(parseTimer('nonsense')).toEqual(idleTimer);
});
