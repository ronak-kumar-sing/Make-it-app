import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import { useContext, type ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppContext, AppProvider } from '../src/context/AppContext';
import AddTaskScreen from '../src/screens/AddTaskScreen';
import HomeScreen from '../src/screens/HomeScreen';
import TimerScreen from '../src/screens/TimerScreen';

jest.mock('../src/services/reminders', () => ({ plannedReminders: () => [], syncReminders: jest.fn(async () => {}) }));
jest.mock('../src/services/notifications', () => ({
  scheduleTimerAlert: jest.fn(async () => {}),
  cancelTimerAlert: jest.fn(async () => {}),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
const mockGoBack = jest.fn();
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: mockGoBack, navigate: mockNavigate }),
}));

const savedTask = {
  id: '1',
  title: 'Saved yesterday',
  dueDate: '2026-03-10T00:00:00.000Z',
  createdAt: '2026-03-01T00:00:00.000Z',
  completed: false,
  archived: false,
};

const wrapper = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
    <AppProvider>{children}</AppProvider>
  </SafeAreaProvider>
);

const savedTasks = async () => JSON.parse((await AsyncStorage.getItem('tasks'))!) as { title: string }[];

beforeEach(async () => {
  await AsyncStorage.clear();
  await AsyncStorage.setItem('tasks', JSON.stringify([savedTask]));
});

it('loads saved data before saving anything', async () => {
  const { result } = renderHook(() => useContext(AppContext), { wrapper });
  await waitFor(() => expect(result.current?.tasks).toHaveLength(1));
  expect(await savedTasks()).toHaveLength(1);
});

it('records one study session for one timer run', async () => {
  const { result } = renderHook(() => useContext(AppContext), { wrapper });
  await waitFor(() => expect(result.current).not.toBeNull());
  const focus = { sessionId: 'focus-1', minutes: 25, endedAt: Date.now(), taskId: '1' };

  act(() => result.current.recordStudySession(focus));
  act(() => result.current.recordStudySession(focus));

  expect(result.current.stats.sessionsCompleted).toBe(1);
  expect(result.current.stats.todayStudyTime).toBe(25);
  expect(result.current.stats.weeklyStudyTime).toBe(25);
});

it('saves a new task and closes the form', async () => {
  render(<AddTaskScreen />, { wrapper });

  fireEvent.changeText(await screen.findByPlaceholderText('Enter task title'), 'Revise graphs');
  fireEvent.press(screen.getByText('Create Task'));

  await waitFor(async () => expect((await savedTasks()).map((t) => t.title)).toContain('Revise graphs'));
  expect(mockGoBack).toHaveBeenCalled();
});

it('lets you pick a task and start the focus timer', async () => {
  render(<TimerScreen />, { wrapper });

  fireEvent.press(await screen.findByText('Select a task'));
  fireEvent.press(screen.getByText('Saved yesterday'));
  expect(screen.getByText('Change task')).toBeTruthy();

  fireEvent.press(screen.getByLabelText('Start timer'));
  expect(screen.getByLabelText('Pause timer')).toBeTruthy();
});

it.each(['Exams', 'Resources', 'Achievements'])('can open the %s screen from the dashboard', async (name) => {
  render(<HomeScreen />, { wrapper });

  fireEvent.press(await screen.findByText(name));
  expect(mockNavigate).toHaveBeenCalledWith(name);
});
