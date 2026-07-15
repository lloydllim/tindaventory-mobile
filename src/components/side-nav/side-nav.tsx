import Constants from 'expo-constants';
import { useRouter, usePathname, type Href } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { useSideNav } from '@/components/side-nav/side-nav-provider';
import { ThemedText } from '@/components/themed-text';
import { Spacing, glowShadow, withAlpha } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const SPRING_CONFIG = { damping: 32, stiffness: 260, mass: 0.9 };

type NavItem = {
  label: string;
  route: Href;
  icon: SymbolViewProps['name'];
};

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', route: '/', icon: { ios: 'gauge', android: 'space_dashboard', web: 'space_dashboard' } },
  { label: 'Products', route: '/products', icon: { ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' } },
  { label: 'Staff', route: '/staff', icon: { ios: 'person.2.fill', android: 'groups', web: 'groups' } },
  { label: 'Inventory', route: '/inventory', icon: { ios: 'archivebox.fill', android: 'inventory', web: 'inventory' } },
  { label: 'Sales', route: '/sales', icon: { ios: 'cart.fill', android: 'point_of_sale', web: 'point_of_sale' } },
  { label: 'Settings', route: '/settings', icon: { ios: 'gearshape.fill', android: 'settings', web: 'settings' } },
];

const LOGOUT_ICON: SymbolViewProps['name'] = {
  ios: 'rectangle.portrait.and.arrow.right',
  android: 'logout',
  web: 'logout',
};

const appVersion = Constants.expoConfig?.version ?? '0.0.0';

export function SideNav() {
  const theme = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { isOpen, close } = useSideNav();
  const { signOut } = useSession();
  const { width: windowWidth } = useWindowDimensions();

  const drawerWidth = Math.min(320, windowWidth * 0.82);
  const translateX = useSharedValue(-drawerWidth);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      translateX.value = isOpen ? 0 : -drawerWidth;
      return;
    }
    translateX.value = withSpring(isOpen ? 0 : -drawerWidth, SPRING_CONFIG);
  }, [isOpen, drawerWidth, translateX]);

  const dragStartX = useSharedValue(0);

  const dragGesture = Gesture.Pan()
    .onStart(() => {
      dragStartX.value = translateX.value;
    })
    .onUpdate((event) => {
      const next = dragStartX.value + event.translationX;
      translateX.value = Math.min(0, Math.max(-drawerWidth, next));
    })
    .onEnd((event) => {
      const shouldOpen = translateX.value > -drawerWidth / 2 || event.velocityX > 500;
      translateX.value = withSpring(shouldOpen ? 0 : -drawerWidth, SPRING_CONFIG);
      if (!shouldOpen) {
        close();
      }
    });

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [-drawerWidth, 0], [0, 0.5], Extrapolation.CLAMP),
  }));

  function navigateTo(route: Href) {
    close();
    router.push(route);
  }

  function handleLogout() {
    close();
    signOut();
  }

  return (
    <>
      <AnimatedPressable
        accessibilityElementsHidden={!isOpen}
        importantForAccessibility={isOpen ? 'yes' : 'no-hide-descendants'}
        onPress={close}
        pointerEvents={isOpen ? 'auto' : 'none'}
        style={[styles.backdrop, backdropStyle]}
      />

      <GestureDetector gesture={dragGesture}>
        <Animated.View
          pointerEvents={isOpen ? 'auto' : 'none'}
          style={[
            styles.panel,
            { width: drawerWidth, backgroundColor: theme.backgroundElement, paddingTop: insets.top + Spacing.three },
            panelStyle,
          ]}>
          <View style={styles.brandRow}>
            <View style={[styles.brandMark, glowShadow(theme.tint), { backgroundColor: theme.tint }]}>
              <ThemedText type="smallBold" style={styles.brandMarkText}>
                T
              </ThemedText>
            </View>
            <View>
              <ThemedText type="heading">
                Tinda<ThemedText type="heading" themeColor="tint">ventory</ThemedText>
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Inventory &amp; POS
              </ThemedText>
            </View>
          </View>

          <View style={styles.items}>
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.route;
              return (
                <Pressable
                  key={item.label}
                  accessibilityRole="button"
                  onPress={() => navigateTo(item.route)}
                  style={({ pressed }) => [
                    styles.item,
                    active && { backgroundColor: withAlpha(theme.tint, 0.14) },
                    pressed && !active && { backgroundColor: theme.background },
                  ]}>
                  {active ? <View style={[styles.activeBar, { backgroundColor: theme.tint }]} /> : null}
                  <View
                    style={[
                      styles.itemIconBadge,
                      active && { backgroundColor: withAlpha(theme.tint, 0.16) },
                    ]}>
                    <SymbolView
                      name={item.icon}
                      size={19}
                      tintColor={active ? theme.tint : theme.textSecondary}
                    />
                  </View>
                  <ThemedText
                    type="default"
                    themeColor={active ? 'tint' : 'text'}
                    style={[active && styles.itemLabelActive]}>
                    {item.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <Pressable
            accessibilityRole="button"
            onPress={handleLogout}
            style={({ pressed }) => [styles.item, pressed && { backgroundColor: withAlpha(theme.danger, 0.12) }]}>
            <View style={styles.itemIconBadge}>
              <SymbolView name={LOGOUT_ICON} size={19} tintColor={theme.danger} />
            </View>
            <ThemedText type="default" themeColor="danger">
              Logout
            </ThemedText>
          </Pressable>

          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={[styles.version, { paddingBottom: insets.bottom + Spacing.two }]}>
            v{appVersion}
          </ThemedText>
        </Animated.View>
      </GestureDetector>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000000',
    zIndex: 10,
  },
  panel: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    zIndex: 11,
    paddingHorizontal: Spacing.three,
    borderTopRightRadius: Spacing.four,
    borderBottomRightRadius: Spacing.four,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    marginBottom: Spacing.five,
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  items: {
    gap: Spacing.one,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    borderRadius: 14,
    overflow: 'hidden',
  },
  activeBar: {
    position: 'absolute',
    left: 0,
    top: Spacing.two,
    bottom: Spacing.two,
    width: 3,
    borderRadius: 2,
  },
  itemIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemLabelActive: {
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: Spacing.two,
  },
  version: {
    marginTop: 'auto',
    textAlign: 'center',
  },
});
