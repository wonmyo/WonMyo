import { useTheme } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { useStrings } from '@/strings';

import { Button } from './button';
import { Sheet } from './sheet';

export interface MenuAction {
  label: string;
  onPress: () => void;
  isSelected?: boolean;
}

export interface Menu {
  title: string;
  actions: readonly MenuAction[];
}

/** Choices at the bottom of a full screen. */
export function ActionMenu({ menu, onClose }: { menu: Menu; onClose: () => void }) {
  const { colors } = useTheme();
  const strings = useStrings();
  return (
    <Sheet title={menu.title} onClose={onClose}>
      <ScrollView style={styles.list}>
        {menu.actions.map(({ label, onPress, isSelected }) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: isSelected ?? false }}
            onPress={() => {
              onClose();
              onPress();
            }}
            style={({ pressed }) => [
              styles.action,
              { borderColor: colors.border },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.label, { color: colors.text }]}>
              {isSelected ? `✓ ${label}` : label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <Button label={strings.common.cancel} onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 0 },
  action: {
    minHeight: 52,
    paddingVertical: 10,
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pressed: { opacity: 0.5 },
  label: { fontSize: 17 },
});
