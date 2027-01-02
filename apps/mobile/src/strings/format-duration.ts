import type { Strings } from './en';

/** A finished duration, such as "58 min" or "1 h 12 min". */
export function formatDuration(seconds: number, { duration }: Strings): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return duration.underOneMinute;
  if (minutes < 60) return duration.minutes(minutes);
  return duration.hours(Math.floor(minutes / 60), minutes % 60);
}

/** A running duration, such as "32:14" or "1:02:14". */
export function formatElapsed(milliseconds: number): string {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const two = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const rest = two(seconds % 60);
  return hours > 0 ? `${hours}:${two(minutes)}:${rest}` : `${minutes}:${rest}`;
}

/** The rest time of an exercise, such as "2:00". */
export function formatRestTime(seconds: number, { rest }: Strings): string {
  return seconds === 0 ? rest.off : formatElapsed(seconds * 1000);
}
