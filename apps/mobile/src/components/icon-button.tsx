import { useTheme } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Platform, Pressable, StyleSheet, useWindowDimensions } from 'react-native';

const SIZE = 22;

const icons = {
  minimise: { ios: 'chevron.down', android: 'keyboard_arrow_down' },
  close: { ios: 'xmark', android: 'close' },
  more: { ios: 'ellipsis', android: 'more_horiz' },
} satisfies Record<string, SymbolViewProps['name']>;

interface Props {
  icon: keyof typeof icons;
  label: string;
  onPress: () => void;
}

export function IconButton({ icon, label, onPress }: Props) {
  const { colors } = useTheme();
  // On Android the symbol is a text glyph that grows with the font size setting,
  // so its box has to grow too, or the glyph is cut off.
  const { fontScale } = useWindowDimensions();
  const box = Platform.OS === 'android' ? SIZE * fontScale : SIZE;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <SymbolView
        name={icons[icon]}
        size={SIZE}
        tintColor={colors.text}
        style={{ width: box, height: box }}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.5 },
});
