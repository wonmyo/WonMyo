import { useRouter } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { TabScreen } from '@/components/tab-screen';
import { useEndWorkout } from '@/hooks/use-end-workout';
import { readActiveWorkout } from '@/repositories/workouts';
import { useStrings } from '@/strings';
import { startEmptyWorkout } from '@/use-cases/workout';

/** docs/design/screens.md §3.2. Routines and past workouts follow. */
export default function HomeScreen() {
  const router = useRouter();
  const strings = useStrings();
  const { askToFinish } = useEndWorkout();

  const start = () => {
    const { inProgress, notSaved, resume } = strings.workout;
    try {
      const running = readActiveWorkout();
      if (running) {
        Alert.alert(inProgress.title, undefined, [
          { text: strings.common.cancel, style: 'cancel' },
          { text: inProgress.finishFirst, onPress: () => askToFinish(running) },
          { text: resume, onPress: () => router.push('/workout') },
        ]);
        return;
      }
      startEmptyWorkout();
      router.push('/workout');
    } catch {
      Alert.alert(notSaved);
    }
  };

  return (
    <TabScreen title={strings.tabs.workout}>
      <View style={styles.content}>
        <Button kind="filled" label={strings.workout.start} onPress={start} style={styles.start} />
      </View>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20 },
  start: { minHeight: 56 },
});
