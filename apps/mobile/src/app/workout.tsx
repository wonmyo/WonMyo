import { currentSet, displayName, type WorkoutSet } from '@wonmyo/core';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useFocusEffect, useRouter, useTheme } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionMenu, type Menu } from '@/components/action-menu';
import { Button } from '@/components/button';
import { ElapsedTime } from '@/components/elapsed-time';
import { IconButton } from '@/components/icon-button';
import { RestAlertNotice } from '@/components/rest-alert-notice';
import { RestBar } from '@/components/rest-bar';
import { ExerciseBlock } from '@/components/workout/exercise-block';
import { RestTimeSheet } from '@/components/workout/rest-time-sheet';
import { useActiveWorkout } from '@/hooks/use-active-workout';
import { useEndWorkout } from '@/hooks/use-end-workout';
import type { LoggedExercise, Workout } from '@/repositories/workouts';
import { useLanguage, useStrings } from '@/strings';
import { formatRestTime } from '@/strings/format-duration';
import { restTimeOf, saveRestTime } from '@/use-cases/rest';
import {
  addDrop,
  addSet,
  changeSetType,
  deleteExercise,
  deleteSet,
  moveExercise,
} from '@/use-cases/workout';

const KEEP_AWAKE = 'workout';
const UNDO_MS = 6000;

/**
 * The live workout, docs/design/screens.md §3.3. Supersets, notes, and RPE or
 * RIR follow.
 */
export default function WorkoutScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { workout: strings } = useStrings();
  const workout = useActiveWorkout();

  useFocusEffect(
    useCallback(() => {
      // Not being able to keep the screen on is no reason to stop a workout.
      activateKeepAwakeAsync(KEEP_AWAKE).catch(() => {});
      return () => {
        deactivateKeepAwake(KEEP_AWAKE).catch(() => {});
      };
    }, []),
  );

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      {workout ? (
        <LiveWorkout key={workout.id} workout={workout} />
      ) : (
        // Only for a moment, while the screen closes after the workout ended.
        <IconButton icon="close" label={strings.minimise} onPress={() => router.dismissTo('/')} />
      )}
    </SafeAreaView>
  );
}

function LiveWorkout({ workout }: { workout: Workout }) {
  const { colors } = useTheme();
  const router = useRouter();
  const language = useLanguage();
  const strings = useStrings();
  const { askToFinish, askToDiscard } = useEndWorkout();

  /** The set the user tapped, until the next one is completed. */
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  /** The exercise whose rest time is being changed. */
  const [resting, setResting] = useState<LoggedExercise | null>(null);
  const [deleted, setDeleted] = useState<{ text: string; undo: () => void } | null>(null);

  const allSets = workout.exercises.flatMap((exercise) => exercise.sets);
  const current =
    allSets.find((set) => set.id === selectedId) ?? currentSet(workout.exercises) ?? null;
  const { onExerciseLayout, onCurrentLayout, scrollProps } = useScrollToCurrent(
    current?.id ?? null,
  );

  useEffect(() => {
    if (!deleted) return;
    const timer = setTimeout(() => setDeleted(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [deleted]);

  const save = (action: () => void) => {
    try {
      action();
    } catch {
      Alert.alert(strings.workout.notSaved);
    }
  };

  const openSetMenu = (exercise: LoggedExercise, set: WorkoutSet, title: string) => {
    const types = (['warmup', 'working', 'failure'] as const).map((type) => ({
      label: strings.set.type[type],
      isSelected: set.setType === type,
      onPress: () => save(() => changeSetType(set, type)),
    }));
    setMenu({
      title: `${displayName(exercise, language)}, ${title}`,
      actions: [
        ...types,
        {
          label: strings.set.addDrop,
          onPress: () => save(() => setSelectedId(addDrop(exercise, set))),
        },
        {
          label: strings.set.delete,
          onPress: () =>
            save(() => setDeleted({ text: strings.set.deleted, undo: deleteSet(set) })),
        },
      ],
    });
  };

  const openExerciseMenu = (exercise: LoggedExercise, index: number) => {
    const { exerciseMenu } = strings.workout;
    setMenu({
      title: displayName(exercise, language),
      actions: [
        {
          label: exerciseMenu.restTime(formatRestTime(restTimeOf(exercise), strings)),
          onPress: () => setResting(exercise),
        },
        ...(index > 0
          ? [
              {
                label: exerciseMenu.moveUp,
                onPress: () => save(() => moveExercise(workout, exercise, -1)),
              },
            ]
          : []),
        ...(index < workout.exercises.length - 1
          ? [
              {
                label: exerciseMenu.moveDown,
                onPress: () => save(() => moveExercise(workout, exercise, 1)),
              },
            ]
          : []),
        {
          label: exerciseMenu.delete,
          onPress: () =>
            save(() => setDeleted({ text: exerciseMenu.deleted, undo: deleteExercise(exercise) })),
        },
      ],
    });
  };

  const name = workout.routineName ?? strings.workout.name;
  return (
    <>
      <View style={[styles.header, { borderColor: colors.border }]}>
        <IconButton
          icon="minimise"
          label={strings.workout.minimise}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
            {name}
          </Text>
          <ElapsedTime since={workout.startedAt} style={[styles.time, { color: colors.text }]} />
        </View>
        <IconButton
          icon="more"
          label={strings.set.menu(name)}
          onPress={() =>
            setMenu({
              title: name,
              actions: [
                { label: strings.workout.discard.action, onPress: () => askToDiscard(workout) },
              ],
            })
          }
        />
        <Button label={strings.workout.finish.action} onPress={() => askToFinish(workout)} />
      </View>

      <RestAlertNotice />

      <KeyboardAvoidingView
        behavior="padding"
        enabled={Platform.OS === 'android'}
        style={styles.screen}
      >
        <ScrollView
          {...scrollProps}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          {workout.exercises.length === 0 && (
            <Text style={[styles.empty, { color: colors.text }]}>{strings.workout.empty}</Text>
          )}
          {workout.exercises.map((exercise, index) => (
            <View
              key={exercise.id}
              onLayout={({ nativeEvent }) => onExerciseLayout(exercise.id, nativeEvent.layout.y)}
            >
              <ExerciseBlock
                exercise={exercise}
                startedAt={workout.startedAt}
                currentSetId={current?.id ?? null}
                onSelect={(set) => setSelectedId(set.id)}
                onCompleted={() => setSelectedId(null)}
                onAddSet={() => save(() => addSet(exercise))}
                onOpenMenu={() => openExerciseMenu(exercise, index)}
                onOpenSetMenu={(set, title) => openSetMenu(exercise, set, title)}
                onCurrentLayout={(y, height) => onCurrentLayout(exercise.id, y, height)}
              />
            </View>
          ))}
          <Button
            kind={workout.exercises.length === 0 ? 'filled' : 'outlined'}
            label={`+ ${strings.workout.addExercise}`}
            accessibilityLabel={strings.workout.addExercise}
            onPress={() => router.push('/exercise-picker')}
            style={styles.addExercise}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {deleted && (
        <View
          accessibilityLiveRegion="polite"
          style={[styles.undo, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Text style={[styles.undoText, { color: colors.text }]}>{deleted.text}</Text>
          <Button
            label={strings.workout.undo}
            onPress={() => {
              save(deleted.undo);
              setDeleted(null);
            }}
          />
        </View>
      )}
      <RestBar />
      {resting && (
        <RestTimeSheet
          name={displayName(resting, language)}
          restSec={restTimeOf(resting)}
          onSave={(restSec, isDefault) => save(() => saveRestTime(resting, restSec, isDefault))}
          onClose={() => setResting(null)}
        />
      )}
      {menu && <ActionMenu menu={menu} onClose={() => setMenu(null)} />}
    </>
  );
}

/**
 * Scrolls just far enough to show the current set when another one becomes it,
 * and leaves the list alone once the user has scrolled.
 */
function useScrollToCurrent(currentId: string | null) {
  const scrollView = useRef<ScrollViewInstance>(null);
  const exerciseTops = useRef(new Map<string, number>());
  const view = useRef({ top: 0, height: 0 });
  const card = useRef({ id: '', exerciseId: '', y: 0, height: 0 });
  const isFollowing = useRef(true);

  // The exercises above may move in the same layout, so wait for them.
  const reveal = () =>
    requestAnimationFrame(() => {
      const { exerciseId, y, height } = card.current;
      const { top: visibleTop, height: visibleHeight } = view.current;
      if (!isFollowing.current || height === 0 || visibleHeight === 0) return;
      const top = (exerciseTops.current.get(exerciseId) ?? 0) + y - 60;
      const bottom = top + height + 120;
      if (top < visibleTop) {
        scrollView.current?.scrollTo({ y: Math.max(0, top) });
      } else if (bottom > visibleTop + visibleHeight) {
        scrollView.current?.scrollTo({ y: Math.min(top, bottom - visibleHeight) });
      }
    });

  return {
    onExerciseLayout: (exerciseId: string, y: number) => {
      exerciseTops.current.set(exerciseId, y);
    },
    onCurrentLayout: (exerciseId: string, y: number, height: number) => {
      if (currentId === null || card.current.id === currentId) return;
      card.current = { id: currentId, exerciseId, y, height };
      isFollowing.current = true;
      reveal();
    },
    scrollProps: {
      ref: scrollView,
      scrollEventThrottle: 32,
      onScrollBeginDrag: () => {
        isFollowing.current = false;
      },
      onScroll: (event: { nativeEvent: { contentOffset: { y: number } } }) => {
        view.current.top = event.nativeEvent.contentOffset.y;
      },
      // The height changes once more when the safe area is known.
      onLayout: (event: { nativeEvent: { layout: { height: number } } }) => {
        view.current.height = event.nativeEvent.layout.height;
        reveal();
      },
    },
  };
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
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  heading: { flex: 1 },
  title: { fontSize: 17, fontWeight: '700' },
  time: { fontSize: 15 },
  content: { paddingBottom: 40 },
  empty: { fontSize: 17, paddingHorizontal: 20, paddingTop: 24 },
  addExercise: { marginHorizontal: 20, marginTop: 24 },
  undo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginHorizontal: 20,
    marginBottom: 8,
    paddingLeft: 16,
    padding: 8,
    borderWidth: 1,
    borderRadius: 16,
  },
  undoText: { flexShrink: 1, fontSize: 17 },
});
