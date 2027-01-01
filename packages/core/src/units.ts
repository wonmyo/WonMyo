import { z } from 'zod';

export const WeightUnit = z.enum(['kg', 'lb']);
export type WeightUnit = z.infer<typeof WeightUnit>;

export const KG_PER_LB = 0.45359237;

/** Converts an entered weight for storage. The result is not rounded (ADR 0005). */
export function toKg(weight: number, unit: WeightUnit): number {
  return unit === 'kg' ? weight : weight * KG_PER_LB;
}

export function fromKg(weightKg: number, unit: WeightUnit): number {
  return unit === 'kg' ? weightKg : weightKg / KG_PER_LB;
}

/** An entered weight for display: up to 2 decimals, no trailing zeros (ADR 0007). */
export function displayWeight(weightKg: number, unit: WeightUnit): number {
  return Math.round(fromKg(weightKg, unit) * 100) / 100;
}
