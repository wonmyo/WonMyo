import { FORGOTTEN_AFTER_MS, lastActivity } from '@wonmyo/core';
import { useRouter } from 'expo-router';
import { useEffect, useEffectEvent, useRef } from 'react';
import { Alert, AppState, type AlertButton } from 'react-native';

import { readActiveWorkout } from '@/repositories/workouts';
import { useStrings } from '@/strings';
import { countSets } from '@/use-cases/workout';

import { useEndWorkout } from './use-end-workout';

/**
 * Finds the way back into an unfinished workout, see
 * docs/design/workout-session.md §6: opens it when the app starts, and asks
 * about one that was probably forgotten, also when the app comes back to the
 * foreground.
 */
export function useWorkoutRecovery(): void {
  const router = useRouter();
  const { workout: strings } = useStrings();
  const { askToDiscard, finishAtLastSet } = useEndWorkout();
  const isAsking = useRef(false);
  /** When the user last chose to continue a workout that seemed forgotten. */
  const continuedAt = useRef(0);

  const check = useEffectEvent((isLaunch: boolean) => {
    const workout = readActiveWorkout();
    if (!workout || isAsking.current) return;
    if (isLaunch) router.push('/workout');

    const active = Math.max(
      lastActivity(workout.startedAt, workout.exercises),
      continuedAt.current,
    );
    if (Date.now() - active < FORGOTTEN_AFTER_MS) return;

    const answer = (action?: () => void) => () => {
      isAsking.current = false;
      action?.();
    };
    const keep = answer(() => {
      continuedAt.current = Date.now();
    });
    const buttons: AlertButton[] = [
      { text: strings.forgotten.keep, style: 'cancel', onPress: keep },
      {
        text: strings.discard.action,
        style: 'destructive',
        onPress: answer(() => askToDiscard(workout, keep)),
      },
    ];
    if (countSets(workout).completed > 0) {
      buttons.push({
        text: strings.forgotten.finish,
        onPress: answer(() => finishAtLastSet(workout)),
      });
    }
    isAsking.current = true;
    Alert.alert(strings.forgotten.title, strings.forgotten.text, buttons);
  });

  useEffect(() => {
    check(true);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check(false);
    });
    return () => subscription.remove();
  }, []);
}
