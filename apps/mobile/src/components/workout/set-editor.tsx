import {
  displayWeight,
  fromKg,
  isCompleteReps,
  isCompleteWeight,
  isValidReps,
  isValidWeight,
  MAX_REPS,
  MAX_WEIGHT_KG,
  parseNumber,
  stepValue,
  toKg,
  type Entered,
  type WorkoutSet,
} from '@wonmyo/core';
import { useTheme } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard, StyleSheet, Text, View, type TextInputInstance } from 'react-native';

import { Button } from '@/components/button';
import { useErrorColor } from '@/hooks/use-error-color';
import { useWeightUnit } from '@/hooks/use-weight-unit';
import type { LoggedExercise } from '@/repositories/workouts';
import { useStrings } from '@/strings';
import { weightLabel } from '@/strings/format-set';
import { completeSet, saveSetValues, undoCompleteSet } from '@/use-cases/workout';

import { Stepper } from './stepper';

const WEIGHT_STEP = { kg: 2.5, lb: 5 } as const;

interface Props {
  exercise: LoggedExercise;
  set: WorkoutSet;
  title: string;
  lastTime: string;
  onOpenMenu: () => void;
  onCompleted: () => void;
}

/** The current set, open for entry (docs/design/screens.md §3.3). */
export function SetEditor({ exercise, set, title, lastTime, onOpenMenu, onCompleted }: Props) {
  const { colors } = useTheme();
  const errorColor = useErrorColor();
  const strings = useStrings();
  const unit = useWeightUnit();
  const repsInput = useRef<TextInputInstance>(null);

  const savedWeight = set.weightKg === null ? '' : String(displayWeight(set.weightKg, unit));
  const [weightText, setWeightText] = useState(savedWeight);
  const [repsText, setRepsText] = useState(set.reps === null ? '' : String(set.reps));
  const [wasChecked, setWasChecked] = useState(false);
  const [failed, setFailed] = useState<{ retry: () => void } | null>(null);

  // A weight that was not touched keeps its stored value, which may have more
  // decimals than the one on screen.
  const readWeight = (text: string): Entered => {
    if (text === savedWeight) return set.weightKg;
    const entered = parseNumber(text);
    return typeof entered === 'number' ? toKg(entered, unit) : entered;
  };
  const weight = readWeight(weightText);
  const reps = parseNumber(repsText);

  // An open set may be incomplete until "Complete set" is tapped.
  const mustBeComplete = set.isCompleted || wasChecked;
  const isWeightFine = mustBeComplete
    ? isCompleteWeight(weight, exercise.loadType)
    : isValidWeight(weight);
  const areRepsFine = mustBeComplete ? isCompleteReps(reps) : isValidReps(reps);

  const save = (action: () => void) => {
    try {
      action();
      setFailed(null);
    } catch {
      setFailed({ retry: () => save(action) });
    }
  };

  const changeWeight = (text: string) => {
    setWeightText(text);
    const weightKg = readWeight(text);
    if (!isValidWeight(weightKg)) return;
    if (set.isCompleted && !isCompleteWeight(weightKg, exercise.loadType)) return;
    save(() => saveSetValues(set, { weightKg }));
  };
  const changeReps = (text: string) => {
    setRepsText(text);
    const entered = parseNumber(text);
    if (!isValidReps(entered)) return;
    if (set.isCompleted && !isCompleteReps(entered)) return;
    save(() => saveSetValues(set, { reps: entered }));
  };

  const maxWeight = Math.floor(fromKg(MAX_WEIGHT_KG, unit));
  const stepWeight = (direction: -1 | 1) =>
    changeWeight(
      String(stepValue(parseNumber(weightText), direction * WEIGHT_STEP[unit], 0, maxWeight)),
    );
  const stepReps = (direction: -1 | 1) =>
    changeReps(String(stepValue(reps, direction, 1, MAX_REPS)));

  const complete = () => {
    if (!isCompleteWeight(weight, exercise.loadType) || !isCompleteReps(reps)) {
      setWasChecked(true);
      return;
    }
    Keyboard.dismiss();
    save(() => {
      completeSet(set, { weightKg: weight, reps });
      onCompleted();
    });
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.text }]}>
      <View style={styles.header}>
        <Button
          kind="plain"
          label={`${title}  ⋯`}
          accessibilityLabel={strings.set.menu(title)}
          onPress={onOpenMenu}
          style={styles.title}
        />
        {set.isCompleted && (
          <Text style={[styles.text, { color: colors.text }]}>✓ {strings.set.completed}</Text>
        )}
      </View>
      <Text style={[styles.text, { color: colors.text }]}>{lastTime}</Text>

      <Stepper
        field={strings.set.weight}
        unit={weightLabel(exercise, unit, strings)}
        text={weightText}
        onChangeText={changeWeight}
        onStep={stepWeight}
        error={isWeightFine ? null : strings.set.weightError(`${maxWeight} ${unit}`)}
        input={{
          keyboardType: 'decimal-pad',
          returnKeyType: 'next',
          submitBehavior: 'submit',
          onSubmitEditing: () => repsInput.current?.focus(),
          inputAccessoryViewButtonLabel: strings.common.next,
        }}
      />
      <Stepper
        field={strings.set.repsField}
        unit={exercise.volumeFactor === 4 ? strings.set.repsPerSide : strings.set.reps}
        text={repsText}
        onChangeText={changeReps}
        onStep={stepReps}
        error={areRepsFine ? null : strings.set.repsError(MAX_REPS)}
        inputRef={repsInput}
        input={{
          keyboardType: 'number-pad',
          returnKeyType: 'done',
          inputAccessoryViewButtonLabel: strings.common.done,
        }}
      />

      {failed !== null && (
        <View style={styles.failed}>
          <Text
            accessibilityLiveRegion="assertive"
            style={[styles.text, styles.failedText, { color: errorColor }]}
          >
            {strings.workout.notSaved}
          </Text>
          <Button label={strings.workout.retry} onPress={failed.retry} />
        </View>
      )}

      {set.isCompleted ? (
        <Button
          label={strings.set.undoComplete}
          onPress={() => save(() => undoCompleteSet(set))}
          style={styles.action}
        />
      ) : (
        <Button
          kind="filled"
          label={strings.set.complete}
          onPress={complete}
          style={styles.action}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1.5, borderRadius: 16, padding: 14, gap: 12, marginVertical: 6 },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { paddingHorizontal: 0, alignItems: 'flex-start' },
  text: { fontSize: 15 },
  failed: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  failedText: { flexShrink: 1 },
  action: { minHeight: 56 },
});
