import type { Equipment, SetType } from '@wonmyo/core';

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
    picker: 'Add exercises',
    add: (count: number) => (count === 0 ? 'Add' : `Add ${count}`),
  },
  common: { cancel: 'Cancel', close: 'Close', done: 'Done', more: 'More', next: 'Next' },
  workout: {
    name: 'Workout',
    start: 'Start empty workout',
    resume: 'Resume',
    minimise: 'Minimise workout',
    elapsed: (time: string) => `Time ${time}`,
    empty: 'Add your first exercise.',
    addExercise: 'Add exercise',
    addSet: 'Add set',
    notSaved: 'This could not be saved.',
    retry: 'Try again',
    undo: 'Undo',
    inProgress: {
      title: 'A workout is already in progress',
      finishFirst: 'Finish it first',
    },
    finish: {
      action: 'Finish',
      title: 'Finish workout?',
      openSets: (count: number) =>
        count === 1
          ? '1 set is still open and will be removed.'
          : `${count} sets are still open and will be removed.`,
      nothingDone: 'No set is completed yet, so there is nothing to save.',
      keepGoing: 'Keep going',
    },
    discard: {
      action: 'Discard workout',
      title: 'Discard this workout?',
      text: (count: number) =>
        count === 0
          ? 'No set is completed yet.'
          : count === 1
            ? '1 completed set will be deleted.'
            : `${count} completed sets will be deleted.`,
    },
    forgotten: {
      title: 'Is this workout still going on?',
      text: 'The last activity was more than 4 hours ago.',
      finish: 'Finish at the last set',
      keep: 'Continue',
    },
    exerciseMenu: {
      restTime: (time: string) => `Rest time: ${time}`,
      moveUp: 'Move up',
      moveDown: 'Move down',
      delete: 'Delete exercise',
      deleted: 'Exercise deleted',
    },
  },
  rest: {
    left: (time: string) => `Rest ${time}`,
    over: 'Rest over',
    overFor: (time: string) => `Rest over +${time}`,
    skip: 'Skip',
    less: (seconds: number) => `Rest ${seconds} seconds less`,
    more: (seconds: number) => `Rest ${seconds} seconds more`,
    started: (seconds: number) => `Rest, ${seconds} seconds`,
    next: (exercise: string, set: string) => `Next: ${exercise}, ${set}`,
    nothingNext: 'Back to your workout',
    time: 'Rest time',
    off: 'Off',
    makeDefault: 'Always use for this exercise',
    save: 'Save',
    alerts: 'Rest alerts',
    ask: {
      title: 'Get an alert when the rest is over?',
      text: 'WonMyo can then tell you even if the phone is locked. It sends no other notifications.',
      allow: 'Continue',
      later: 'Not now',
    },
    notAllowed: 'Rest alerts are off. Keep the app open to notice the end of a rest.',
    inexact: 'Rest alerts may come late. Allow alarms and reminders for WonMyo.',
    turnOn: 'Turn on',
  },
  set: {
    title: (number: number) => `Set ${number}`,
    type: {
      warmup: 'Warm-up',
      working: 'Working set',
      drop: 'Drop set',
      failure: 'To failure',
    } satisfies Record<SetType, string>,
    complete: 'Complete set',
    undoComplete: 'Undo complete',
    completed: 'completed',
    open: 'open',
    addDrop: 'Add drop set',
    delete: 'Delete set',
    deleted: 'Set deleted',
    menu: (set: string) => `${set}, options`,
    lastTime: (values: string) => `Last time: ${values}`,
    firstTime: 'First time',
    weight: 'Weight',
    repsField: 'Reps',
    reps: 'reps',
    repsPerSide: 'reps per side',
    repsCount: (count: number) => (count === 1 ? '1 rep' : `${count} reps`),
    less: (field: string) => `Less: ${field}`,
    more: (field: string) => `More: ${field}`,
    unit: {
      total: (unit: string) => unit,
      perDumbbell: (unit: string) => `${unit} per dumbbell`,
      perSide: (unit: string) => `${unit} per side`,
      added: (unit: string) => `${unit} added`,
      help: (unit: string) => `${unit} help`,
    },
    weightError: (max: string) => `Enter a weight from 0 to ${max}.`,
    repsError: (max: number) => `Enter a whole number from 1 to ${max}.`,
  },
  summary: {
    title: 'Workout saved',
    duration: 'Duration',
    sets: 'Sets',
    volume: 'Volume',
  },
  duration: {
    underOneMinute: '< 1 min',
    minutes: (minutes: number) => `${minutes} min`,
    hours: (hours: number, minutes: number) => `${hours} h ${minutes} min`,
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
