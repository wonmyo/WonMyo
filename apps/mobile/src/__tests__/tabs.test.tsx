import { screen } from '@testing-library/react-native';
import { useLocales, type Locale } from 'expo-localization';
import { renderRouter } from 'expo-router/testing-library';

jest.mock('expo-localization', () => ({ useLocales: jest.fn() }));
jest.mock('@/db/database', () => ({ prepareDatabase: jest.fn(async () => {}) }));

const openApp = async (languageCode: string, initialUrl: string) => {
  jest.mocked(useLocales).mockReturnValue([{ languageCode } as Locale]);
  await renderRouter('./src/app', { initialUrl });
};

test.each([
  ['/', 'Workout'],
  ['/history', 'History'],
  ['/exercises', 'Exercises'],
  ['/settings', 'Settings'],
])('%s opens the tab %s', async (url, title) => {
  await openApp('en', url);
  expect(screen.getByRole('header', { name: title })).toBeTruthy();
});

test('the Exercises tab reads the shared library', async () => {
  await openApp('en', '/exercises');
  expect(screen.getByText('19 muscles in the library')).toBeTruthy();
});

test('texts follow the language of the phone', async () => {
  await openApp('ko', '/exercises');
  expect(screen.getByRole('header', { name: '종목' })).toBeTruthy();
});
