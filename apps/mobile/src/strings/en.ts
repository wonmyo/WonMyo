import type { Equipment } from '@wonmyo/core';

export const en = {
  tabs: {
    workout: 'Workout',
    history: 'History',
    exercises: 'Exercises',
    settings: 'Settings',
  },
  databaseError: {
    title: 'Your data could not be opened',
    text: 'The app has not changed or deleted anything.',
    retry: 'Try again',
  },
  comingSoon: 'Not built yet',
  library: {
    search: 'Search exercises',
    muscleFilter: 'Filter by muscle',
    equipmentFilter: 'Filter by equipment',
    secondaryMatches: 'Also trained by',
    noMatch: 'No exercise found',
    lastDone: (date: string) => `Last done ${date}`,
  },
  equipment: {
    barbell: 'Barbell',
    dumbbell: 'Dumbbell',
    machine: 'Machine',
    cable: 'Cable',
    bodyweight: 'Bodyweight',
    other: 'Other',
  } satisfies Record<Equipment, string>,
};

export type Strings = typeof en;
