import type { Language } from '@wonmyo/core';

/**
 * The day on which a workout started, where the user was at that time, such as
 * "Dec 28, 2026". See docs/design/calculations.md §3.
 */
export function formatDay(startedAt: number, tzOffsetMin: number, language: Language): string {
  return new Date(startedAt + tzOffsetMin * 60_000).toLocaleDateString(language, {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
