import type { Language } from '@wonmyo/core';
import { useLocales } from 'expo-localization';

import { en, type Strings } from './en';
import { ko } from './ko';

/** The phone's language if it is Korean, otherwise English. */
export function useLanguage(): Language {
  const [locale] = useLocales();
  return locale?.languageCode === 'ko' ? 'ko' : 'en';
}

/** UI texts in the app language. */
export function useStrings(): Strings {
  return useLanguage() === 'ko' ? ko : en;
}
