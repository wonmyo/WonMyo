import { z } from 'zod';

// Fixed lists from docs/design/data-model.md. The database, the exercise
// library and the exports all use these definitions.

export const Equipment = z.enum(['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'other']);
export type Equipment = z.infer<typeof Equipment>;

export const MovementPattern = z.enum(['push', 'pull', 'hinge', 'squat', 'other']);
export type MovementPattern = z.infer<typeof MovementPattern>;

/** What the entered weight means, see docs/design/calculations.md §4. */
export const LoadType = z.enum(['external', 'bodyweight', 'assisted']);
export type LoadType = z.infer<typeof LoadType>;

/** How many times the entered weight is moved for each entered rep. */
export const VolumeFactor = z.literal([1, 2, 4]);
export type VolumeFactor = z.infer<typeof VolumeFactor>;

export const SetType = z.enum(['warmup', 'working', 'drop', 'failure']);
export type SetType = z.infer<typeof SetType>;

export const MuscleRole = z.enum(['primary', 'secondary']);
export type MuscleRole = z.infer<typeof MuscleRole>;

/** Where a muscle appears on the body figure. */
export const BodySide = z.enum(['front', 'back', 'both']);
export type BodySide = z.infer<typeof BodySide>;

export const BodyRegion = z.enum(['upper', 'lower', 'core']);
export type BodyRegion = z.infer<typeof BodyRegion>;

/** `manual` means the workout was entered afterwards. */
export const SessionSource = z.enum(['live', 'manual']);
export type SessionSource = z.infer<typeof SessionSource>;
