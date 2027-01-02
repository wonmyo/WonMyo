import { screen, userEvent } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { prepareDatabase } from '@/db/database';

jest.mock('@/platform/rest-alert', () => jest.requireActual('@/testing/rest-alert'));
jest.mock('expo-localization', () => ({ useLocales: () => [{ languageCode: 'en' }] }));
jest.mock('@/db/database', () => ({
  ...jest.requireActual<typeof import('@/testing/database')>('@/testing/database'),
  prepareDatabase: jest.fn(),
}));

test('no tab opens when the database fails, and trying again can help', async () => {
  jest
    .mocked(prepareDatabase)
    .mockRejectedValueOnce(new Error('disk full'))
    .mockResolvedValueOnce();
  await renderRouter('./src/app', { initialUrl: '/' });

  expect(await screen.findByText('Error: disk full')).toBeTruthy();
  expect(screen.queryByRole('header', { name: 'Workout' })).toBeNull();

  await userEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('header', { name: 'Workout' })).toBeTruthy();
});
