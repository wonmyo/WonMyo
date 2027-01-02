import { useTheme } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { TabScreen } from './tab-screen';

interface Props {
  title: string;
  text: string;
}

/** Stands in for a screen of docs/design/screens.md until it is built. */
export function PlaceholderScreen({ title, text }: Props) {
  const { colors } = useTheme();
  return (
    <TabScreen title={title}>
      <Text style={[styles.text, { color: colors.text }]}>{text}</Text>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 17, paddingHorizontal: 20, paddingVertical: 8 },
});
