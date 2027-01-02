// Stands in for `@/platform/rest-alert` in tests, where no system can show a
// notification.
import type { AlertPermission, RestAlert } from '@/platform/rest-alert';

export const fake = {
  permission: 'granted' as AlertPermission,
  /** What the user answers when asked. */
  answer: 'granted' as AlertPermission,
  scheduled: null as RestAlert | null,
  vibrations: 0,
  tap: () => {},
};

export const readAlertPermission = async () => fake.permission;
export const requestAlertPermission = async () => {
  fake.permission = fake.answer;
};
export const scheduleRestAlert = async (alert: RestAlert) => {
  fake.scheduled = alert;
};
export const cancelRestAlert = async () => {
  fake.scheduled = null;
};
export const onRestAlertTapped = (listener: () => void) => {
  fake.tap = listener;
  return () => {
    fake.tap = () => {};
  };
};
export const vibrate = () => {
  fake.vibrations += 1;
};
