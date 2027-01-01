import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useStrings } from '@/strings';

export default function SettingsScreen() {
  const strings = useStrings();
  return <PlaceholderScreen title={strings.tabs.settings} text={strings.comingSoon} />;
}
