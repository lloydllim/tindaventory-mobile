import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing, withAlpha } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type StockBadgeProps = {
  quantityOnHand: number;
  lowStockQuantity: number;
};

/** Rose/amber/emerald badge matching the web catalog's stock-on-hand indicator. */
export function StockBadge({ quantityOnHand, lowStockQuantity }: StockBadgeProps) {
  const theme = useTheme();
  const color = quantityOnHand <= 0 ? theme.danger : quantityOnHand <= lowStockQuantity ? theme.warning : theme.success;
  const label = quantityOnHand <= 0 ? 'Out of stock' : `${quantityOnHand} in stock`;

  return (
    <View style={[styles.badge, { backgroundColor: withAlpha(color, 0.14) }]}>
      <ThemedText type="smallBold" style={{ color }}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: Spacing.five,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
});
