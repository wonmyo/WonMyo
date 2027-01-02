import { MAX_REST_SEC, REST_STEP_SEC, stepValue } from '@wonmyo/core';
import { useTheme } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Sheet } from '@/components/sheet';
import { useStrings } from '@/strings';
import { formatRestTime } from '@/strings/format-duration';

import { StepButton } from './stepper';

interface Props {
  /** The exercise. */
  name: string;
  restSec: number;
  onSave: (restSec: number, isDefault: boolean) => void;
  onClose: () => void;
}

/** Changes the rest time of an exercise, docs/design/workout-session.md §5.2. */
export function RestTimeSheet({ name, restSec, onSave, onClose }: Props) {
  const { colors } = useTheme();
  const strings = useStrings();
  const { rest } = strings;
  const [seconds, setSeconds] = useState(restSec);
  const [isDefault, setIsDefault] = useState(false);
  const step = (direction: -1 | 1) =>
    setSeconds((current) => stepValue(current, direction * REST_STEP_SEC, 0, MAX_REST_SEC));

  return (
    <Sheet title={`${name}, ${rest.time}`} onClose={onClose}>
      <View style={styles.row}>
        <StepButton sign="−" label={strings.set.less(rest.time)} onStep={() => step(-1)} />
        <Text accessibilityLiveRegion="polite" style={[styles.time, { color: colors.text }]}>
          {formatRestTime(seconds, strings)}
        </Text>
        <StepButton sign="+" label={strings.set.more(rest.time)} onStep={() => step(1)} />
      </View>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={rest.makeDefault}
        accessibilityState={{ checked: isDefault }}
        onPress={() => setIsDefault(!isDefault)}
        style={styles.choice}
      >
        <View style={[styles.box, { borderColor: colors.text }]}>
          {isDefault && <Text style={[styles.check, { color: colors.text }]}>✓</Text>}
        </View>
        <Text style={[styles.label, { color: colors.text }]}>{rest.makeDefault}</Text>
      </Pressable>
      <Button
        kind="filled"
        label={rest.save}
        onPress={() => {
          onClose();
          onSave(seconds, isDefault);
        }}
      />
      <Button label={strings.common.cancel} onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  time: { flexShrink: 1, fontSize: 30, fontWeight: '700', fontVariant: ['tabular-nums'] },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  box: {
    width: 26,
    height: 26,
    borderWidth: 1.5,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: { fontSize: 17, fontWeight: '700', lineHeight: 22 },
  label: { flex: 1, fontSize: 17 },
});
