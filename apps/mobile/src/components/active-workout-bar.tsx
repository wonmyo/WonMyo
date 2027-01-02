import { useRouter, useTheme } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useActiveWorkout } from '@/hooks/use-active-workout';
import { useRestTimer } from '@/hooks/use-rest-timer';
import { useStrings } from '@/strings';

import { ElapsedTime } from './elapsed-time';
import { RestTime } from './rest-bar';

/** The way back to a minimised workout, shown above the tabs. */
export function ActiveWorkoutBar() {
  const { colors } = useTheme();
  const router = useRouter();
  const { workout: strings } = useStrings();
  const workout = useActiveWorkout();
  const rest = useRestTimer();
  if (!workout) return null;

  const name = workout.routineName ?? strings.name;
  return (
    <SafeAreaView edges={['bottom']}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${strings.resume}: ${name}`}
        onPress={() => router.push('/workout')}
        style={({ pressed }) => [
          styles.bar,
          { backgroundColor: colors.text },
          pressed && styles.pressed,
        ]}
      >
        <Text style={[styles.name, { color: colors.background }]}>{name}</Text>
        {rest && <RestTime timer={rest} style={[styles.rest, { color: colors.background }]} />}
        <ElapsedTime
          since={workout.startedAt}
          style={[styles.time, { color: colors.background }]}
        />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 52,
    marginHorizontal: 20,
    marginVertical: 8,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    alignContent: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  pressed: { opacity: 0.7 },
  name: { fontSize: 17, fontWeight: '600', flexShrink: 1 },
  rest: { fontSize: 17, fontWeight: '700' },
  time: { fontSize: 17 },
});
