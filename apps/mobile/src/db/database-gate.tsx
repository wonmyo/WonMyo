import { useTheme } from 'expo-router';
import { useEffect, useState, type PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStrings } from '@/strings';

import { prepareDatabase } from './database';

type State = { status: 'preparing' } | { status: 'ready' } | { status: 'failed'; reason: string };

/**
 * Shows the app only once the database is ready, see
 * docs/design/data-model.md §8. "Save a copy of my data" follows with the
 * export.
 */
export function DatabaseGate({ children }: PropsWithChildren) {
  const [attempt, setAttempt] = useState(1);
  const [state, setState] = useState<State>({ status: 'preparing' });

  useEffect(() => {
    let isCurrent = true;
    prepareDatabase().then(
      () => isCurrent && setState({ status: 'ready' }),
      (error: unknown) => isCurrent && setState({ status: 'failed', reason: String(error) }),
    );
    return () => {
      isCurrent = false;
    };
  }, [attempt]);

  if (state.status === 'ready') return children;
  if (state.status === 'preparing') return null;
  return <DatabaseError reason={state.reason} onRetry={() => setAttempt(attempt + 1)} />;
}

function DatabaseError({ reason, onRetry }: { reason: string; onRetry: () => void }) {
  const { colors } = useTheme();
  const { databaseError } = useStrings();
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {databaseError.title}
      </Text>
      <Text style={[styles.text, { color: colors.text }]}>{databaseError.text}</Text>
      <Text selectable style={[styles.reason, { color: colors.text }]}>
        {reason}
      </Text>
      <Pressable accessibilityRole="button" onPress={onRetry} style={styles.button}>
        <Text style={[styles.text, { color: colors.primary }]}>{databaseError.retry}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 24, gap: 12 },
  title: { fontSize: 28, fontWeight: '700' },
  text: { fontSize: 17 },
  reason: { fontSize: 13 },
  button: { minHeight: 48, justifyContent: 'center' },
});
