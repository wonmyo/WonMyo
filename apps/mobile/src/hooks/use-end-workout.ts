import { useRouter } from 'expo-router';
import { Alert } from 'react-native';

import type { Workout } from '@/repositories/workouts';
import { useStrings } from '@/strings';
import { countSets, discardWorkout, finishAtLastSet, finishWorkout } from '@/use-cases/workout';

/** Ends a workout from any screen, with the questions of workout-session.md §6 and §7. */
export function useEndWorkout() {
  const router = useRouter();
  const { workout: strings } = useStrings();

  /** Runs the action and returns whether it was saved. */
  const save = (action: () => void): boolean => {
    try {
      action();
      return true;
    } catch {
      Alert.alert(strings.notSaved);
      return false;
    }
  };

  const finish = (workout: Workout, end = finishWorkout) => {
    if (!save(() => end(workout))) return;
    if (router.canDismiss()) router.dismissAll();
    router.push({ pathname: '/workout-summary/[id]', params: { id: workout.id } });
  };

  const askToDiscard = (workout: Workout, onCancel?: () => void) => {
    Alert.alert(strings.discard.title, strings.discard.text(countSets(workout).completed), [
      { text: strings.finish.keepGoing, style: 'cancel', onPress: onCancel },
      {
        text: strings.discard.action,
        style: 'destructive',
        onPress: () => {
          if (save(() => discardWorkout(workout)) && router.canDismiss()) router.dismissAll();
        },
      },
    ]);
  };

  const askToFinish = (workout: Workout) => {
    const { completed, open } = countSets(workout);
    if (completed === 0) {
      Alert.alert(strings.finish.title, strings.finish.nothingDone, [
        { text: strings.finish.keepGoing, style: 'cancel' },
        {
          text: strings.discard.action,
          style: 'destructive',
          onPress: () => askToDiscard(workout),
        },
      ]);
    } else if (open === 0) {
      finish(workout);
    } else {
      Alert.alert(strings.finish.title, strings.finish.openSets(open), [
        { text: strings.finish.keepGoing, style: 'cancel' },
        { text: strings.finish.action, onPress: () => finish(workout) },
      ]);
    }
  };

  return {
    askToFinish,
    askToDiscard,
    finishAtLastSet: (workout: Workout) => finish(workout, finishAtLastSet),
  };
}
