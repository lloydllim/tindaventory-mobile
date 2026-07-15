import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ElevatedShadow, Spacing, ThemeColor, glowShadow, withAlpha } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Matches the web landing page's soft blob recipe (amber-200/40, sky-100/50). */
const BLOB_AMBER = '#FDE68A';
const BLOB_SKY = '#E0F2FE';

type PlaceholderScreenProps = {
  title: string;
  description?: string;
  icon?: SymbolViewProps['name'];
  color?: Extract<ThemeColor, 'tint' | 'success' | 'warning' | 'danger' | 'info' | 'textSecondary'>;
};

export function PlaceholderScreen({
  title,
  description,
  icon = { ios: 'hourglass', android: 'hourglass_empty', web: 'hourglass_empty' },
  color = 'tint',
}: PlaceholderScreenProps) {
  const theme = useTheme();
  const accent = theme[color];

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <View pointerEvents="none" style={[styles.blobTop, { backgroundColor: withAlpha(BLOB_AMBER, 0.4) }]} />
      <View pointerEvents="none" style={[styles.blobBottom, { backgroundColor: withAlpha(BLOB_SKY, 0.5) }]} />

      <SafeAreaView style={styles.safeArea}>
        <AppHeader title={title} />
        <View style={styles.body}>
          <ThemedView
            type="backgroundElement"
            style={[styles.card, ElevatedShadow, { borderColor: withAlpha(accent, 0.18) }]}>
            <View style={[styles.iconBadge, glowShadow(accent), { backgroundColor: accent }]}>
              <SymbolView name={icon} tintColor="#FFFFFF" size={26} />
            </View>
            <View style={[styles.badgePill, { backgroundColor: withAlpha(accent, 0.14) }]}>
              <ThemedText type="smallBold" style={{ color: accent }}>
                Coming soon
              </ThemedText>
            </View>
            <ThemedText type="heading" style={styles.cardTitle}>
              {title} is on its way
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.caption}>
              {description ?? `We're polishing ${title.toLowerCase()} so it feels as good as the rest of Tindaventory.`}
            </ThemedText>
          </ThemedView>
        </View>
      </SafeAreaView>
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
  safeArea: {
    flex: 1,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  card: {
    alignItems: 'center',
    gap: Spacing.one,
    width: '100%',
    maxWidth: 360,
    borderRadius: Spacing.five,
    borderWidth: 1,
    paddingVertical: Spacing.five,
    paddingHorizontal: Spacing.five,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  badgePill: {
    borderRadius: Spacing.five,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.half,
    marginBottom: Spacing.one,
  },
  cardTitle: {
    textAlign: 'center',
  },
  caption: {
    textAlign: 'center',
  },
});
