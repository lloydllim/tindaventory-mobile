import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useMemo } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { MenuButton } from '@/components/side-nav/menu-button';
import { StatCard } from '@/components/stat-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  BottomTabInset,
  ElevatedShadow,
  MaxContentWidth,
  Spacing,
  ThemeColor,
  glowShadow,
  withAlpha,
} from '@/constants/theme';
import type { UserRole } from '@/entities/models/user-role';
import { useTheme } from '@/hooks/use-theme';

const ROLE_LABELS: Record<UserRole, string> = {
  MANAGER: 'Manager',
  INVENTORY: 'Inventory Personnel',
  CASHIER: 'Cashier',
};

/** Matches the web landing page's soft blob recipe (amber-200/40, sky-100/50). */
const BLOB_AMBER = '#FDE68A';
const BLOB_SKY = '#E0F2FE';

type ActionColor = Extract<ThemeColor, 'tint' | 'success' | 'warning' | 'danger' | 'info'>;

type QuickAction = {
  key: string;
  label: string;
  caption: string;
  icon: SymbolViewProps['name'];
  color: ActionColor;
  roles: UserRole[];
};

const QUICK_ACTIONS: QuickAction[] = [
  {
    key: 'new-sale',
    label: 'New Sale',
    caption: 'Start checkout',
    icon: { ios: 'cart.fill', android: 'point_of_sale', web: 'point_of_sale' },
    color: 'success',
    roles: ['MANAGER', 'CASHIER'],
  },
  {
    key: 'stock-in',
    label: 'Stock In',
    caption: 'Receive items',
    icon: { ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' },
    color: 'tint',
    roles: ['MANAGER', 'INVENTORY'],
  },
  {
    key: 'scan',
    label: 'Scan Barcode',
    caption: 'Quick lookup',
    icon: { ios: 'barcode.viewfinder', android: 'barcode_scanner', web: 'barcode_scanner' },
    color: 'info',
    roles: ['MANAGER', 'INVENTORY', 'CASHIER'],
  },
  {
    key: 'products',
    label: 'Products',
    caption: 'Manage catalog',
    icon: { ios: 'shippingbox', android: 'inventory', web: 'inventory' },
    color: 'warning',
    roles: ['MANAGER', 'INVENTORY'],
  },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen() {
  const { currentUser } = useSession();
  const theme = useTheme();
  const safeAreaInsets = useSafeAreaInsets();
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  };

  const contentPlatformStyle = Platform.select({
    android: {
      paddingTop: insets.top,
      paddingLeft: insets.left,
      paddingRight: insets.right,
      paddingBottom: insets.bottom,
    },
    web: {
      paddingTop: Spacing.six,
      paddingBottom: Spacing.four,
    },
  });

  const role = currentUser?.role;
  const actions = useMemo(
    () => QUICK_ACTIONS.filter((action) => !role || action.roles.includes(role)),
    [role],
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <View pointerEvents="none" style={[styles.blobTop, { backgroundColor: withAlpha(BLOB_AMBER, 0.4) }]} />
      <View pointerEvents="none" style={[styles.blobBottom, { backgroundColor: withAlpha(BLOB_SKY, 0.5) }]} />

      <ScrollView
        style={styles.scrollView}
        contentInset={insets}
        contentContainerStyle={[styles.contentContainer, contentPlatformStyle]}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.headerStart}>
              <MenuButton />

              <View style={styles.headerText}>
                <ThemedText type="smallBold" themeColor="tint" style={styles.eyebrow}>
                  {getGreeting().toUpperCase()}
                </ThemedText>
                <ThemedText type="title" style={styles.welcomeText} numberOfLines={1}>
                  {currentUser?.email?.split('@')[0] ?? 'Welcome back'}
                </ThemedText>
                {role ? (
                  <View style={[styles.rolePill, { backgroundColor: withAlpha(theme.tint, 0.14) }]}>
                    <SymbolView
                      name={{ ios: 'person.fill', android: 'person', web: 'person' }}
                      tintColor={theme.tint}
                      size={12}
                    />
                    <ThemedText type="smallBold" themeColor="tint">
                      {ROLE_LABELS[role]}
                    </ThemedText>
                  </View>
                ) : null}
              </View>
            </View>
          </View>

          <View style={styles.statsGrid}>
            <StatCard
              icon={{ ios: 'cart.fill', android: 'point_of_sale', web: 'point_of_sale' }}
              color={theme.success}
              value="₱0.00"
              label="Sales today"
            />
            <StatCard
              icon={{ ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' }}
              color={theme.warning}
              value="0"
              label="Low stock items"
            />
            <StatCard
              icon={{ ios: 'creditcard.fill', android: 'payments', web: 'payments' }}
              color={theme.info}
              value="0"
              label="Transactions today"
            />
            <StatCard
              icon={{ ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' }}
              color={theme.tint}
              value="0"
              label="Products tracked"
            />
          </View>

          {actions.length > 0 ? (
            <View style={styles.section}>
              <View>
                <ThemedText type="heading">Quick actions</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Jump back into your daily flow
                </ThemedText>
              </View>
              <View style={styles.actionsGrid}>
                {actions.map((action) => (
                  <Pressable
                    key={action.key}
                    style={({ pressed }) => [styles.actionTile, pressed && styles.pressed]}>
                    <ThemedView
                      type="backgroundElement"
                      style={[styles.actionCard, ElevatedShadow, { borderColor: withAlpha(theme[action.color], 0.16) }]}>
                      <View
                        style={[
                          styles.iconBadge,
                          glowShadow(theme[action.color]),
                          { backgroundColor: theme[action.color] },
                        ]}>
                        <SymbolView name={action.icon} tintColor="#FFFFFF" size={22} />
                      </View>
                      <View>
                        <ThemedText type="smallBold">{action.label}</ThemedText>
                        <ThemedText type="small" themeColor="textSecondary">
                          {action.caption}
                        </ThemedText>
                      </View>
                    </ThemedView>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  blobTop: {
    position: 'absolute',
    top: -64,
    right: -80,
    height: 256,
    width: 256,
    borderRadius: 128,
  },
  blobBottom: {
    position: 'absolute',
    bottom: -96,
    left: -64,
    height: 288,
    width: 288,
    borderRadius: 144,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    flexGrow: 1,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.five,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
  },
  headerStart: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    flexShrink: 1,
  },
  headerText: {
    gap: Spacing.half,
    flexShrink: 1,
  },
  eyebrow: {
    letterSpacing: 0.6,
  },
  welcomeText: {
    fontSize: 26,
    lineHeight: 32,
    textTransform: 'capitalize',
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    alignSelf: 'flex-start',
    borderRadius: Spacing.five,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    marginTop: Spacing.one,
  },
  pressed: {
    opacity: 0.7,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  section: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  actionTile: {
    flexBasis: '47%',
    flexGrow: 1,
  },
  actionCard: {
    gap: Spacing.two,
    borderRadius: Spacing.four,
    borderWidth: 1,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
});
