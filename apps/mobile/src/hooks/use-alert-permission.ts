import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import {
  readAlertPermission,
  requestAlertPermission,
  type AlertPermission,
} from '@/platform/rest-alert';

const listeners = new Set<() => void>();
let permission: AlertPermission | null = null;

async function refresh(): Promise<void> {
  const current = await readAlertPermission().catch(() => null);
  if (current === permission) return;
  permission = current;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Whether rest alerts are allowed. Null until that is known. */
export function useAlertPermission(): AlertPermission | null {
  useEffect(() => {
    void refresh();
    // The user may come back from the system settings.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => subscription.remove();
  }, []);
  return useSyncExternalStore(subscribe, () => permission);
}

export async function askForAlerts(channelName: string): Promise<void> {
  await requestAlertPermission(channelName).catch(() => {});
  await refresh();
}
