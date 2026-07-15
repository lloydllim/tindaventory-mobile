import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { AppHeader } from '@/components/app-header';
import { BarcodeScannerSheet } from '@/components/barcode-scanner-sheet';
import { FormField } from '@/components/form-field';
import { KeyboardAvoidingView } from '@/components/keyboard-avoiding-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ElevatedShadow, Spacing, withAlpha } from '@/constants/theme';
import type { StockMovementAction } from '@/entities/models/stock-movement';
import { useTheme } from '@/hooks/use-theme';
import { useRefreshOnFocus } from '@/hooks/use-refresh-on-focus';
import { listProductsController } from '@/interface-adapters/controllers/product.controller';
import { createStockMovementController } from '@/interface-adapters/controllers/stock-movement.controller';
import type { ProductListItemViewModel } from '@/interface-adapters/presenters/product-presenter';
import { queryKeys } from '@/lib/query-client';

function isStockMovementAction(value: string | undefined): value is StockMovementAction {
  return value === 'STOCK_IN' || value === 'STOCK_OUT';
}

export default function NewStockMovementScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { currentUser } = useSession();
  const params = useLocalSearchParams<{ productId?: string; action?: string }>();

  const queryClient = useQueryClient();
  const isDeepLinked = Boolean(params.productId);
  const [action, setAction] = useState<StockMovementAction>(isStockMovementAction(params.action) ? params.action : 'STOCK_IN');
  const [selectedProduct, setSelectedProduct] = useState<ProductListItemViewModel | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [notFoundBarcode, setNotFoundBarcode] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successFlash, setSuccessFlash] = useState<string | null>(null);

  const canSubmit = currentUser?.role === 'MANAGER' || currentUser?.role === 'INVENTORY';
  const isStockIn = action === 'STOCK_IN';

  const productsQuery = useQuery({
    queryKey: queryKeys.products,
    queryFn: listProductsController,
  });
  useRefreshOnFocus(productsQuery);

  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);
  const isLoadingProducts = productsQuery.isPending;

  useFocusEffect(
    useCallback(() => {
      if (params.productId && products.length > 0 && !selectedProduct) {
        const match = products.find((p) => p.id === params.productId);
        if (match) setSelectedProduct(match);
      }
      if (!isDeepLinked && isStockIn && !selectedProduct) {
        setIsScannerOpen(true);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [products, params.productId])
  );

  const filteredProducts = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(normalized) || p.barcode.toLowerCase().includes(normalized)
    );
  }, [products, searchQuery]);

  function resetForNext() {
    setSelectedProduct(null);
    setQuantity('1');
    setRemarks('');
    setError(null);
    setNotFoundBarcode(null);
    if (!isDeepLinked && isStockIn) {
      setIsScannerOpen(true);
    }
  }

  function handleScanned(barcode: string) {
    setIsScannerOpen(false);
    const match = products.find((p) => p.barcode.toLowerCase() === barcode.toLowerCase());
    if (match) {
      setSelectedProduct(match);
      setNotFoundBarcode(null);
    } else {
      setNotFoundBarcode(barcode);
    }
  }

  async function handleConfirm() {
    if (!selectedProduct) return;
    setError(null);
    setIsSubmitting(true);
    const result = await createStockMovementController({
      productId: selectedProduct.id,
      action,
      quantity,
      remarks: remarks || null,
    });
    setIsSubmitting(false);
    if (!result.success) {
      setError(result.message ?? 'Something went wrong. Please try again.');
      return;
    }
    // The movement changed the product's quantity on hand; refetching the
    // active products query also keeps this screen's stock numbers current.
    void queryClient.invalidateQueries({ queryKey: queryKeys.stockMovements });
    void queryClient.invalidateQueries({ queryKey: queryKeys.products });
    if (isDeepLinked) {
      router.back();
      return;
    }
    setSuccessFlash(`${isStockIn ? 'Stocked in' : 'Stocked out'} ${quantity} × ${selectedProduct.name}`);
    resetForNext();
  }

  const stepQuantity = useCallback((delta: number) => {
    setQuantity((prev) => {
      const next = Math.max(1, (Number(prev) || 0) + delta);
      return String(next);
    });
  }, []);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title={isStockIn ? 'Stock In' : 'Stock Out'} />

      {!canSubmit ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary">
            Only managers and inventory personnel can record stock movements.
          </ThemedText>
        </View>
      ) : (
        <KeyboardAvoidingView behavior="padding" style={styles.flexFill}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {successFlash ? (
              <View style={[styles.flashBanner, { borderColor: theme.success, backgroundColor: withAlpha(theme.success, 0.08) }]}>
                <ThemedText type="small" themeColor="success">
                  {successFlash}
                </ThemedText>
              </View>
            ) : null}

            {!isDeepLinked ? (
              <View style={[styles.toggleRow, { borderColor: theme.border }]}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setAction('STOCK_IN');
                    setSelectedProduct(null);
                    setError(null);
                  }}
                  style={[styles.toggleOption, isStockIn && { backgroundColor: withAlpha(theme.success, 0.14) }]}>
                  <ThemedText type="smallBold" themeColor={isStockIn ? 'success' : 'textSecondary'}>
                    Stock In
                  </ThemedText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setAction('STOCK_OUT');
                    setSelectedProduct(null);
                    setError(null);
                  }}
                  style={[styles.toggleOption, !isStockIn && { backgroundColor: withAlpha(theme.danger, 0.14) }]}>
                  <ThemedText type="smallBold" themeColor={!isStockIn ? 'danger' : 'textSecondary'}>
                    Stock Out
                  </ThemedText>
                </Pressable>
              </View>
            ) : null}

            {!selectedProduct ? (
              <>
                {notFoundBarcode ? (
                  <ThemedView type="backgroundElement" style={[styles.card, ElevatedShadow, { borderColor: theme.border }]}>
                    <ThemedText type="smallBold">No product found for &quot;{notFoundBarcode}&quot;</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      Register this barcode as a new product, or try scanning again.
                    </ThemedText>
                    <View style={styles.inlineActions}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => router.push({ pathname: '/products/new', params: { barcode: notFoundBarcode } })}
                        style={[styles.smallButton, { backgroundColor: theme.tint }]}>
                        <ThemedText type="smallBold" style={styles.whiteText}>
                          Register product
                        </ThemedText>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          setNotFoundBarcode(null);
                          setIsScannerOpen(true);
                        }}
                        style={[styles.smallButtonOutline, { borderColor: theme.border }]}>
                        <ThemedText type="smallBold">Scan again</ThemedText>
                      </Pressable>
                    </View>
                  </ThemedView>
                ) : null}

                {isStockIn && !isDeepLinked ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setIsScannerOpen(true)}
                    style={[styles.scanCta, { borderColor: theme.tint, backgroundColor: withAlpha(theme.tint, 0.06) }]}>
                    <SymbolView
                      name={{ ios: 'barcode.viewfinder', android: 'barcode_scanner', web: 'barcode_scanner' }}
                      tintColor={theme.tint}
                      size={28}
                    />
                    <ThemedText type="smallBold" themeColor="tint">
                      Scan a barcode to begin
                    </ThemedText>
                  </Pressable>
                ) : null}

                <FormField
                  label={isStockIn ? 'Or search by name' : 'Search product'}
                  placeholder="Search by name or barcode"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCapitalize="none"
                />

                {isLoadingProducts ? (
                  <ActivityIndicator color={theme.tint} />
                ) : (
                  <View style={styles.pickerList}>
                    {filteredProducts.slice(0, 20).map((product) => (
                      <Pressable
                        key={product.id}
                        accessibilityRole="button"
                        onPress={() => setSelectedProduct(product)}
                        style={({ pressed }) => [styles.pickerRow, pressed && styles.pressed, { borderColor: theme.border }]}>
                        <View style={[styles.pickerThumb, { backgroundColor: withAlpha(theme.tint, 0.08) }]}>
                          {product.picture ? (
                            <Image source={{ uri: product.picture }} style={styles.pickerThumbImage} contentFit="cover" />
                          ) : (
                            <SymbolView
                              name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
                              tintColor={theme.tint}
                              size={18}
                            />
                          )}
                        </View>
                        <View style={styles.pickerBody}>
                          <ThemedText type="smallBold" numberOfLines={1}>
                            {product.name}
                          </ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">
                            {product.quantityOnHand} in stock
                          </ThemedText>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                )}
              </>
            ) : (
              <ThemedView type="backgroundElement" style={[styles.card, ElevatedShadow, { borderColor: theme.border }]}>
                <View style={styles.confirmHeader}>
                  <View style={[styles.pickerThumb, { backgroundColor: withAlpha(theme.tint, 0.08) }]}>
                    {selectedProduct.picture ? (
                      <Image source={{ uri: selectedProduct.picture }} style={styles.pickerThumbImage} contentFit="cover" />
                    ) : (
                      <SymbolView
                        name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
                        tintColor={theme.tint}
                        size={22}
                      />
                    )}
                  </View>
                  <View style={styles.pickerBody}>
                    <ThemedText type="smallBold">{selectedProduct.name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {selectedProduct.quantityOnHand} currently in stock
                    </ThemedText>
                  </View>
                  {!isDeepLinked ? (
                    <Pressable accessibilityRole="button" onPress={() => setSelectedProduct(null)}>
                      <ThemedText type="small" themeColor="tint">
                        Change
                      </ThemedText>
                    </Pressable>
                  ) : null}
                </View>

                <View style={styles.stepperRow}>
                  <ThemedText type="smallBold">Quantity</ThemedText>
                  <View style={styles.stepperControls}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => stepQuantity(-1)}
                      style={[styles.stepperButton, { borderColor: theme.border }]}>
                      <ThemedText type="smallBold">−</ThemedText>
                    </Pressable>
                    <TextInput
                      value={quantity}
                      onChangeText={setQuantity}
                      keyboardType="number-pad"
                      style={[styles.stepperInput, { color: theme.text, borderColor: theme.border }]}
                    />
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => stepQuantity(1)}
                      style={[styles.stepperButton, { borderColor: theme.border }]}>
                      <ThemedText type="smallBold">+</ThemedText>
                    </Pressable>
                  </View>
                </View>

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
                  onPress={handleConfirm}
                  style={[styles.submitButton, { backgroundColor: isSubmitting ? withAlpha(theme.tint, 0.6) : theme.tint }]}>
                  <ThemedText type="smallBold" style={styles.whiteText}>
                    {isSubmitting ? 'Saving...' : 'Confirm'}
                  </ThemedText>
                </Pressable>
              </ThemedView>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <BarcodeScannerSheet visible={isScannerOpen} onClose={() => setIsScannerOpen(false)} onScanned={handleScanned} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flexFill: {
    flex: 1,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  flashBanner: {
    borderRadius: Spacing.two,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  toggleRow: {
    flexDirection: 'row',
    borderRadius: Spacing.two,
    borderWidth: 1,
    overflow: 'hidden',
  },
  toggleOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  scanCta: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: Spacing.four,
    paddingVertical: Spacing.five,
  },
  card: {
    borderRadius: Spacing.four,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  inlineActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  smallButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallButtonOutline: {
    flex: 1,
    minHeight: 44,
    borderRadius: Spacing.two,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerList: {
    gap: Spacing.two,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
    padding: Spacing.two,
  },
  pressed: {
    opacity: 0.7,
  },
  pickerThumb: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pickerThumbImage: {
    width: '100%',
    height: '100%',
  },
  pickerBody: {
    flex: 1,
    gap: Spacing.half,
  },
  confirmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  stepperRow: {
    gap: Spacing.two,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  stepperButton: {
    width: 44,
    height: 44,
    borderRadius: Spacing.two,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperInput: {
    flex: 1,
    minHeight: 44,
    borderRadius: Spacing.two,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 16,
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
