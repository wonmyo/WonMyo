import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useStrings } from '@/strings';

export default function WorkoutScreen() {
  const strings = useStrings();
  return <PlaceholderScreen title={strings.tabs.workout} text={strings.comingSoon} />;
}
