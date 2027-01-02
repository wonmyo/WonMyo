import { useTheme } from 'expo-router';
import { useEffect, useEffectEvent, useState, type RefObject } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';

import { useErrorColor } from '@/hooks/use-error-color';
import { useStrings } from '@/strings';

interface Props {
  /** What is entered, for screen readers. */
  field: string;
  /** Shown next to the number. */
  unit: string;
  text: string;
  onChangeText: (text: string) => void;
  onStep: (direction: -1 | 1) => void;
  /** Says what is wrong with the value, if anything. */
  error: string | null;
  inputRef?: RefObject<TextInputInstance | null>;
  input: TextInputProps;
}

/** A number with large `-` and `+` buttons (docs/design/screens.md §3.3). */
export function Stepper({
  field,
  unit,
  text,
  onChangeText,
  onStep,
  error,
  inputRef,
  input,
}: Props) {
  const { colors } = useTheme();
  const errorColor = useErrorColor();
  const { set } = useStrings();
  // With very large text there is no room for the buttons beside the number.
  const isStacked = useWindowDimensions().fontScale >= 1.6;

  const value = (
    <View style={styles.value}>
      <TextInput
        ref={inputRef}
        value={text}
        onChangeText={onChangeText}
        placeholder="–"
        placeholderTextColor={colors.text}
        selectTextOnFocus
        accessibilityLabel={`${field}, ${unit}`}
        style={[
          styles.input,
          { color: colors.text, borderColor: error === null ? colors.border : errorColor },
        ]}
        {...input}
      />
      <Text style={[styles.unit, { color: colors.text }]}>{unit}</Text>
    </View>
  );

  return (
    <View style={styles.stepper}>
      {isStacked && value}
      <View style={styles.row}>
        <StepButton sign="−" label={set.less(field)} onStep={() => onStep(-1)} />
        {!isStacked && value}
        <StepButton sign="+" label={set.more(field)} onStep={() => onStep(1)} />
      </View>
      {error !== null && (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: errorColor }]}>
          {error}
        </Text>
      )}
    </View>
  );
}

/** One step for a tap, and repeated steps while it is held. */
export function StepButton({
  sign,
  label,
  onStep,
}: {
  sign: string;
  label: string;
  onStep: () => void;
}) {
  const { colors } = useTheme();
  const [isHeld, setIsHeld] = useState(false);
  const step = useEffectEvent(onStep);
  useEffect(() => {
    if (!isHeld) return;
    const timer = setInterval(() => step(), 120);
    return () => clearInterval(timer);
  }, [isHeld]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onStep}
      onLongPress={() => setIsHeld(true)}
      onPressOut={() => setIsHeld(false)}
      style={({ pressed }) => [
        styles.button,
        { borderColor: colors.border, backgroundColor: colors.background },
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.sign, { color: colors.text }]}>{sign}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stepper: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  value: { flexShrink: 1, flexGrow: 1, alignItems: 'center', gap: 2 },
  input: {
    alignSelf: 'stretch',
    minHeight: 56,
    borderBottomWidth: 1,
    paddingVertical: 0,
    fontSize: 30,
    fontWeight: '700',
    textAlign: 'center',
  },
  unit: { fontSize: 14, textAlign: 'center' },
  button: {
    width: 72,
    minHeight: 56,
    borderWidth: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.5 },
  sign: { fontSize: 28, fontWeight: '500' },
  error: { fontSize: 14, textAlign: 'center' },
});
