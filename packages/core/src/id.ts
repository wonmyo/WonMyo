/**
 * Turns a random UUID (v4) into a time-ordered one (v7): the first 48 bits
 * become the time, the version changes, and the random bits stay. Random bytes
 * and time come from the caller, because this package has access to neither.
 */
export function toUuidV7(randomUuid: string, now: number): string {
  const time = now.toString(16).padStart(12, '0');
  return `${time.slice(0, 8)}-${time.slice(8)}-7${randomUuid.slice(15)}`;
}
