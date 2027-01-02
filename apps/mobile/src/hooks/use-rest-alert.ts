import { currentSet, displayName, restLeftMs } from '@wonmyo/core';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useEffectEvent, useRef } from 'react';
import { AccessibilityInfo, Alert, AppState } from 'react-native';
import { useMMKVBoolean } from 'react-native-mmkv';

import {
  cancelRestAlert,
  onRestAlertTapped,
  scheduleRestAlert,
  vibrate,
} from '@/platform/rest-alert';
import { storage } from '@/platform/storage';
import type { Workout } from '@/repositories/workouts';
import { useLanguage, useStrings } from '@/strings';
import { setTitle } from '@/strings/format-set';
import { endRest } from '@/use-cases/rest';

import { useActiveWorkout } from './use-active-workout';
import { askForAlerts, useAlertPermission } from './use-alert-permission';
import { useRestTimer } from './use-rest-timer';

/** A timer that fires later than this was held up while the app was closed. */
const LATE_MS = 1500;

/**
 * Everything that happens at the end of a rest, on every screen of the app, see
 * docs/design/workout-session.md §5.4 and §5.5.
 */
export function useRestAlert(): void {
  const router = useRouter();
  const pathname = usePathname();
  const strings = useStrings().rest;
  const timer = useRestTimer();
  const workout = useActiveWorkout();
  const permission = useAlertPermission();
  const [wasAsked, setWasAsked] = useAlertQuestion();
  const isAsking = useRef(false);

  const title = strings.over;
  const body = useNextSet(workout);
  const channelName = strings.alerts;
  const isAllowed = permission === 'granted' || permission === 'inexact';
  const startedAt = timer?.startedAt ?? null;
  const endsAt = timer?.endsAt ?? null;

  // A rest that ended while the app was closed is not worth showing any more.
  const dropOldRest = useEffectEvent(() => {
    if (timer && (!workout || restLeftMs(timer, Date.now()) <= 0)) endRest();
  });
  useEffect(() => dropOldRest(), []);

  // The system delivers the alert, because JavaScript stops in the background.
  useEffect(() => {
    if (endsAt === null || !isAllowed) void cancelRestAlert();
    else if (endsAt > Date.now()) {
      void scheduleRestAlert({ title, body, channelName, at: endsAt });
    }
  }, [endsAt, isAllowed, title, body, channelName]);

  useEffect(() => {
    if (startedAt === null || endsAt === null) return;
    const left = restLeftMs({ setId: '', startedAt, endsAt }, Date.now());
    if (left <= 0) return;
    const due = Date.now() + left;
    const timeout = setTimeout(() => {
      if (AppState.currentState === 'background' || Date.now() - due > LATE_MS) return;
      vibrate();
      AccessibilityInfo.announceForAccessibility(title);
    }, left);
    return () => clearTimeout(timeout);
  }, [startedAt, endsAt, title]);

  // An alert that was delivered has done its job once the app is open again.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && endsAt !== null && endsAt <= Date.now()) void cancelRestAlert();
    });
    return () => subscription.remove();
  }, [endsAt]);

  const announceStart = useEffectEvent(() => {
    if (!timer) return;
    const seconds = Math.ceil(restLeftMs(timer, Date.now()) / 1000);
    if (seconds > 0) AccessibilityInfo.announceForAccessibility(strings.started(seconds));
  });
  useEffect(() => announceStart(), [startedAt]);

  const ask = useEffectEvent(() => {
    if (isAsking.current) return;
    isAsking.current = true;
    const finish = () => {
      isAsking.current = false;
      setWasAsked(true);
    };
    Alert.alert(strings.ask.title, strings.ask.text, [
      { text: strings.ask.later, style: 'cancel', onPress: finish },
      { text: strings.ask.allow, onPress: () => void askForAlerts(channelName).then(finish) },
    ]);
  });
  const mustAsk = timer !== null && permission === 'undetermined' && !wasAsked;
  useEffect(() => {
    if (mustAsk) ask();
  }, [mustAsk]);

  const openWorkout = useEffectEvent(() => {
    if (!workout) {
      if (router.canDismiss()) router.dismissAll();
      router.navigate('/');
    } else if (pathname === '/exercise-picker') {
      router.back();
    } else if (pathname !== '/workout') {
      router.push('/workout');
    }
  });
  useEffect(() => onRestAlertTapped(() => openWorkout()), []);
}

/** Whether the app has explained rest alerts before. It does so only once. */
export function useAlertQuestion() {
  return useMMKVBoolean('rest-alerts-explained', storage);
}

/** What to do after the rest, for the alert. */
function useNextSet(workout: Workout | null): string {
  const language = useLanguage();
  const strings = useStrings();
  const next = workout && currentSet(workout.exercises);
  const exercise = workout?.exercises.find(({ sets }) => sets.some(({ id }) => id === next?.id));
  if (!next || !exercise) return strings.rest.nothingNext;
  const index = exercise.sets.findIndex(({ id }) => id === next.id);
  return strings.rest.next(
    displayName(exercise, language),
    setTitle(exercise.sets, index, strings),
  );
}
