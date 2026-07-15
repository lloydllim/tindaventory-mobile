import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { AppHeader } from '@/components/app-header';
import { KeyboardAvoidingView } from '@/components/keyboard-avoiding-view';
import { ProductForm } from '@/components/product-form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getProductController, updateProductController } from '@/interface-adapters/controllers/product.controller';
import { queryKeys } from '@/lib/query-client';

export default function EditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { currentUser } = useSession();

  const canEdit = currentUser?.role === 'MANAGER' || currentUser?.role === 'INVENTORY';

  const productQuery = useQuery({
    queryKey: queryKeys.product(id),
    queryFn: () => getProductController(id),
  });
  const product = productQuery.data ?? null;
  const isLoading = productQuery.isPending;
  const notFound = productQuery.data === null || productQuery.isError;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title="Edit Product" />

      {!canEdit ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary">
            Only managers and inventory personnel can edit products.
          </ThemedText>
        </View>
      ) : isLoading ? (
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
        <KeyboardAvoidingView behavior="padding" style={styles.flexFill}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <ProductForm
              initialValues={{
                name: product.name,
                description: product.description ?? '',
                barcode: product.barcode,
                price: product.price,
                lowStockQuantity: String(product.lowStockQuantity),
              }}
              initialPictureUri={product.picture}
              submitLabel="Save changes"
              submittingLabel="Saving..."
              onSubmit={(input) => updateProductController(product.id, input)}
              onSuccess={() => {
                // Movement rows also display the product's name/picture.
                void queryClient.invalidateQueries({ queryKey: queryKeys.products });
                void queryClient.invalidateQueries({ queryKey: queryKeys.stockMovements });
                router.back();
              }}
            />
          </ScrollView>
        </KeyboardAvoidingView>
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
    paddingHorizontal: Spacing.five,
  },
  flexFill: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
  },
});
