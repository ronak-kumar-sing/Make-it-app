import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNELS = { tasks: 'Tasks', exams: 'Exams', timer: 'Timer' };

/** Call once at startup: foreground behaviour and Android channels. */
export async function setUpNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Promise.all(
      Object.entries(CHANNELS).map(([id, name]) =>
        Notifications.setNotificationChannelAsync(id, { name, importance: Notifications.AndroidImportance.HIGH }),
      ),
    );
  }
}

/** Asks only when something needs scheduling and the system still allows asking. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

const TIMER_ID = 'timer:done';

/**
 * The end of a timer run is handed to the operating system, so it arrives even
 * if the app is in the background or closed.
 */
export async function scheduleTimerAlert(at: Date, title: string, body: string): Promise<void> {
  if (!(await ensureNotificationPermission())) return;
  await cancelTimerAlert();
  await Notifications.scheduleNotificationAsync({
    identifier: TIMER_ID,
    content: { title, body, sound: true },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'timer' },
  });
}

export async function cancelTimerAlert(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(TIMER_ID);
}
