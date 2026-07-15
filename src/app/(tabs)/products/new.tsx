import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { AppHeader } from '@/components/app-header';
import { KeyboardAvoidingView } from '@/components/keyboard-avoiding-view';
import { ProductForm } from '@/components/product-form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { createProductController } from '@/interface-adapters/controllers/product.controller';
import { queryKeys } from '@/lib/query-client';

export default function NewProductScreen() {
  const theme = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { currentUser } = useSession();
  const { barcode } = useLocalSearchParams<{ barcode?: string }>();

  const canCreate = currentUser?.role === 'MANAGER' || currentUser?.role === 'INVENTORY';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title="New Product" />

      {!canCreate ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary">
            Only managers and inventory personnel can register products.
          </ThemedText>
        </View>
      ) : (
        <KeyboardAvoidingView behavior="padding" style={styles.flexFill}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <ProductForm
              initialValues={barcode ? { barcode } : undefined}
              submitLabel="Save product"
              submittingLabel="Saving..."
              onSubmit={createProductController}
              onSuccess={() => {
                void queryClient.invalidateQueries({ queryKey: queryKeys.products });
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
