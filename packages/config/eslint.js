import js from '@eslint/js';
import tseslint from 'typescript-eslint';

/** Rules for every TypeScript package. The app adds the Expo rules on top. */
export const base = tseslint.config(
  { ignores: ['dist/', 'coverage/', '.turbo/'] },
  js.configs.recommended,
  tseslint.configs.recommended,
);

/**
 * Rules for `packages/core`: pure functions only. "Now" is always an argument,
 * see docs/ARCHITECTURE.md, rule 4.
 */
export const pure = tseslint.config(base, {
  files: ['src/**/*.ts'],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: "MemberExpression[object.name='Date'][property.name='now']",
        message: 'Pass the current time in as an argument.',
      },
      {
        selector: "NewExpression[callee.name='Date'][arguments.length=0]",
        message: 'Pass the current time in as an argument.',
      },
      {
        selector: "MemberExpression[object.name='Math'][property.name='random']",
        message: 'Pass random values in as an argument.',
      },
    ],
    'no-restricted-imports': [
      'error',
      { patterns: ['@wonmyo/*', 'node:*', 'react', 'react-native', 'expo*'] },
    ],
  },
});
