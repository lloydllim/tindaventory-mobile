import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { AppHeader } from '@/components/app-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CardShadow, Spacing, withAlpha } from '@/constants/theme';
import { useRefreshOnFocus } from '@/hooks/use-refresh-on-focus';
import { useTheme } from '@/hooks/use-theme';
import { deleteProductController, getProductController } from '@/interface-adapters/controllers/product.controller';
import { queryKeys } from '@/lib/query-client';

function DetailRow({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.detailRow, { borderColor: theme.border }]}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="default">{value}</ThemedText>
    </View>
  );
}

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const { currentUser } = useSession();
  const queryClient = useQueryClient();
  const [isDeleting, setIsDeleting] = useState(false);

  const canEdit = currentUser?.role === 'MANAGER' || currentUser?.role === 'INVENTORY';
  const canDelete = currentUser?.role === 'MANAGER';

  const productQuery = useQuery({
    queryKey: queryKeys.product(id),
    queryFn: () => getProductController(id),
  });
  useRefreshOnFocus(productQuery);

  const product = productQuery.data ?? null;
  const isLoading = productQuery.isPending;
  const notFound = productQuery.data === null || productQuery.isError;

  function confirmDelete() {
    if (!product) return;
    Alert.alert('Delete product', `Delete "${product.name}"? This action cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: handleDelete },
    ]);
  }

  async function handleDelete() {
    if (!product) return;
    setIsDeleting(true);
    const result = await deleteProductController(product.id);
    setIsDeleting(false);
    if (result.success) {
      queryClient.removeQueries({ queryKey: queryKeys.product(product.id) });
      // Movement rows also display the product's name/picture.
      void queryClient.invalidateQueries({ queryKey: queryKeys.products });
      void queryClient.invalidateQueries({ queryKey: queryKeys.stockMovements });
      router.back();
    } else {
      Alert.alert('Could not delete product', result.message ?? 'Something went wrong. Please try again.');
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title={product?.name ?? 'Product'} />

      {isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator color={theme.tint} />
        </View>
      ) : notFound || !product ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary">
            Product not found.
          </ThemedText>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedView style={[styles.imageWrap, { backgroundColor: withAlpha(theme.tint, 0.08) }]}>
            {product.picture ? (
              <Image source={{ uri: product.picture }} style={styles.image} contentFit="cover" />
            ) : (
              <SymbolView
                name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
                tintColor={theme.tint}
                size={40}
              />
            )}
          </ThemedView>

          {product.description ? (
            <ThemedText type="default" themeColor="textSecondary">
              {product.description}
            </ThemedText>
          ) : null}

          <ThemedView type="backgroundElement" style={[styles.detailCard, CardShadow, { borderColor: theme.border }]}>
            <DetailRow label="Barcode" value={product.barcode} />
            <DetailRow label="Price" value={`₱${product.price}`} />
            <DetailRow label="Low stock quantity" value={String(product.lowStockQuantity)} />
          </ThemedView>

          {canEdit ? (
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/inventory/new', params: { productId: product.id, action: 'STOCK_IN' } })}
                style={[styles.actionButton, styles.stockButton, { borderColor: theme.success }]}>
                <ThemedText type="smallBold" themeColor="success">
                  Stock In
                </ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/inventory/new', params: { productId: product.id, action: 'STOCK_OUT' } })}
                style={[styles.actionButton, styles.stockButton, { borderColor: theme.danger }]}>
                <ThemedText type="smallBold" themeColor="danger">
                  Stock Out
                </ThemedText>
              </Pressable>
            </View>
          ) : null}

          {(canEdit || canDelete) ? (
            <View style={styles.actions}>
              {canEdit ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/products/[id]/edit', params: { id: product.id } })}
                  style={[styles.actionButton, { backgroundColor: theme.tint }]}>
                  <ThemedText type="smallBold" style={styles.whiteText}>
                    Edit
                  </ThemedText>
                </Pressable>
              ) : null}
              {canDelete ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={isDeleting}
                  onPress={confirmDelete}
                  style={[styles.actionButton, styles.deleteButton, { borderColor: theme.danger }]}>
                  <ThemedText type="smallBold" themeColor="danger">
                    {isDeleting ? 'Deleting...' : 'Delete'}
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  imageWrap: {
    width: 128,
    height: 128,
    borderRadius: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  detailCard: {
    borderRadius: Spacing.four,
    borderWidth: 1,
    overflow: 'hidden',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Spacing.two,
  },
  deleteButton: {
    borderWidth: 1,
  },
  stockButton: {
    borderWidth: 1,
  },
  whiteText: {
    color: '#FFFFFF',
  },
});
