import { displayName } from '@wonmyo/core';
import { muscles } from '@wonmyo/exercises';
import { useTheme } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ListedExercise } from '@/repositories/exercises';
import { useLanguage, useStrings } from '@/strings';
import { formatDay } from '@/strings/format-day';

interface Props {
  exercise: ListedExercise;
  /** Makes the row a check box. */
  choice?: { isChosen: boolean; onToggle: () => void };
}

export function ExerciseRow({ exercise, choice }: Props) {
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

  const name = displayName(exercise, language);
  const texts = (
    <View style={styles.texts}>
      <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
      <Text style={[styles.details, { color: colors.text }]}>
        {lastDone === null ? details : `${details} · ${lastDone}`}
      </Text>
    </View>
  );

  if (!choice) {
    return (
      <View accessible style={[styles.row, { borderColor: colors.border }]}>
        {texts}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={name}
      accessibilityState={{ checked: choice.isChosen }}
      onPress={choice.onToggle}
      style={[styles.row, { borderColor: colors.border }]}
    >
      {texts}
      <View
        style={[
          styles.box,
          { borderColor: colors.text },
          choice.isChosen && { backgroundColor: colors.text },
        ]}
      >
        {choice.isChosen && <Text style={[styles.mark, { color: colors.background }]}>✓</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    marginHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 17, fontWeight: '500' },
  details: { fontSize: 14, opacity: 0.7 },
  box: {
    width: 26,
    height: 26,
    borderWidth: 1.5,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: { fontSize: 15, lineHeight: 20, fontWeight: '700' },
});
