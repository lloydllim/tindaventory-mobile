import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { AppHeader } from '@/components/app-header';
import { FormField } from '@/components/form-field';
import { KeyboardAvoidingView } from '@/components/keyboard-avoiding-view';
import { ThemedText } from '@/components/themed-text';
import { Spacing, withAlpha } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  getStockMovementController,
  updateStockMovementController,
} from '@/interface-adapters/controllers/stock-movement.controller';
import { queryKeys } from '@/lib/query-client';

export default function EditStockMovementScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { currentUser } = useSession();
  const [quantity, setQuantity] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canEdit = currentUser?.role === 'MANAGER' || currentUser?.role === 'INVENTORY';

  const movementQuery = useQuery({
    queryKey: queryKeys.stockMovement(id),
    queryFn: () => getStockMovementController(id),
  });
  const movement = movementQuery.data ?? null;
  const isLoading = movementQuery.isPending;
  const notFound = movementQuery.data === null || movementQuery.isError;

  // Seed the form from the first available data only - a background refetch
  // must never clobber what the user is typing.
  const hasSeededForm = useRef(false);
  useEffect(() => {
    if (movement && !hasSeededForm.current) {
      hasSeededForm.current = true;
      setQuantity(String(movement.quantity));
      setRemarks(movement.remarks ?? '');
    }
  }, [movement]);

  async function handleSubmit() {
    if (!movement) return;
    setError(null);
    setIsSubmitting(true);
    const result = await updateStockMovementController(movement.id, {
      productId: movement.productId,
      action: movement.action,
      quantity,
      remarks: remarks || null,
    });
    setIsSubmitting(false);
    if (result.success) {
      // Adjusting a movement changes the product's quantity on hand.
      void queryClient.invalidateQueries({ queryKey: queryKeys.stockMovements });
      void queryClient.invalidateQueries({ queryKey: queryKeys.products });
      router.back();
    } else {
      setError(result.message ?? 'Something went wrong. Please try again.');
    }
  }

  const isStockIn = movement?.action === 'STOCK_IN';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title="Edit Movement" />

      {!canEdit ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary">
            Only managers and inventory personnel can edit stock movements.
          </ThemedText>
        </View>
      ) : isLoading ? (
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
        <KeyboardAvoidingView behavior="padding" style={styles.flexFill}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={[styles.actionPill, { backgroundColor: withAlpha(isStockIn ? theme.success : theme.danger, 0.14) }]}>
              <ThemedText type="smallBold" themeColor={isStockIn ? 'success' : 'danger'}>
                {movement.productName} · {isStockIn ? 'Stock In' : 'Stock Out'}
              </ThemedText>
            </View>

            <FormField
              label="Quantity"
              placeholder="1"
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="number-pad"
            />

            <FormField
              label={isStockIn ? 'Reason (optional)' : 'Reason'}
              placeholder={isStockIn ? 'e.g. Restock from supplier' : 'e.g. Damaged, Expired, Lost'}
              value={remarks}
              onChangeText={setRemarks}
            />

            {error ? (
              <View style={[styles.errorBanner, { borderColor: theme.danger, backgroundColor: theme.background }]}>
                <ThemedText type="small" themeColor="danger">
                  {error}
                </ThemedText>
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={handleSubmit}
              style={[styles.submitButton, { backgroundColor: isSubmitting ? withAlpha(theme.tint, 0.6) : theme.tint }]}>
              <ThemedText type="smallBold" style={styles.whiteText}>
                {isSubmitting ? 'Saving...' : 'Save changes'}
              </ThemedText>
            </Pressable>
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
    gap: Spacing.four,
  },
  actionPill: {
    alignSelf: 'flex-start',
    borderRadius: Spacing.five,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
  },
  errorBanner: {
    borderRadius: Spacing.two,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  submitButton: {
    minHeight: 52,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whiteText: {
    color: '#FFFFFF',
  },
});
