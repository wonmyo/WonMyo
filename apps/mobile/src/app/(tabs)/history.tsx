import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useStrings } from '@/strings';

export default function HistoryScreen() {
  const strings = useStrings();
  return <PlaceholderScreen title={strings.tabs.history} text={strings.comingSoon} />;
}
