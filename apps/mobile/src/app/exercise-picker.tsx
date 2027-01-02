import { useRouter, useTheme } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ExerciseLibrary } from '@/components/exercise-library';
import { ExerciseRow } from '@/components/exercise-row';
import { IconButton } from '@/components/icon-button';
import { RestBar } from '@/components/rest-bar';
import { useActiveWorkout } from '@/hooks/use-active-workout';
import { useStrings } from '@/strings';
import { addExercises } from '@/use-cases/workout';

/** Chooses exercises for the live workout, docs/design/screens.md §5.2. */
export default function ExercisePickerScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const strings = useStrings();
  const workout = useActiveWorkout();
  /** In the order they were tapped. */
  const [chosen, setChosen] = useState<string[]>([]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const toggle = (id: string) =>
    setChosen(chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id]);
  const add = () => {
    try {
      if (workout) addExercises(workout, chosen);
      close();
    } catch {
      Alert.alert(strings.workout.notSaved);
    }
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <IconButton icon="close" label={strings.common.close} onPress={close} />
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {strings.library.picker}
        </Text>
        <Button
          kind="filled"
          label={strings.library.add(chosen.length)}
          disabled={chosen.length === 0}
          onPress={add}
        />
      </View>
      <ExerciseLibrary
        renderExercise={(exercise) => (
          <ExerciseRow
            exercise={exercise}
            choice={{
              isChosen: chosen.includes(exercise.id),
              onToggle: () => toggle(exercise.id),
            }}
          />
        )}
      />
      <RestBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 8,
    paddingRight: 20,
    paddingVertical: 8,
  },
  title: { flex: 1, fontSize: 17, fontWeight: '700' },
});
