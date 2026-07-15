import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { AppHeader } from '@/components/app-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ElevatedShadow, Spacing, glowShadow, withAlpha } from '@/constants/theme';
import { useRefreshOnFocus } from '@/hooks/use-refresh-on-focus';
import { useTheme } from '@/hooks/use-theme';
import { listStockMovementsController } from '@/interface-adapters/controllers/stock-movement.controller';
import { listProductsController } from '@/interface-adapters/controllers/product.controller';
import type { StockMovementListItemViewModel } from '@/interface-adapters/presenters/stock-movement-presenter';
import { queryKeys } from '@/lib/query-client';

function MovementRow({ movement, onPress }: { movement: StockMovementListItemViewModel; onPress: () => void }) {
  const theme = useTheme();
  const isStockIn = movement.action === 'STOCK_IN';
  const color = isStockIn ? theme.success : theme.danger;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <ThemedView type="backgroundElement" style={[styles.rowCard, ElevatedShadow, { borderColor: theme.border }]}>
        <View style={[styles.thumb, { backgroundColor: withAlpha(theme.tint, 0.08) }]}>
          {movement.productPicture ? (
            <Image source={{ uri: movement.productPicture }} style={styles.thumbImage} contentFit="cover" />
          ) : (
            <SymbolView
              name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
              tintColor={theme.tint}
              size={20}
            />
          )}
        </View>

        <View style={styles.rowBody}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {movement.productName}
          </ThemedText>
          {movement.remarks ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {movement.remarks}
            </ThemedText>
          ) : null}
        </View>

        <View style={styles.rowEnd}>
          <View style={[styles.actionPill, { backgroundColor: withAlpha(color, 0.14) }]}>
            <SymbolView
              name={
                isStockIn
                  ? { ios: 'arrow.down', android: 'arrow_downward', web: 'arrow_downward' }
                  : { ios: 'arrow.up', android: 'arrow_upward', web: 'arrow_upward' }
              }
              tintColor={color}
              size={12}
            />
            <ThemedText type="smallBold" style={{ color }}>
              {isStockIn ? 'Stock In' : 'Stock Out'}
            </ThemedText>
          </View>
          <ThemedText type="smallBold">{isStockIn ? `+${movement.quantity}` : `-${movement.quantity}`}</ThemedText>
        </View>
      </ThemedView>
    </Pressable>
  );
}

export default function InventoryScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { currentUser } = useSession();

  const canCreate = currentUser?.role === 'MANAGER' || currentUser?.role === 'INVENTORY';

  const movementsQuery = useQuery({
    queryKey: queryKeys.stockMovements,
    queryFn: listStockMovementsController,
  });
  const productsQuery = useQuery({
    queryKey: queryKeys.products,
    queryFn: listProductsController,
  });
  useRefreshOnFocus(movementsQuery);
  useRefreshOnFocus(productsQuery);

  const movements = movementsQuery.data ?? [];
  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);
  const productCount = products.length;
  const lowStockCount = useMemo(
    () => products.filter((p) => p.quantityOnHand > 0 && p.quantityOnHand <= p.lowStockQuantity).length,
    [products]
  );
  const criticalStockCount = useMemo(() => products.filter((p) => p.quantityOnHand <= 0).length, [products]);

  const isLoading = movementsQuery.isPending || productsQuery.isPending;
  const hasError =
    (movementsQuery.isError && movementsQuery.data === undefined) ||
    (productsQuery.isError && productsQuery.data === undefined);
  const refresh = () => {
    movementsQuery.refetch();
    productsQuery.refetch();
  };

  const canAddMovement = canCreate && productCount > 0;
  const addHint = useMemo(() => {
    if (!canCreate) return null;
    if (productCount === 0) return 'Create atleast one product';
    return null;
  }, [canCreate, productCount]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title="Inventory" subtitle={`${movements.length} movement${movements.length === 1 ? '' : 's'}`} />

      {isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator color={theme.tint} />
        </View>
      ) : hasError ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="danger">
            Something went wrong. Please try again.
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={movements}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshing={movementsQuery.isRefetching || productsQuery.isRefetching}
          onRefresh={refresh}
          ListHeaderComponent={
            <View style={styles.summaryRow}>
              <ThemedView type="backgroundElement" style={[styles.summaryTile, ElevatedShadow, { borderColor: withAlpha(theme.warning, 0.16) }]}>
                <ThemedText type="subtitle" themeColor="warning" style={styles.summaryValue}>
                  {lowStockCount}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Low stock
                </ThemedText>
              </ThemedView>
              <ThemedView type="backgroundElement" style={[styles.summaryTile, ElevatedShadow, { borderColor: withAlpha(theme.danger, 0.16) }]}>
                <ThemedText type="subtitle" themeColor="danger" style={styles.summaryValue}>
                  {criticalStockCount}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Critical
                </ThemedText>
              </ThemedView>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.centerFill}>
              <ThemedText type="small" themeColor="textSecondary">
                No stock movements yet.
              </ThemedText>
            </View>
          }
          renderItem={({ item }) => (
            <MovementRow movement={item} onPress={() => router.push({ pathname: '/inventory/[id]', params: { id: item.id } })} />
          )}
        />
      )}

      {canCreate ? (
        <View style={[styles.fabWrap, { paddingBottom: Spacing.four }]}>
          <Pressable
            accessibilityRole="button"
            disabled={!canAddMovement}
            onPress={() => router.push('/inventory/new')}
            style={[
              styles.fab,
              glowShadow(theme.tint),
              { backgroundColor: canAddMovement ? theme.tint : withAlpha(theme.tint, 0.4) },
            ]}>
            <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor="#FFFFFF" size={20} />
            <ThemedText type="smallBold" style={styles.whiteText}>
              Add Movement
            </ThemedText>
          </Pressable>
          {addHint ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.fabHint}>
              {addHint}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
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
  listContent: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    marginBottom: Spacing.three,
  },
  summaryTile: {
    flex: 1,
    alignItems: 'center',
    borderRadius: Spacing.four,
    borderWidth: 1,
    paddingVertical: Spacing.three,
  },
  summaryValue: {
    fontSize: 24,
    lineHeight: 28,
  },
  row: {
    marginBottom: 0,
  },
  pressed: {
    opacity: 0.7,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
    padding: Spacing.three,
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  rowBody: {
    flex: 1,
    gap: Spacing.half,
  },
  rowEnd: {
    alignItems: 'flex-end',
    gap: Spacing.half,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.half,
    borderRadius: Spacing.five,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
  fabWrap: {
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    alignSelf: 'stretch',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: Spacing.five,
  },
  fabHint: {
    marginTop: Spacing.one,
  },
  whiteText: {
    color: '#FFFFFF',
  },
});
