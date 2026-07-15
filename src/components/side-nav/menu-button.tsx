import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { useSideNav } from '@/components/side-nav/side-nav-provider';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function MenuButton() {
  const theme = useTheme();
  const { isOpen, toggle } = useSideNav();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isOpen ? 'Close menu' : 'Open menu'}
      hitSlop={Spacing.two}
      onPress={toggle}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <SymbolView
        name={
          isOpen
            ? { ios: 'xmark', android: 'close', web: 'close' }
            : { ios: 'line.3.horizontal', android: 'menu', web: 'menu' }
        }
        size={22}
        tintColor={theme.text}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: Spacing.five,
    height: Spacing.five,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
