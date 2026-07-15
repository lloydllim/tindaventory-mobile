import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { StockBadge } from '@/components/stock-badge';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ElevatedShadow, Spacing, withAlpha } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ProductListItemViewModel } from '@/interface-adapters/presenters/product-presenter';

type ProductCardProps = {
  product: ProductListItemViewModel;
  onPress: () => void;
};

export function ProductCard({ product, onPress }: ProductCardProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}>
      <ThemedView type="backgroundElement" style={[styles.card, ElevatedShadow, { borderColor: theme.border }]}>
        <View style={[styles.imageWrap, { backgroundColor: withAlpha(theme.tint, 0.08) }]}>
          {product.picture ? (
            <Image source={{ uri: product.picture }} style={styles.image} contentFit="cover" />
          ) : (
            <SymbolView
              name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
              tintColor={theme.tint}
              size={28}
            />
          )}
        </View>
        <View style={styles.body}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {product.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            ₱{product.price}
          </ThemedText>
          <StockBadge quantityOnHand={product.quantityOnHand} lowStockQuantity={product.lowStockQuantity} />
        </View>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    flexBasis: '47%',
    flexGrow: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  card: {
    borderRadius: Spacing.four,
    borderWidth: 1,
    overflow: 'hidden',
  },
  imageWrap: {
    aspectRatio: 1.3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  body: {
    gap: Spacing.one,
    padding: Spacing.three,
  },
});
