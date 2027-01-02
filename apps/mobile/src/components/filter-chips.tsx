import { useTheme } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

interface Props<T extends string> {
  label: string;
  options: readonly { value: T; label: string }[];
  selected: readonly T[];
  onChange: (selected: T[]) => void;
}

/** One row of choices that scrolls sideways. Several can be on at once. */
export function FilterChips<T extends string>({ label, options, selected, onChange }: Props<T>) {
  const { colors } = useTheme();
  return (
    <View accessibilityLabel={label}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.row}
      >
        {options.map((option) => {
          const isSelected = selected.includes(option.value);
          return (
            <Pressable
              key={option.value}
              accessibilityRole="checkbox"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: isSelected }}
              onPress={() =>
                onChange(
                  isSelected
                    ? selected.filter((value) => value !== option.value)
                    : [...selected, option.value],
                )
              }
              style={styles.touchArea}
            >
              <View
                style={[
                  styles.chip,
                  { borderColor: colors.border, backgroundColor: colors.card },
                  isSelected && { borderColor: colors.text, backgroundColor: colors.text },
                ]}
              >
                <Text
                  style={[styles.text, { color: isSelected ? colors.background : colors.text }]}
                >
                  {isSelected ? `✓ ${option.label}` : option.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 20, gap: 8 },
  touchArea: { minHeight: 48, minWidth: 48, paddingVertical: 4, justifyContent: 'center' },
  chip: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7 },
  text: { fontSize: 15, lineHeight: 20, textAlign: 'center' },
});
