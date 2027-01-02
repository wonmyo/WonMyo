import { useTheme } from 'expo-router';
import { useEffect, useEffectEvent, type PropsWithChildren } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * A panel at the bottom of a full screen. It is part of that screen and not a
 * native dialog, because iOS drops an alert that opens while one closes.
 */
export function Sheet({
  title,
  onClose,
  children,
}: PropsWithChildren<{ title: string; onClose: () => void }>) {
  const { colors } = useTheme();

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
          {title}
        </Text>
        {children}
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
});
