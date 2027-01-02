import { displayName } from '@wonmyo/core';
import { muscles } from '@wonmyo/exercises';
import { useTheme } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import type { ListedExercise } from '@/repositories/exercises';
import { useLanguage, useStrings } from '@/strings';
import { formatDay } from '@/strings/format-day';

export function ExerciseRow({ exercise }: { exercise: ListedExercise }) {
  const { colors } = useTheme();
  const language = useLanguage();
  const strings = useStrings();

  const details = muscles
    .filter((muscle) => exercise.primaryMuscles.includes(muscle.id))
    .map((muscle) => (language === 'ko' ? muscle.name_ko : muscle.name_en))
    .join(', ');
  const lastDone =
    exercise.lastDoneAt === null
      ? null
      : strings.library.lastDone(
          formatDay(exercise.lastDoneAt, exercise.lastDoneTzOffsetMin ?? 0, language),
        );

  return (
    <View accessible style={[styles.row, { borderColor: colors.border }]}>
      <Text style={[styles.name, { color: colors.text }]}>{displayName(exercise, language)}</Text>
      <Text style={[styles.details, { color: colors.text }]}>
        {lastDone === null ? details : `${details} · ${lastDone}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    marginHorizontal: 20,
    paddingVertical: 10,
    justifyContent: 'center',
    gap: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  name: { fontSize: 17, fontWeight: '500' },
  details: { fontSize: 14, opacity: 0.7 },
});
