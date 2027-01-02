import { useTheme } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { askForAlerts, useAlertPermission } from '@/hooks/use-alert-permission';
import { useAlertQuestion } from '@/hooks/use-rest-alert';
import { useStrings } from '@/strings';

import { Button } from './button';

/** Says that rest alerts are missing or may be late, once the app has asked for them. */
export function RestAlertNotice() {
  const { colors } = useTheme();
  const { rest } = useStrings();
  const permission = useAlertPermission();
  const [wasAsked] = useAlertQuestion();
  if (permission === null || permission === 'granted') return null;
  if (permission === 'undetermined' && !wasAsked) return null;
  return (
    <View style={[styles.notice, { borderColor: colors.border }]}>
      <Text style={[styles.text, { color: colors.text }]}>
        {permission === 'inexact' ? rest.inexact : rest.notAllowed}
      </Text>
      <Button label={rest.turnOn} onPress={() => void askForAlerts(rest.alerts)} />
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  text: { flexGrow: 1, flexShrink: 1, flexBasis: 200, fontSize: 15 },
});
