import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CardShadow, Fonts, Spacing } from '@/constants/theme';
import { useRefreshOnFocus } from '@/hooks/use-refresh-on-focus';
import { useTheme } from '@/hooks/use-theme';
import { getSaleController } from '@/interface-adapters/controllers/sale.controller';
import {
  maskSaleId,
  PAYMENT_METHOD_LABELS,
} from '@/interface-adapters/presenters/sale-presenter';
import { queryKeys } from '@/lib/query-client';

function ReceiptText({ children, bold, muted }: { children: React.ReactNode; bold?: boolean; muted?: boolean }) {
  const theme = useTheme();
  return (
    <ThemedText
      style={[
        styles.mono,
        bold && styles.monoBold,
        { color: muted ? theme.textSecondary : theme.text },
      ]}>
      {children}
    </ThemedText>
  );
}

function DashedDivider() {
  const theme = useTheme();
  return <View style={[styles.divider, { borderColor: theme.border }]} />;
}

export default function SaleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();

  const saleQuery = useQuery({
    queryKey: queryKeys.sale(id),
    queryFn: () => getSaleController(id),
  });
  useRefreshOnFocus(saleQuery);

  const sale = saleQuery.data ?? null;
  const isLoading = saleQuery.isPending;
  const notFound = saleQuery.data === null || saleQuery.isError;

  const isSplit = (sale?.payments.length ?? 0) > 1;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title="Receipt" subtitle={sale ? maskSaleId(sale.id) : undefined} />

      {isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator color={theme.tint} />
        </View>
      ) : notFound || !sale ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary">
            Sale not found.
          </ThemedText>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedView type="backgroundElement" style={[styles.receipt, CardShadow, { borderColor: theme.border }]}>
            <View style={styles.receiptHeader}>
              <ReceiptText bold>SALE RECEIPT</ReceiptText>
              <ReceiptText muted>{maskSaleId(sale.id)}</ReceiptText>
              <ReceiptText muted>{new Date(sale.createdAt).toLocaleString()}</ReceiptText>
              <ReceiptText muted>Customer: {sale.customerName ?? 'Anonymous'}</ReceiptText>
            </View>

            <DashedDivider />

            {sale.items.map((item) => (
              <View key={item.id} style={styles.lineRow}>
                <View style={styles.lineName}>
                  <ReceiptText>
                    {item.quantity} × {item.productName}
                  </ReceiptText>
                  <ReceiptText muted>@ ₱{item.unitPrice}</ReceiptText>
                </View>
                <ReceiptText>₱{item.lineTotal}</ReceiptText>
              </View>
            ))}

            <DashedDivider />

            <View style={styles.lineRow}>
              <ReceiptText muted>
                {sale.totalQuantity} item{sale.totalQuantity === 1 ? '' : 's'}
              </ReceiptText>
              <ReceiptText bold>TOTAL ₱{sale.totalAmount}</ReceiptText>
            </View>

            <DashedDivider />

            {sale.payments.map((payment) => (
              <View key={payment.id} style={styles.lineRow}>
                <ReceiptText>
                  {PAYMENT_METHOD_LABELS[payment.method]}
                  {isSplit ? ` (${payment.percentage})` : ''}
                </ReceiptText>
                <ReceiptText>₱{payment.amount}</ReceiptText>
              </View>
            ))}

            <DashedDivider />

            <View style={styles.receiptFooter}>
              <ReceiptText muted>Thank you!</ReceiptText>
            </View>
          </ThemedView>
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
  },
  receipt: {
    borderRadius: Spacing.three,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  receiptHeader: {
    alignItems: 'center',
    gap: Spacing.half,
  },
  receiptFooter: {
    alignItems: 'center',
  },
  divider: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
  },
  lineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  lineName: {
    flex: 1,
    gap: Spacing.half,
  },
  mono: {
    fontFamily: Fonts.mono,
    fontSize: 14,
    lineHeight: 20,
  },
  monoBold: {
    fontWeight: '700',
  },
});
