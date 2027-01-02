import type { WeightUnit } from '@wonmyo/core';
import { useLocales } from 'expo-localization';

/** Pounds if the phone's region uses them. The setting to change it follows. */
export function useWeightUnit(): WeightUnit {
  const [locale] = useLocales();
  return locale?.measurementSystem === 'us' ? 'lb' : 'kg';
}
