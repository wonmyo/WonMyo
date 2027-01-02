import { useTheme } from 'expo-router';

/** A red with enough contrast on cards in light and dark mode. */
export function useErrorColor(): string {
  return useTheme().dark ? '#ff8078' : '#b3261e';
}
