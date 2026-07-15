import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { AppHeader } from '@/components/app-header';
import { FormField } from '@/components/form-field';
import { KeyboardAvoidingView } from '@/components/keyboard-avoiding-view';
import { SaleScannerSheet, type PendingScan } from '@/components/sale-scanner-sheet';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ElevatedShadow, Spacing, withAlpha } from '@/constants/theme';
import { formatMoney, toCents } from '@/entities/models/money';
import { PAYMENT_METHODS, type PaymentMethod } from '@/entities/models/sale';
import { useRefreshOnFocus } from '@/hooks/use-refresh-on-focus';
import { useTheme } from '@/hooks/use-theme';
import { listCustomersController } from '@/interface-adapters/controllers/customer.controller';
import { listProductsController } from '@/interface-adapters/controllers/product.controller';
import { createSaleController } from '@/interface-adapters/controllers/sale.controller';
import type { ProductListItemViewModel } from '@/interface-adapters/presenters/product-presenter';
import { PAYMENT_METHOD_LABELS } from '@/interface-adapters/presenters/sale-presenter';
import { queryKeys } from '@/lib/query-client';

interface CartLine {
  product: ProductListItemViewModel;
  quantity: number;
}

const EMPTY_AMOUNTS: Record<PaymentMethod, string> = { CASH: '', ONLINE_WALLET: '', CARD: '' };

export default function NewSaleScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { currentUser } = useSession();

  const queryClient = useQueryClient();
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [methods, setMethods] = useState<PaymentMethod[]>(['CASH']);
  const [amounts, setAmounts] = useState<Record<PaymentMethod, string>>(EMPTY_AMOUNTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [stage, setStage] = useState<'scan' | 'cart'>('scan');
  const [pendingScan, setPendingScan] = useState<PendingScan | null>(null);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canCreate = currentUser?.role === 'MANAGER' || currentUser?.role === 'CASHIER';

  const productsQuery = useQuery({
    queryKey: queryKeys.products,
    queryFn: listProductsController,
  });
  const customersQuery = useQuery({
    queryKey: queryKeys.customers,
    queryFn: listCustomersController,
  });
  useRefreshOnFocus(productsQuery);
  useRefreshOnFocus(customersQuery);

  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);
  const customers = customersQuery.data ?? [];
  const isLoading = productsQuery.isPending || customersQuery.isPending;

  const filteredProducts = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(normalized) || p.barcode.toLowerCase().includes(normalized)
    );
  }, [products, searchQuery]);

  const totalCents = useMemo(
    () => cart.reduce((sum, line) => sum + toCents(line.product.price) * line.quantity, 0),
    [cart]
  );

  const isSplit = methods.length >= 2;

  const paidCents = useMemo(() => {
    if (!isSplit) return totalCents;
    return methods.reduce((sum, method) => {
      const cents = toCents(amounts[method]);
      return sum + (Number.isFinite(cents) ? Math.max(0, cents) : 0);
    }, 0);
  }, [isSplit, totalCents, methods, amounts]);

  const isBalanced = !isSplit || paidCents === totalCents;
  const everyAmountPositive =
    !isSplit || methods.every((method) => Number.isFinite(toCents(amounts[method])) && toCents(amounts[method]) > 0);
  const canSubmit =
    cart.length > 0 && methods.length > 0 && everyAmountPositive && isBalanced && !isSubmitting;

  function addToCart(product: ProductListItemViewModel) {
    if (product.quantityOnHand <= 0) return;
    setCart((prev) => {
      const existing = prev.find((line) => line.product.id === product.id);
      if (existing) {
        return prev.map((line) =>
          line.product.id === product.id
            ? { ...line, quantity: Math.min(line.quantity + 1, product.quantityOnHand) }
            : line
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function setLineQuantity(productId: string, raw: string | number) {
    setCart((prev) =>
      prev.map((line) => {
        if (line.product.id !== productId) return line;
        const parsed = typeof raw === 'number' ? raw : Number(raw.replace(/[^0-9]/g, ''));
        const clamped = Math.min(Math.max(Number.isFinite(parsed) ? parsed : 1, 1), line.product.quantityOnHand);
        return { ...line, quantity: clamped };
      })
    );
  }

  function removeLine(productId: string) {
    setCart((prev) => prev.filter((line) => line.product.id !== productId));
  }

  function toggleMethod(method: PaymentMethod) {
    setError(null);
    setMethods((prev) => (prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]));
  }

  function fillRemaining(method: PaymentMethod) {
    const otherCents = methods
      .filter((m) => m !== method)
      .reduce((sum, m) => {
        const cents = toCents(amounts[m]);
        return sum + (Number.isFinite(cents) ? Math.max(0, cents) : 0);
      }, 0);
    setAmounts((prev) => ({ ...prev, [method]: formatMoney(Math.max(0, totalCents - otherCents)) }));
  }

  function handleScanned(barcode: string) {
    const match = products.find((p) => p.barcode.toLowerCase() === barcode.toLowerCase());
    if (!match) {
      setScanNotice(`No product found for "${barcode}"`);
      return;
    }
    if (match.quantityOnHand <= 0) {
      setScanNotice(`"${match.name}" is out of stock.`);
      return;
    }
    const inCart = cart.find((line) => line.product.id === match.id)?.quantity ?? 0;
    const available = match.quantityOnHand - inCart;
    if (available <= 0) {
      setScanNotice(`All ${match.quantityOnHand} in stock of "${match.name}" are already in the cart.`);
      return;
    }
    setPendingScan({ product: match, available });
  }

  function addScannedToCart(product: ProductListItemViewModel, quantity: number) {
    setPendingScan(null);
    setCart((prev) => {
      const existing = prev.find((line) => line.product.id === product.id);
      if (existing) {
        return prev.map((line) =>
          line.product.id === product.id
            ? { ...line, quantity: Math.min(line.quantity + quantity, product.quantityOnHand) }
            : line
        );
      }
      return [...prev, { product, quantity }];
    });
  }

  function dismissScan() {
    setPendingScan(null);
    setScanNotice(null);
  }

  function showCart() {
    dismissScan();
    setStage('cart');
  }

  async function handleSubmit() {
    if (!canSubmit) return;
    setError(null);
    setIsSubmitting(true);
    const payments = isSplit
      ? methods.map((method) => ({ method, amount: amounts[method] }))
      : [{ method: methods[0], amount: formatMoney(totalCents) }];
    const result = await createSaleController({
      customerId,
      items: cart.map((line) => ({ productId: line.product.id, quantity: line.quantity })),
      payments,
    });
    setIsSubmitting(false);
    if (!result.success || !result.sale) {
      setError(result.message ?? 'Something went wrong. Please try again.');
      return;
    }
    // A sale decrements stock and appends movement rows.
    void queryClient.invalidateQueries({ queryKey: queryKeys.sales });
    void queryClient.invalidateQueries({ queryKey: queryKeys.products });
    void queryClient.invalidateQueries({ queryKey: queryKeys.stockMovements });
    router.replace({ pathname: '/sales/[id]', params: { id: result.sale.id } });
  }

  const balanceDelta = totalCents - paidCents;
  const submitLabel = isSubmitting
    ? 'Processing...'
    : isSplit && !isBalanced
      ? 'Payments must equal the total'
      : `Charge ₱${formatMoney(totalCents)}`;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title="New Order" onBack={() => router.back()} backAccessibilityLabel="Back to sales" />

      {!canCreate ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary">
            Only managers and cashiers can create orders.
          </ThemedText>
        </View>
      ) : isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator color={theme.tint} />
        </View>
      ) : (
        <KeyboardAvoidingView behavior="padding" style={styles.flexFill}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {/* Product picker */}
            <View style={styles.searchRow}>
              <View style={styles.searchField}>
                <FormField
                  label="Add products"
                  placeholder="Search by name or barcode"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCapitalize="none"
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Scan barcode"
                onPress={() => setStage('scan')}
                style={[styles.scanButton, { borderColor: theme.tint, backgroundColor: withAlpha(theme.tint, 0.08) }]}>
                <SymbolView
                  name={{ ios: 'barcode.viewfinder', android: 'barcode_scanner', web: 'barcode_scanner' }}
                  tintColor={theme.tint}
                  size={22}
                />
              </Pressable>
            </View>

            <View style={styles.pickerList}>
              {filteredProducts.slice(0, 10).map((product) => {
                const outOfStock = product.quantityOnHand <= 0;
                return (
                  <Pressable
                    key={product.id}
                    accessibilityRole="button"
                    disabled={outOfStock}
                    onPress={() => addToCart(product)}
                    style={({ pressed }) => [
                      styles.pickerRow,
                      pressed && styles.pressed,
                      outOfStock && styles.disabledRow,
                      { borderColor: theme.border },
                    ]}>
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
                      <ThemedText type="small" themeColor={outOfStock ? 'danger' : 'textSecondary'}>
                        {outOfStock ? 'Out of stock' : `₱${product.price} · ${product.quantityOnHand} in stock`}
                      </ThemedText>
                    </View>
                    {!outOfStock ? (
                      <SymbolView name={{ ios: 'plus.circle.fill', android: 'add_circle', web: 'add_circle' }} tintColor={theme.tint} size={22} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            {/* Cart */}
            <ThemedView type="backgroundElement" style={[styles.card, ElevatedShadow, { borderColor: theme.border }]}>
              <ThemedText type="heading">Cart</ThemedText>
              {cart.length === 0 ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Cart is empty — add products above.
                </ThemedText>
              ) : (
                cart.map((line) => (
                  <View key={line.product.id} style={[styles.cartLine, { borderColor: theme.border }]}>
                    <View style={styles.cartLineHeader}>
                      <View style={styles.cartLineTitle}>
                        <ThemedText type="smallBold" numberOfLines={1}>
                          {line.product.name}
                        </ThemedText>
                        <ThemedText type="small" themeColor="textSecondary">
                          ₱{line.product.price} each · {line.product.quantityOnHand} available
                        </ThemedText>
                      </View>
                      <ThemedText type="smallBold">
                        ₱{formatMoney(toCents(line.product.price) * line.quantity)}
                      </ThemedText>
                    </View>
                    <View style={styles.cartLineControls}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Decrease ${line.product.name} quantity`}
                        disabled={line.quantity <= 1}
                        onPress={() => setLineQuantity(line.product.id, line.quantity - 1)}
                        style={[
                          styles.stepperButton,
                          { borderColor: theme.border },
                          line.quantity <= 1 && styles.stepperDisabled,
                        ]}>
                        <ThemedText type="smallBold">−</ThemedText>
                      </Pressable>
                      <TextInput
                        value={String(line.quantity)}
                        onChangeText={(text) => setLineQuantity(line.product.id, text)}
                        keyboardType="number-pad"
                        style={[styles.stepperInput, { color: theme.text, borderColor: theme.border }]}
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Increase ${line.product.name} quantity`}
                        disabled={line.quantity >= line.product.quantityOnHand}
                        onPress={() => setLineQuantity(line.product.id, line.quantity + 1)}
                        style={[
                          styles.stepperButton,
                          { borderColor: theme.border },
                          line.quantity >= line.product.quantityOnHand && styles.stepperDisabled,
                        ]}>
                        <ThemedText type="smallBold">+</ThemedText>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${line.product.name}`}
                        onPress={() => removeLine(line.product.id)}
                        style={styles.removeButton}>
                        <ThemedText type="small" themeColor="danger">
                          Remove
                        </ThemedText>
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
              {cart.length > 0 ? (
                <View style={styles.totalRow}>
                  <ThemedText type="heading">Total</ThemedText>
                  <ThemedText type="heading" themeColor="tint">
                    ₱{formatMoney(totalCents)}
                  </ThemedText>
                </View>
              ) : null}
            </ThemedView>

            {/* Customer */}
            <View style={styles.section}>
              <ThemedText type="smallBold">Customer</ThemedText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setCustomerId(null)}
                  style={[
                    styles.chip,
                    { borderColor: customerId === null ? theme.tint : theme.border },
                    customerId === null && { backgroundColor: withAlpha(theme.tint, 0.12) },
                  ]}>
                  <ThemedText type="small" themeColor={customerId === null ? 'tint' : 'textSecondary'}>
                    Anonymous
                  </ThemedText>
                </Pressable>
                {customers.map((customer) => {
                  const selected = customerId === customer.id;
                  return (
                    <Pressable
                      key={customer.id}
                      accessibilityRole="button"
                      onPress={() => setCustomerId(customer.id)}
                      style={[
                        styles.chip,
                        { borderColor: selected ? theme.tint : theme.border },
                        selected && { backgroundColor: withAlpha(theme.tint, 0.12) },
                      ]}>
                      <ThemedText type="small" themeColor={selected ? 'tint' : 'textSecondary'}>
                        {customer.name}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Payment */}
            <View style={styles.section}>
              <ThemedText type="smallBold">Payment</ThemedText>
              <View style={styles.methodRow}>
                {PAYMENT_METHODS.map((method) => {
                  const active = methods.includes(method);
                  return (
                    <Pressable
                      key={method}
                      accessibilityRole="button"
                      onPress={() => toggleMethod(method)}
                      style={[
                        styles.methodToggle,
                        { borderColor: active ? theme.tint : theme.border },
                        active && { backgroundColor: withAlpha(theme.tint, 0.12) },
                      ]}>
                      <ThemedText type="smallBold" themeColor={active ? 'tint' : 'textSecondary'}>
                        {PAYMENT_METHOD_LABELS[method]}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>

              {methods.length === 0 ? (
                <ThemedText type="small" themeColor="danger">
                  Select at least one payment method.
                </ThemedText>
              ) : !isSplit ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {PAYMENT_METHOD_LABELS[methods[0]]} covers the full total.
                </ThemedText>
              ) : (
                <View style={styles.splitList}>
                  {methods.map((method) => {
                    const cents = toCents(amounts[method]);
                    const share =
                      totalCents > 0 && Number.isFinite(cents) && cents > 0
                        ? `${Math.round((cents / totalCents) * 100)}%`
                        : '0%';
                    return (
                      <View key={method} style={styles.splitRow}>
                        <View style={styles.splitLabel}>
                          <ThemedText type="small">{PAYMENT_METHOD_LABELS[method]}</ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">
                            {share}
                          </ThemedText>
                        </View>
                        <View style={[styles.amountField, { borderColor: theme.border, backgroundColor: theme.background }]}>
                          <ThemedText type="small" themeColor="textSecondary">
                            ₱
                          </ThemedText>
                          <TextInput
                            value={amounts[method]}
                            onChangeText={(text) =>
                              setAmounts((prev) => ({ ...prev, [method]: text.replace(/[^0-9.]/g, '') }))
                            }
                            keyboardType="decimal-pad"
                            placeholder="0.00"
                            placeholderTextColor={theme.textSecondary}
                            style={[styles.amountInput, { color: theme.text }]}
                          />
                        </View>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => fillRemaining(method)}
                          style={[styles.fillButton, { borderColor: theme.tint }]}>
                          <ThemedText type="small" themeColor="tint">
                            Fill
                          </ThemedText>
                        </Pressable>
                      </View>
                    );
                  })}

                  <View style={styles.balanceRow}>
                    {balanceDelta === 0 ? (
                      <ThemedText type="smallBold" themeColor="success">
                        Balanced
                      </ThemedText>
                    ) : balanceDelta > 0 ? (
                      <ThemedText type="smallBold" themeColor="danger">
                        Remaining ₱{formatMoney(balanceDelta)}
                      </ThemedText>
                    ) : (
                      <ThemedText type="smallBold" themeColor="danger">
                        Over by ₱{formatMoney(-balanceDelta)}
                      </ThemedText>
                    )}
                  </View>
                </View>
              )}
            </View>

            {error ? (
              <View style={[styles.errorBanner, { borderColor: theme.danger, backgroundColor: theme.background }]}>
                <ThemedText type="small" themeColor="danger">
                  {error}
                </ThemedText>
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={!canSubmit}
              onPress={handleSubmit}
              style={[
                styles.submitButton,
                { backgroundColor: canSubmit ? theme.tint : withAlpha(theme.tint, 0.4) },
              ]}>
              <ThemedText type="smallBold" style={styles.whiteText}>
                {submitLabel}
              </ThemedText>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <SaleScannerSheet
        visible={canCreate && !isLoading && stage === 'scan'}
        cartCount={cart.reduce((sum, line) => sum + line.quantity, 0)}
        cartTotal={formatMoney(totalCents)}
        pending={pendingScan}
        notice={scanNotice}
        onScanned={handleScanned}
        onAddToCart={addScannedToCart}
        onDismissScan={dismissScan}
        onShowCart={showCart}
      />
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
  searchRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  searchField: {
    flex: 1,
  },
  scanButton: {
    width: 48,
    height: 48,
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
  disabledRow: {
    opacity: 0.5,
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
  card: {
    borderRadius: Spacing.four,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  cartLine: {
    gap: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: Spacing.three,
  },
  cartLineHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  cartLineTitle: {
    flex: 1,
    gap: Spacing.half,
  },
  cartLineControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  stepperButton: {
    width: 40,
    height: 40,
    borderRadius: Spacing.two,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperDisabled: {
    opacity: 0.35,
  },
  stepperInput: {
    width: 64,
    minHeight: 40,
    borderRadius: Spacing.two,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 16,
  },
  removeButton: {
    marginLeft: 'auto',
    minHeight: 40,
    justifyContent: 'center',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  section: {
    gap: Spacing.two,
  },
  chipRow: {
    gap: Spacing.two,
    paddingVertical: Spacing.half,
  },
  chip: {
    borderRadius: Spacing.five,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    minHeight: 40,
    justifyContent: 'center',
  },
  methodRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  methodToggle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: Spacing.two,
    borderWidth: 1,
    paddingHorizontal: Spacing.one,
  },
  splitList: {
    gap: Spacing.two,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  splitLabel: {
    width: 104,
    gap: Spacing.half,
  },
  amountField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    borderRadius: Spacing.two,
    borderWidth: 1,
    paddingHorizontal: Spacing.two,
  },
  amountInput: {
    flex: 1,
    minHeight: 44,
    fontSize: 16,
  },
  fillButton: {
    borderRadius: Spacing.two,
    borderWidth: 1,
    paddingHorizontal: Spacing.two,
    minHeight: 44,
    justifyContent: 'center',
  },
  balanceRow: {
    alignItems: 'flex-end',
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
