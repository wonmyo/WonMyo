import { useTheme } from 'expo-router';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

interface Props {
  label: string;
  onPress: () => void;
  /** `filled` for the main action of a screen, `plain` for a text button. */
  kind?: 'filled' | 'outlined' | 'plain';
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  kind = 'outlined',
  disabled = false,
  accessibilityLabel,
  style,
}: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === 'filled' && { backgroundColor: colors.text },
        kind === 'outlined' && [
          styles.outlined,
          { borderColor: colors.border, backgroundColor: colors.card },
        ],
        (pressed || disabled) && styles.faded,
        style,
      ]}
    >
      <Text style={[styles.label, { color: kind === 'filled' ? colors.background : colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlined: { borderWidth: 1 },
  faded: { opacity: 0.5 },
  label: { fontSize: 17, fontWeight: '600', textAlign: 'center' },
});
