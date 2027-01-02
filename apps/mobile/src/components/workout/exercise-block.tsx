import { displayName, matchingSet, type WorkoutSet } from '@wonmyo/core';
import { useTheme } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { IconButton } from '@/components/icon-button';
import { useWeightUnit } from '@/hooks/use-weight-unit';
import { readLastSets, type LoggedExercise } from '@/repositories/workouts';
import { useLanguage, useStrings } from '@/strings';
import { formatSet, setMark, setTitle } from '@/strings/format-set';

import { SetEditor } from './set-editor';

interface Props {
  exercise: LoggedExercise;
  startedAt: number;
  currentSetId: string | null;
  onSelect: (set: WorkoutSet) => void;
  onCompleted: () => void;
  onAddSet: () => void;
  onOpenMenu: () => void;
  onOpenSetMenu: (set: WorkoutSet, title: string) => void;
  /** Where the current set is, from the top of this block. */
  onCurrentLayout: (y: number, height: number) => void;
}

/** One exercise of the live workout: the current set open, all others one line each. */
export function ExerciseBlock({
  exercise,
  startedAt,
  currentSetId,
  onSelect,
  onCompleted,
  onAddSet,
  onOpenMenu,
  onOpenSetMenu,
  onCurrentLayout,
}: Props) {
  const { colors } = useTheme();
  const language = useLanguage();
  const strings = useStrings();
  const unit = useWeightUnit();
  const name = displayName(exercise, language);

  const { exerciseId } = exercise;
  const lastTime = useMemo(() => readLastSets(exerciseId, startedAt), [exerciseId, startedAt]);
  const describeLastTime = (index: number) => {
    if (lastTime.length === 0) return strings.set.firstTime;
    const match = matchingSet(exercise.sets, index, lastTime);
    return strings.set.lastTime(match ? formatSet(match, exercise, unit, strings) : '–');
  };

  return (
    <View style={styles.block}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.name, { color: colors.text }]}>
          {name}
        </Text>
        <IconButton icon="more" label={strings.set.menu(name)} onPress={onOpenMenu} />
      </View>

      {exercise.sets.map((set, index) => {
        const title = setTitle(exercise.sets, index, strings);
        if (set.id === currentSetId) {
          return (
            <View
              key={set.id}
              onLayout={({ nativeEvent: { layout } }) => onCurrentLayout(layout.y, layout.height)}
            >
              <SetEditor
                exercise={exercise}
                set={set}
                title={title}
                lastTime={describeLastTime(index)}
                onOpenMenu={() => onOpenSetMenu(set, title)}
                onCompleted={onCompleted}
              />
            </View>
          );
        }
        const values = formatSet(set, exercise, unit, strings);
        const state = set.isCompleted ? strings.set.completed : strings.set.open;
        return (
          <View key={set.id} style={[styles.row, { borderColor: colors.border }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.set.menu(title)}
              onPress={() => onOpenSetMenu(set, title)}
              style={styles.mark}
            >
              <Text style={[styles.markText, { color: colors.text }]}>
                {setMark(exercise.sets, index)}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${title}, ${values}, ${state}`}
              onPress={() => onSelect(set)}
              style={styles.values}
            >
              <Text style={[styles.valuesText, { color: colors.text }]}>{values}</Text>
              <Text style={[styles.state, { color: colors.text }]}>
                {set.isCompleted ? `✓ ${state}` : state}
              </Text>
            </Pressable>
          </View>
        );
      })}

      <Button
        kind="plain"
        label={`+ ${strings.workout.addSet}`}
        accessibilityLabel={`${strings.workout.addSet}, ${name}`}
        onPress={onAddSet}
        style={styles.add}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { paddingHorizontal: 20, paddingTop: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontSize: 20, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  mark: { minWidth: 48, minHeight: 52, justifyContent: 'center', alignItems: 'center' },
  markText: { fontSize: 17, fontWeight: '700' },
  values: {
    flex: 1,
    minHeight: 52,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'center',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
    paddingHorizontal: 8,
  },
  valuesText: { fontSize: 17 },
  state: { fontSize: 15, opacity: 0.7 },
  add: { alignSelf: 'flex-start', paddingHorizontal: 8 },
});
