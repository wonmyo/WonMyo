import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Linking, Platform, Vibration } from 'react-native';

// The notification at the end of a rest, docs/design/workout-session.md §5.4.

const ALERT = 'rest-over';
const CHANNEL = 'rest';

/** `inexact`: allowed, but Android may deliver it too late. */
export type AlertPermission = 'granted' | 'inexact' | 'undetermined' | 'denied';

export interface RestAlert {
  title: string;
  body: string;
  /** Name of the kind of notification in the Android settings. */
  channelName: string;
  at: number;
}

// While the app is open it shows the end of the rest itself.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function readAlertPermission(): Promise<AlertPermission> {
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (!granted) return canAskAgain ? 'undetermined' : 'denied';
  const exact = await Notifications.getExactAlarmPermissionsAsync();
  return exact.granted ? 'granted' : 'inexact';
}

/** Asks for what is missing, in the system settings if the app may not ask itself. */
export async function requestAlertPermission(channelName: string): Promise<void> {
  const permission = await readAlertPermission();
  if (permission === 'denied') {
    await Linking.openSettings();
  } else if (permission === 'inexact') {
    await Notifications.requestExactAlarmPermissionsAsync();
  } else if (permission === 'undetermined') {
    // Android 13 and later show the question only if there is a channel.
    await prepareChannel(channelName);
    await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    });
  }
}

// One after the other, so that a cancelled alert cannot come back.
let last: Promise<void> = Promise.resolve();
function inOrder(task: () => Promise<void>): Promise<void> {
  // The timer in the app works without the alert, so a failure is no error.
  last = last.then(task).catch(() => {});
  return last;
}

/** Schedules the alert in place of the one before: there is never more than one. */
export function scheduleRestAlert({ title, body, channelName, at }: RestAlert): Promise<void> {
  return inOrder(async () => {
    await removeAlert();
    await prepareChannel(channelName);
    if (at <= Date.now()) return;
    await Notifications.scheduleNotificationAsync({
      identifier: ALERT,
      content: { title, body, sound: 'default', interruptionLevel: 'timeSensitive' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: CHANNEL,
      },
    });
  });
}

/** Cancels the alert, or removes it if it was already delivered. */
export function cancelRestAlert(): Promise<void> {
  return inOrder(removeAlert);
}

async function removeAlert() {
  await Notifications.cancelScheduledNotificationAsync(ALERT);
  await Notifications.dismissNotificationAsync(ALERT);
}

async function prepareChannel(name: string) {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name,
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 400, 200, 400],
  });
}

/** Returns a function that stops listening. */
export function onRestAlertTapped(listener: () => void): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener(({ notification }) => {
    if (notification.request.identifier === ALERT) listener();
  });
  return () => subscription.remove();
}

/** Two short vibrations. iOS decides the length itself and takes only the pause. */
export function vibrate(): void {
  Vibration.vibrate(Platform.OS === 'ios' ? [0, 600] : [0, 400, 200, 400]);
}
