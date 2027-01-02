import type { MuscleEntry } from '@wonmyo/core';

/** The closed list of muscles, see docs/design/exercise-library.md §3. */
export const muscles = [
  { id: 'chest', name_en: 'Chest', name_ko: '가슴', region: 'upper', body_side: 'front' },
  {
    id: 'front-delts',
    name_en: 'Front delts',
    name_ko: '전면 삼각근',
    region: 'upper',
    body_side: 'front',
  },
  {
    id: 'side-delts',
    name_en: 'Side delts',
    name_ko: '측면 삼각근',
    region: 'upper',
    body_side: 'both',
  },
  {
    id: 'rear-delts',
    name_en: 'Rear delts',
    name_ko: '후면 삼각근',
    region: 'upper',
    body_side: 'back',
  },
  { id: 'lats', name_en: 'Lats', name_ko: '광배근', region: 'upper', body_side: 'back' },
  {
    id: 'upper-back',
    name_en: 'Upper back',
    name_ko: '등 상부',
    region: 'upper',
    body_side: 'back',
  },
  { id: 'traps', name_en: 'Traps', name_ko: '승모근', region: 'upper', body_side: 'back' },
  { id: 'biceps', name_en: 'Biceps', name_ko: '이두근', region: 'upper', body_side: 'front' },
  { id: 'triceps', name_en: 'Triceps', name_ko: '삼두근', region: 'upper', body_side: 'back' },
  { id: 'forearms', name_en: 'Forearms', name_ko: '전완근', region: 'upper', body_side: 'both' },
  { id: 'abs', name_en: 'Abs', name_ko: '복근', region: 'core', body_side: 'front' },
  { id: 'obliques', name_en: 'Obliques', name_ko: '복사근', region: 'core', body_side: 'front' },
  {
    id: 'lower-back',
    name_en: 'Lower back',
    name_ko: '척추기립근',
    region: 'core',
    body_side: 'back',
  },
  { id: 'quads', name_en: 'Quads', name_ko: '대퇴사두근', region: 'lower', body_side: 'front' },
  {
    id: 'hamstrings',
    name_en: 'Hamstrings',
    name_ko: '햄스트링',
    region: 'lower',
    body_side: 'back',
  },
  { id: 'glutes', name_en: 'Glutes', name_ko: '둔근', region: 'lower', body_side: 'back' },
  { id: 'adductors', name_en: 'Adductors', name_ko: '내전근', region: 'lower', body_side: 'front' },
  { id: 'abductors', name_en: 'Abductors', name_ko: '외전근', region: 'lower', body_side: 'back' },
  { id: 'calves', name_en: 'Calves', name_ko: '종아리', region: 'lower', body_side: 'both' },
] as const satisfies readonly MuscleEntry[];

export type Muscle = (typeof muscles)[number];
export type MuscleId = Muscle['id'];
