import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { AppHeader } from '@/components/app-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ElevatedShadow, Spacing, glowShadow, withAlpha } from '@/constants/theme';
import { useRefreshOnFocus } from '@/hooks/use-refresh-on-focus';
import { useTheme } from '@/hooks/use-theme';
import { listProductsController } from '@/interface-adapters/controllers/product.controller';
import { listSalesController } from '@/interface-adapters/controllers/sale.controller';
import { queryKeys } from '@/lib/query-client';
import {
  maskSaleId,
  PAYMENT_METHOD_LABELS,
  type SaleViewModel,
} from '@/interface-adapters/presenters/sale-presenter';

function SaleRow({ sale, onPress }: { sale: SaleViewModel; onPress: () => void }) {
  const theme = useTheme();
  const paymentSummary = sale.payments.map((payment) => PAYMENT_METHOD_LABELS[payment.method]).join(' + ');

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.pressed]}>
      <ThemedView type="backgroundElement" style={[styles.rowCard, ElevatedShadow, { borderColor: theme.border }]}>
        <View style={[styles.rowIcon, { backgroundColor: withAlpha(theme.success, 0.12) }]}>
          <SymbolView
            name={{ ios: 'cart.fill', android: 'point_of_sale', web: 'point_of_sale' }}
            tintColor={theme.success}
            size={18}
          />
        </View>

        <View style={styles.rowBody}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {sale.customerName ?? 'Anonymous'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {maskSaleId(sale.id)} · {paymentSummary}
          </ThemedText>
        </View>

        <View style={styles.rowEnd}>
          <ThemedText type="smallBold">₱{sale.totalAmount}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {new Date(sale.createdAt).toLocaleDateString()}
          </ThemedText>
        </View>
      </ThemedView>
    </Pressable>
  );
}

export default function SalesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { currentUser } = useSession();

  const canCreateOrder = currentUser?.role === 'MANAGER' || currentUser?.role === 'CASHIER';

  const salesQuery = useQuery({
    queryKey: queryKeys.sales,
    queryFn: listSalesController,
  });
  const productsQuery = useQuery({
    queryKey: queryKeys.products,
    queryFn: listProductsController,
  });
  useRefreshOnFocus(salesQuery);
  useRefreshOnFocus(productsQuery);

  const sales = salesQuery.data ?? [];
  const productCount = productsQuery.data?.length ?? 0;
  const isLoading = salesQuery.isPending || productsQuery.isPending;
  const hasError =
    (salesQuery.isError && salesQuery.data === undefined) ||
    (productsQuery.isError && productsQuery.data === undefined);
  const refresh = () => {
    salesQuery.refetch();
    productsQuery.refetch();
  };

  const hasProducts = productCount > 0;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title="Sales" subtitle={`${sales.length} order${sales.length === 1 ? '' : 's'}`} />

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
          data={sales}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshing={salesQuery.isRefetching || productsQuery.isRefetching}
          onRefresh={refresh}
          ListEmptyComponent={
            <View style={styles.centerFill}>
              <ThemedText type="small" themeColor="textSecondary">
                No sales yet.
              </ThemedText>
            </View>
          }
          renderItem={({ item }) => (
            <SaleRow sale={item} onPress={() => router.push({ pathname: '/sales/[id]', params: { id: item.id } })} />
          )}
        />
      )}

      {canCreateOrder ? (
        <View style={[styles.fabWrap, { paddingBottom: Spacing.four }]}>
          <Pressable
            accessibilityRole="button"
            disabled={!hasProducts}
            onPress={() => router.push('/sales/new')}
            style={[
              styles.fab,
              glowShadow(theme.tint),
              { backgroundColor: hasProducts ? theme.tint : withAlpha(theme.tint, 0.4) },
            ]}>
            <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor="#FFFFFF" size={20} />
            <ThemedText type="smallBold" style={styles.whiteText}>
              Create Order
            </ThemedText>
          </Pressable>
          {!hasProducts ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.fabHint}>
              Create atleast one product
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
    flexGrow: 1,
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
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: Spacing.half,
  },
  rowEnd: {
    alignItems: 'flex-end',
    gap: Spacing.half,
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
