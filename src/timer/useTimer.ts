import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cancelTimerAlert, scheduleTimerAlert } from '../services/notifications';
import type { Settings } from '../state/types';
import * as timer from './timer';

const STORAGE_KEY = 'timerState';

interface Options {
  settings: Settings;
  onFocusFinished: (focus: timer.FinishedFocus) => void;
}

export function useTimer({ settings, onFocusFinished }: Options) {
  const [state, setState] = useState<timer.TimerState | null>(null);
  const [now, setNow] = useState(Date.now());
  // The newest state, readable synchronously so one run cannot be finished twice.
  const latest = useRef(timer.idleTimer);

  const commit = useCallback((next: timer.TimerState) => {
    latest.current = next;
    setState(next);
    setNow(Date.now());
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch((e) => console.warn('Could not save timer', e));
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      latest.current = timer.parseTimer(raw);
      setState(latest.current);
    });
  }, []);

  const running = state !== null && timer.isRunning(state);
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      setNow(Date.now());
      const done = timer.finishIfDue(latest.current, settings, Date.now());
      if (!done) return;
      commit(done.state);
      if (done.focus) onFocusFinished(done.focus);
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [running, settings, commit, onFocusFinished]);

  const current = state ?? timer.idleTimer;

  return {
    state: current,
    ready: state !== null,
    running,
    secondsLeft: Math.ceil(timer.remainingMs(current, settings, now) / 1000),
    toggle() {
      if (running) {
        commit(timer.pause(latest.current, Date.now()));
        void cancelTimerAlert();
        return;
      }
      const next = timer.start(latest.current, settings, Date.now());
      commit(next);
      const focus = next.mode === 'pomodoro';
      void scheduleTimerAlert(
        new Date(next.endsAt!),
        focus ? 'Focus session complete' : 'Break over',
        focus ? 'Great work. Time for a break.' : 'Ready to focus again?',
      );
    },
    reset(mode?: timer.TimerMode) {
      commit(timer.reset(latest.current, mode));
      void cancelTimerAlert();
    },
    selectTask(taskId: string | null) {
      commit({ ...latest.current, taskId });
    },
  };
}
