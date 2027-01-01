import { muscles } from '@wonmyo/exercises';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useStrings } from '@/strings';

export default function ExercisesScreen() {
  const strings = useStrings();
  return (
    <PlaceholderScreen title={strings.tabs.exercises} text={strings.libraryCount(muscles.length)} />
  );
}
