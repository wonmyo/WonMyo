import { toUuidV7 } from '@wonmyo/core';
import { uuid } from 'expo';

/** An ID for a new row of user data. The random part comes from the system. */
export function newId(): string {
  return toUuidV7(uuid.v4(), Date.now());
}
