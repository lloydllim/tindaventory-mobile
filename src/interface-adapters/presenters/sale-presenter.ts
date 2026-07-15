import { NetworkError, UnauthorizedError } from "@/entities/errors/common-errors";
import { SaleError } from "@/entities/errors/sale-errors";
import { formatMoney, toCents } from "@/entities/models/money";
import type { PaymentMethod, SaleWithDetails } from "@/entities/models/sale";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  ONLINE_WALLET: "Online Wallet",
  CARD: "Card",
};

/** Sales screens show a short reference, not the full UUID - mirrors web. */
export function maskSaleId(id: string): string {
  return `xxxxx${id.slice(-5)}`;
}

export interface SaleItemViewModel {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
}

export interface SalePaymentViewModel {
  id: string;
  method: PaymentMethod;
  amount: string;
  /** Share of the sale total this payment covers, e.g. "30%". */
  percentage: string;
}

export interface SaleViewModel {
  id: string;
  customerId: string | null;
  customerName: string | null;
  payments: SalePaymentViewModel[];
  items: SaleItemViewModel[];
  totalQuantity: number;
  totalAmount: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaleMutationResult {
  success: boolean;
  message?: string;
  sale?: SaleViewModel;
}

const KNOWN_ERRORS = [SaleError, UnauthorizedError, NetworkError];

/** Mirrors tindaventory-web's presentSale - derived money math stays identical on both apps. */
export function presentSale(sale: SaleWithDetails): SaleViewModel {
  const items = sale.items.map((item) => ({
    id: item.id,
    productId: item.productId,
    productName: item.productName,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    lineTotal: formatMoney(toCents(item.unitPrice) * item.quantity),
  }));

  const totalCents = items.reduce((sum, item) => sum + toCents(item.lineTotal), 0);
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  const payments = sale.payments.map((payment) => ({
    id: payment.id,
    method: payment.method,
    amount: formatMoney(toCents(payment.amount)),
    percentage: totalCents > 0 ? `${Math.round((toCents(payment.amount) / totalCents) * 100)}%` : "0%",
  }));

  return {
    id: sale.id,
    customerId: sale.customerId,
    customerName: sale.customerName,
    payments,
    items,
    totalQuantity,
    totalAmount: formatMoney(totalCents),
    createdAt: sale.createdAt.toISOString(),
    updatedAt: sale.updatedAt.toISOString(),
  };
}

export function presentSaleList(sales: SaleWithDetails[]): SaleViewModel[] {
  return sales.map(presentSale);
}

export function presentSaleMutationSuccess(sale: SaleWithDetails): SaleMutationResult {
  return { success: true, sale: presentSale(sale) };
}

export function presentSaleMutationError(error: unknown): SaleMutationResult {
  if (KNOWN_ERRORS.some((ErrorClass) => error instanceof ErrorClass)) {
    return { success: false, message: (error as Error).message };
  }

  console.error("Unexpected sale error:", error);
  return { success: false, message: "Something went wrong. Please try again." };
}
