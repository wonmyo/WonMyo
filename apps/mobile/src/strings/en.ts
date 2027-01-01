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
  libraryCount: (muscles: number) => `${muscles} muscles in the library`,
};

export type Strings = typeof en;
