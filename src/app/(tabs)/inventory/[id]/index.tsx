import { useQuery, useQueryClient } from '@tanstack/react-query';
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
import {
  deleteStockMovementController,
  getStockMovementController,
} from '@/interface-adapters/controllers/stock-movement.controller';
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

export default function StockMovementDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const { currentUser } = useSession();
  const queryClient = useQueryClient();
  const [isDeleting, setIsDeleting] = useState(false);

  const canEdit = currentUser?.role === 'MANAGER' || currentUser?.role === 'INVENTORY';
  const canDelete = currentUser?.role === 'MANAGER';

  const movementQuery = useQuery({
    queryKey: queryKeys.stockMovement(id),
    queryFn: () => getStockMovementController(id),
  });
  useRefreshOnFocus(movementQuery);

  const movement = movementQuery.data ?? null;
  const isLoading = movementQuery.isPending;
  const notFound = movementQuery.data === null || movementQuery.isError;

  function confirmDelete() {
    if (!movement) return;
    Alert.alert('Delete movement', 'Delete this stock movement? This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: handleDelete },
    ]);
  }

  async function handleDelete() {
    if (!movement) return;
    setIsDeleting(true);
    const result = await deleteStockMovementController(movement.id);
    setIsDeleting(false);
    if (result.success) {
      queryClient.removeQueries({ queryKey: queryKeys.stockMovement(movement.id) });
      // Reversing a movement changes the product's quantity on hand.
      void queryClient.invalidateQueries({ queryKey: queryKeys.stockMovements });
      void queryClient.invalidateQueries({ queryKey: queryKeys.products });
      router.back();
    } else {
      Alert.alert('Could not delete movement', result.message ?? 'Something went wrong. Please try again.');
    }
  }

  const isStockIn = movement?.action === 'STOCK_IN';
  const color = isStockIn ? theme.success : theme.danger;
  const isFromSale = movement?.remarks === 'Sold' && Boolean(movement.saleId);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title={movement?.productName ?? 'Movement'} />

      {isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator color={theme.tint} />
        </View>
      ) : notFound || !movement ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary">
            Movement not found.
          </ThemedText>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.iconRow}>
            <View style={[styles.iconBadge, { backgroundColor: withAlpha(color, 0.14) }]}>
              <SymbolView
                name={
                  isStockIn
                    ? { ios: 'arrow.down', android: 'arrow_downward', web: 'arrow_downward' }
                    : { ios: 'arrow.up', android: 'arrow_upward', web: 'arrow_upward' }
                }
                tintColor={color}
                size={22}
              />
            </View>
            <View>
              <ThemedText type="heading" style={{ color }}>
                {isStockIn ? 'Stock In' : 'Stock Out'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {new Date(movement.createdAt).toLocaleString()}
              </ThemedText>
            </View>
          </View>

          <ThemedView type="backgroundElement" style={[styles.detailCard, CardShadow, { borderColor: theme.border }]}>
            <DetailRow label="Product" value={movement.productName} />
            <DetailRow label="Quantity" value={String(movement.quantity)} />
            <DetailRow label="Reason" value={movement.remarks ?? '—'} />
          </ThemedView>

          {isFromSale && movement.saleId ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/sales/[id]', params: { id: movement.saleId! } })}
              style={styles.viewInSale}>
              <ThemedText type="smallBold" themeColor="tint">
                View in Sale
              </ThemedText>
            </Pressable>
          ) : null}

          {!isFromSale && (canEdit || canDelete) ? (
            <View style={styles.actions}>
              {canEdit ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/inventory/[id]/edit', params: { id: movement.id } })}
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
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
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
  viewInSale: {
    alignSelf: 'flex-start',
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
  whiteText: {
    color: '#FFFFFF',
  },
});
