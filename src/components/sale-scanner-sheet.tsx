import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing, withAlpha } from '@/constants/theme';
import { formatMoney, toCents } from '@/entities/models/money';
import { useTheme } from '@/hooks/use-theme';
import type { ProductListItemViewModel } from '@/interface-adapters/presenters/product-presenter';

const SCANNED_BARCODE_TYPES = ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr'] as const;

export type PendingScan = {
  product: ProductListItemViewModel;
  /** Units still available to add — stock on hand minus what is already in the cart. */
  available: number;
};

type SaleScannerSheetProps = {
  visible: boolean;
  /** Total units currently in the cart. */
  cartCount: number;
  /** Formatted cart total, e.g. "125.00". */
  cartTotal: string;
  /** Product awaiting quantity confirmation after a successful scan. */
  pending: PendingScan | null;
  /** Message shown when a scan can't be added (unknown barcode, out of stock). */
  notice: string | null;
  onScanned: (barcode: string) => void;
  onAddToCart: (product: ProductListItemViewModel, quantity: number) => void;
  /** Dismisses the pending product or notice and resumes scanning. */
  onDismissScan: () => void;
  /** Back action — closes the scanner and shows the cart. */
  onShowCart: () => void;
};

function ScanConfirmCard({
  pending,
  onAdd,
  onCancel,
}: {
  pending: PendingScan;
  onAdd: (product: ProductListItemViewModel, quantity: number) => void;
  onCancel: () => void;
}) {
  const theme = useTheme();
  const { product, available } = pending;
  const [quantity, setQuantity] = useState(1);

  const canDecrement = quantity > 0;
  const canIncrement = quantity < available;
  const canAdd = quantity > 0;

  return (
    <ThemedView type="backgroundElement" style={[styles.card, { borderColor: theme.border }]}>
      <View style={styles.cardHeader}>
        <View style={[styles.thumb, { backgroundColor: withAlpha(theme.tint, 0.08) }]}>
          {product.picture ? (
            <Image source={{ uri: product.picture }} style={styles.thumbImage} contentFit="cover" />
          ) : (
            <SymbolView
              name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
              tintColor={theme.tint}
              size={20}
            />
          )}
        </View>
        <View style={styles.cardTitle}>
          <ThemedText type="smallBold" numberOfLines={2}>
            {product.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            ₱{product.price} each · {available} available
          </ThemedText>
        </View>
      </View>

      <View style={styles.stepperRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Decrease quantity"
          disabled={!canDecrement}
          onPress={() => setQuantity((current) => Math.max(0, current - 1))}
          style={[styles.stepperButton, { borderColor: theme.border }, !canDecrement && styles.disabled]}>
          <ThemedText type="heading">−</ThemedText>
        </Pressable>
        <ThemedText type="subtitle" style={styles.quantity}>
          {quantity}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Increase quantity"
          disabled={!canIncrement}
          onPress={() => setQuantity((current) => Math.min(available, current + 1))}
          style={[styles.stepperButton, { borderColor: theme.border }, !canIncrement && styles.disabled]}>
          <ThemedText type="heading">+</ThemedText>
        </Pressable>
      </View>

      <View style={styles.cardActions}>
        <Pressable
          accessibilityRole="button"
          onPress={onCancel}
          style={[styles.cancelButton, { borderColor: theme.border }]}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            Cancel
          </ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={!canAdd}
          onPress={() => onAdd(product, quantity)}
          style={[styles.addButton, { backgroundColor: canAdd ? theme.tint : withAlpha(theme.tint, 0.4) }]}>
          <ThemedText type="smallBold" style={styles.whiteText}>
            {canAdd ? `Add to cart · ₱${formatMoney(toCents(product.price) * quantity)}` : 'Add to cart'}
          </ThemedText>
        </Pressable>
      </View>
    </ThemedView>
  );
}

/** Full-screen POS scanner: scan a product, confirm the quantity, and add it to the order cart. */
export function SaleScannerSheet({
  visible,
  cartCount,
  cartTotal,
  pending,
  notice,
  onScanned,
  onAddToCart,
  onDismissScan,
  onShowCart,
}: SaleScannerSheetProps) {
  const theme = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const hasScannedRef = useRef(false);
  const isPaused = pending !== null || notice !== null;

  useEffect(() => {
    if (visible && permission?.status === 'undetermined') {
      requestPermission();
    }
  }, [visible, permission?.status, requestPermission]);

  useEffect(() => {
    if (visible && !isPaused) {
      hasScannedRef.current = false;
    }
  }, [visible, isPaused]);

  function handleScanned(result: { data: string }) {
    if (hasScannedRef.current || isPaused) return;
    hasScannedRef.current = true;
    onScanned(result.data);
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onShowCart}>
      <View style={styles.container}>
        {permission?.granted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: [...SCANNED_BARCODE_TYPES] }}
            onBarcodeScanned={handleScanned}
          />
        ) : (
          <View style={styles.permissionPrompt}>
            <ThemedText type="heading" style={styles.whiteText}>
              Camera access needed
            </ThemedText>
            <ThemedText type="small" style={[styles.whiteText, styles.centerText]}>
              Allow camera access to scan products, or go back to the cart and search by name instead.
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={requestPermission}
              style={[styles.permissionButton, { backgroundColor: theme.tint }]}>
              <ThemedText type="smallBold" style={styles.whiteText}>
                Grant access
              </ThemedText>
            </Pressable>
          </View>
        )}

        <SafeAreaView style={styles.overlay} pointerEvents="box-none">
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to cart"
              onPress={onShowCart}
              style={styles.backButton}>
              <SymbolView
                name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                tintColor="#FFFFFF"
                size={20}
              />
              <ThemedText type="smallBold" style={styles.whiteText}>
                Cart
              </ThemedText>
            </Pressable>
          </View>

          {permission?.granted && !isPaused ? (
            <View style={styles.viewfinderFrame} pointerEvents="none" />
          ) : (
            <View />
          )}

          <View style={styles.bottomArea}>
            {pending ? (
              <ScanConfirmCard
                key={pending.product.id}
                pending={pending}
                onAdd={onAddToCart}
                onCancel={onDismissScan}
              />
            ) : notice ? (
              <ThemedView type="backgroundElement" style={[styles.card, { borderColor: theme.border }]}>
                <ThemedText type="small" themeColor="warning">
                  {notice}
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  onPress={onDismissScan}
                  style={[styles.addButton, { backgroundColor: theme.tint }]}>
                  <ThemedText type="smallBold" style={styles.whiteText}>
                    Scan again
                  </ThemedText>
                </Pressable>
              </ThemedView>
            ) : (
              <>
                {permission?.granted ? (
                  <ThemedText type="small" style={[styles.whiteText, styles.hint]}>
                    Align the barcode within the frame
                  </ThemedText>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="View cart"
                  onPress={onShowCart}
                  style={styles.cartBar}>
                  <SymbolView
                    name={{ ios: 'cart.fill', android: 'shopping_cart', web: 'shopping_cart' }}
                    tintColor="#FFFFFF"
                    size={20}
                  />
                  <View style={styles.cartBarBody}>
                    <ThemedText type="smallBold" style={styles.whiteText}>
                      View cart
                    </ThemedText>
                    <ThemedText type="small" style={styles.whiteText}>
                      {cartCount === 0
                        ? 'No items yet'
                        : `${cartCount} item${cartCount === 1 ? '' : 's'} · ₱${cartTotal}`}
                    </ThemedText>
                  </View>
                  <SymbolView
                    name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                    tintColor="#FFFFFF"
                    size={18}
                  />
                </Pressable>
              </>
            )}
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  permissionPrompt: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.five,
  },
  whiteText: {
    color: '#FFFFFF',
  },
  centerText: {
    textAlign: 'center',
  },
  permissionButton: {
    borderRadius: Spacing.five,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    padding: Spacing.three,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: 40,
    borderRadius: 20,
    paddingLeft: Spacing.two,
    paddingRight: Spacing.three,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  viewfinderFrame: {
    alignSelf: 'center',
    width: 260,
    height: 160,
    borderRadius: Spacing.three,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  bottomArea: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  hint: {
    textAlign: 'center',
  },
  cartBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  cartBarBody: {
    flex: 1,
    gap: Spacing.half,
  },
  card: {
    borderRadius: Spacing.four,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.four,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  cardTitle: {
    flex: 1,
    gap: Spacing.half,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.five,
  },
  stepperButton: {
    width: 56,
    height: 56,
    borderRadius: Spacing.three,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.35,
  },
  quantity: {
    minWidth: 56,
    textAlign: 'center',
  },
  cardActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  cancelButton: {
    borderRadius: Spacing.two,
    borderWidth: 1,
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
