import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import { DatabaseGate } from '@/db/database-gate';

// Keeps the tabs below a screen that is opened directly.
export const unstable_settings = { anchor: '(tabs)' };

const fullScreen = { presentation: 'fullScreenModal' } as const;

export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <DatabaseGate>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="workout" options={fullScreen} />
          <Stack.Screen name="exercise-picker" options={fullScreen} />
          <Stack.Screen name="workout-summary/[id]" options={fullScreen} />
        </Stack>
      </DatabaseGate>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
