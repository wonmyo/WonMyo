import { useTheme } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStrings } from '@/strings';

import { Button } from './button';

export interface MenuAction {
  label: string;
  onPress: () => void;
  isSelected?: boolean;
}

export interface Menu {
  title: string;
  actions: readonly MenuAction[];
}

/**
 * Choices at the bottom of a full screen. It is part of that screen and not a
 * native dialog, because iOS drops an alert that opens while one closes.
 */
export function ActionMenu({ menu, onClose }: { menu: Menu; onClose: () => void }) {
  const { colors } = useTheme();
  const strings = useStrings();

  const close = useEffectEvent(onClose);
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => subscription.remove();
  }, []);

  return (
    <View style={styles.cover} accessibilityViewIsModal onAccessibilityEscape={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessible={false} />
      <SafeAreaView edges={['bottom']} style={[styles.sheet, { backgroundColor: colors.card }]}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {menu.title}
        </Text>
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
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  sheet: {
    maxHeight: '80%',
    padding: 20,
    gap: 12,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  title: { fontSize: 15, fontWeight: '600' },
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
