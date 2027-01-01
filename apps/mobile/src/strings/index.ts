import { useLocales } from 'expo-localization';

import { en, type Strings } from './en';
import { ko } from './ko';

/** UI texts in the phone's language: Korean, otherwise English. */
export function useStrings(): Strings {
  const [locale] = useLocales();
  return locale?.languageCode === 'ko' ? ko : en;
}
