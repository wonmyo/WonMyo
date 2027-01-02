import type { RestTimer } from '@wonmyo/core';

import { storage } from '@/platform/storage';

// The one running rest. Kept on the device, so that it survives a restart.

const KEY = 'rest-timer';

let text: string | undefined;
let timer: RestTimer | null = null;

/** The same object until the timer changes, as React expects of a store. */
export function restTimer(): RestTimer | null {
  const stored = storage.getString(KEY);
  if (stored !== text) {
    text = stored;
    timer = stored === undefined ? null : (JSON.parse(stored) as RestTimer);
  }
  return timer;
}

export function setRestTimer(value: RestTimer | null): void {
  if (value) storage.set(KEY, JSON.stringify(value));
  else storage.remove(KEY);
}

export function subscribeToRestTimer(listener: () => void): () => void {
  const subscription = storage.addOnValueChangedListener((key) => {
    if (key === KEY) listener();
  });
  return () => subscription.remove();
}
