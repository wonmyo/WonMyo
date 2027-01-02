import { useSyncExternalStore } from 'react';

import {
  activeWorkoutSnapshot,
  subscribeToActiveWorkout,
  type Workout,
} from '@/repositories/workouts';

/** The workout in progress, kept up to date. Null if there is none. */
export function useActiveWorkout(): Workout | null {
  return useSyncExternalStore(subscribeToActiveWorkout, activeWorkoutSnapshot);
}
