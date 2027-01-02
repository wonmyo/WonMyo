import { ExerciseLibrary } from '@/components/exercise-library';
import { ExerciseRow } from '@/components/exercise-row';
import { TabScreen } from '@/components/tab-screen';
import { useStrings } from '@/strings';

/** docs/design/screens.md §5.1. Creating custom exercises follows. */
export default function ExercisesScreen() {
  const strings = useStrings();
  return (
    <TabScreen title={strings.tabs.exercises}>
      <ExerciseLibrary renderExercise={(exercise) => <ExerciseRow exercise={exercise} />} />
    </TabScreen>
  );
}
