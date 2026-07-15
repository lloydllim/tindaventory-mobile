import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet } from 'react-native';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

import { ElevatedShadow, Spacing, withAlpha } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type StatCardProps = {
  icon: SymbolViewProps['name'];
  color: string;
  value: string;
  label: string;
  caption?: string;
};

export function StatCard({ icon, color, value, label, caption }: StatCardProps) {
  const theme = useTheme();

  return (
    <ThemedView
      type="backgroundElement"
      style={[styles.card, ElevatedShadow, { borderColor: withAlpha(color, 0.16) }]}>
      <ThemedView style={[styles.accentBar, { backgroundColor: color }]} />
      <ThemedView style={[styles.iconBadge, { backgroundColor: withAlpha(color, 0.16) }]}>
        <SymbolView name={icon} tintColor={color} size={20} />
      </ThemedView>
      <ThemedText type="subtitle" style={styles.value}>
        {value}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      {caption ? (
        <ThemedText type="smallBold" style={{ color }}>
          {caption}
        </ThemedText>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    flexBasis: '47%',
    flexGrow: 1,
    gap: Spacing.half,
    borderRadius: Spacing.four,
    borderWidth: 1,
    padding: Spacing.four,
    overflow: 'hidden',
  },
  accentBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  value: {
    fontSize: 28,
    lineHeight: 32,
  },
});
