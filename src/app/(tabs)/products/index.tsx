import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { AppHeader } from '@/components/app-header';
import { ProductCard } from '@/components/product-card';
import { ThemedText } from '@/components/themed-text';
import { Spacing, glowShadow } from '@/constants/theme';
import { useRefreshOnFocus } from '@/hooks/use-refresh-on-focus';
import { useTheme } from '@/hooks/use-theme';
import { listProductsController } from '@/interface-adapters/controllers/product.controller';
import { queryKeys } from '@/lib/query-client';

export default function ProductsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { currentUser } = useSession();
  const [query, setQuery] = useState('');

  const canCreate = currentUser?.role === 'MANAGER' || currentUser?.role === 'INVENTORY';

  const productsQuery = useQuery({
    queryKey: queryKeys.products,
    queryFn: listProductsController,
  });
  useRefreshOnFocus(productsQuery);

  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return products;
    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(normalized) || product.barcode.toLowerCase().includes(normalized)
    );
  }, [products, query]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title="Products" subtitle={`${products.length} in catalog`} />

      <View style={styles.searchRow}>
        <View style={[styles.searchField, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
          <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} tintColor={theme.textSecondary} size={16} />
          <TextInput
            placeholder="Search by name or barcode"
            placeholderTextColor={theme.textSecondary}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            style={[styles.searchInput, { color: theme.text }]}
          />
        </View>
        {canCreate ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add product"
            onPress={() => router.push('/products/new')}
            style={[styles.addButton, glowShadow(theme.tint), { backgroundColor: theme.tint }]}>
            <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor="#FFFFFF" size={22} />
          </Pressable>
        ) : null}
      </View>

      {productsQuery.isPending ? (
        <View style={styles.centerFill}>
          <ActivityIndicator color={theme.tint} />
        </View>
      ) : productsQuery.isError && productsQuery.data === undefined ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="danger">
            Something went wrong. Please try again.
          </ThemedText>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary">
            {products.length === 0 ? 'No products yet.' : 'No products match your search.'}
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          refreshing={productsQuery.isRefetching}
          onRefresh={() => productsQuery.refetch()}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={() => router.push({ pathname: '/products/[id]', params: { id: item.id } })}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
  },
  searchField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
    borderRadius: Spacing.two,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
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
  row: {
    gap: Spacing.three,
  },
});
