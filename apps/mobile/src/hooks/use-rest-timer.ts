import { restLeftMs, type RestTimer } from '@wonmyo/core';
import { useSyncExternalStore } from 'react';

import { restTimer, subscribeToRestTimer } from '@/state/rest-timer';

/** The running rest, kept up to date. Null if there is none. */
export function useRestTimer(): RestTimer | null {
  return useSyncExternalStore(subscribeToRestTimer, restTimer);
}

/** Whole seconds until the end of a rest, 0 or less after it. */
export function useRestSeconds(timer: RestTimer): number {
  // Adding 0 turns -0 into 0.
  return useSyncExternalStore(
    subscribeToClock,
    () => Math.ceil(restLeftMs(timer, Date.now()) / 1000) + 0,
  );
}

function subscribeToClock(listener: () => void): () => void {
  // More often than every second, so that no number is skipped.
  const interval = setInterval(listener, 250);
  return () => clearInterval(interval);
}
