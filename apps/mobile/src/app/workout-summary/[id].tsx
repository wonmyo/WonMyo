import { displayName, fromKg, workoutTotals } from '@wonmyo/core';
import { useLocalSearchParams, useRouter, useTheme } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { useWeightUnit } from '@/hooks/use-weight-unit';
import { readWorkout } from '@/repositories/workouts';
import { useLanguage, useStrings } from '@/strings';
import { formatDuration } from '@/strings/format-duration';
import { formatSet, setMark, setTitle } from '@/strings/format-set';

/** Shown after finishing, docs/design/screens.md §3.4. */
export default function WorkoutSummaryScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const language = useLanguage();
  const strings = useStrings();
  const unit = useWeightUnit();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [workout] = useState(() => readWorkout(id));

  const exercises = workout?.exercises ?? [];
  const { sets, volumeKg } = workoutTotals(exercises);
  const durationSec = workout?.durationSec ?? null;
  const volume =
    volumeKg === null ? null : Math.round(fromKg(volumeKg, unit)).toLocaleString(language);
  const totals = [
    [strings.summary.duration, durationSec === null ? '–' : formatDuration(durationSec, strings)],
    [strings.summary.sets, String(sets)],
    [strings.summary.volume, volume === null ? '–' : `${volume} ${unit}`],
  ] as const;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {strings.summary.title}
        </Text>
        <View style={styles.totals}>
          {totals.map(([label, value]) => (
            <View
              key={label}
              accessible
              accessibilityLabel={`${label}: ${value}`}
              style={[styles.total, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
              <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
            </View>
          ))}
        </View>
        {exercises.map((exercise) => (
          <View key={exercise.id} style={styles.exercise}>
            <Text accessibilityRole="header" style={[styles.name, { color: colors.text }]}>
              {displayName(exercise, language)}
            </Text>
            {exercise.sets.map((set, index) => {
              const values = formatSet(set, exercise, unit, strings);
              return (
                <View
                  key={set.id}
                  accessible
                  accessibilityLabel={`${setTitle(exercise.sets, index, strings)}, ${values}`}
                  style={styles.set}
                >
                  <Text style={[styles.mark, { color: colors.text }]}>
                    {setMark(exercise.sets, index)}
                  </Text>
                  <Text style={[styles.values, { color: colors.text }]}>{values}</Text>
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>
      <Button
        kind="filled"
        label={strings.common.done}
        onPress={() => router.dismissTo('/')}
        style={styles.done}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 24, gap: 20 },
  title: { fontSize: 28, fontWeight: '700' },
  totals: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  total: { flexGrow: 1, minWidth: 96, padding: 12, gap: 4, borderWidth: 1, borderRadius: 14 },
  label: { fontSize: 14 },
  value: { fontSize: 20, fontWeight: '700' },
  exercise: { gap: 6 },
  name: { fontSize: 17, fontWeight: '600' },
  set: { flexDirection: 'row', gap: 8 },
  mark: { minWidth: 28, fontSize: 16, fontWeight: '700' },
  values: { flexShrink: 1, fontSize: 16 },
  done: { minHeight: 56, marginHorizontal: 20, marginVertical: 8 },
});
