import {
  InvalidPaymentMethodError,
  InvalidSaleItemsError,
  InvalidSalePaymentsError,
  InvalidSaleProductError,
  InvalidSaleQuantityError,
} from "@/entities/errors/sale-errors";

export type PaymentMethod = "CASH" | "ONLINE_WALLET" | "CARD";

export const PAYMENT_METHODS: PaymentMethod[] = ["CASH", "ONLINE_WALLET", "CARD"];

export interface SaleItem {
  id: string;
  productId: string;
  quantity: number;
  /** Snapshot of the product's price at the time of sale. */
  unitPrice: string;
}

/** One payment method's contribution to a sale's total ("hybrid pay"). */
export interface SalePayment {
  id: string;
  method: PaymentMethod;
  amount: string;
}

export interface Sale {
  id: string;
  customerId: string | null;
  payments: SalePayment[];
  items: SaleItem[];
  createdAt: Date;
  updatedAt: Date;
}

/** Read models for list/detail views, joined with display fields server-side. */
export interface SaleItemWithProduct extends SaleItem {
  productName: string;
}

export interface SaleWithDetails extends Sale {
  customerName: string | null;
  items: SaleItemWithProduct[];
}

export interface SaleItemRequestInput {
  productId: string;
  quantity: number | string;
}

export interface SalePaymentRequestInput {
  method: string;
  amount: number | string;
}

export interface SaleRequestInput {
  customerId?: string | null;
  items: SaleItemRequestInput[];
  payments: SalePaymentRequestInput[];
}

export interface SaleItemRequest {
  productId: string;
  quantity: number;
}

export interface SalePaymentRequest {
  method: PaymentMethod;
  amount: string;
}

export interface SaleRequest {
  customerId: string | null;
  items: SaleItemRequest[];
  payments: SalePaymentRequest[];
}

function isPaymentMethod(value: string): value is PaymentMethod {
  return (PAYMENT_METHODS as string[]).includes(value);
}

function parsePayments(input: SalePaymentRequestInput[]): SalePaymentRequest[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new InvalidSalePaymentsError();
  }

  const seenMethods = new Set<PaymentMethod>();
  return input.map((payment): SalePaymentRequest => {
    if (!isPaymentMethod(payment.method)) {
      throw new InvalidPaymentMethodError();
    }
    if (seenMethods.has(payment.method)) {
      throw new InvalidSalePaymentsError();
    }
    seenMethods.add(payment.method);

    const amount = Number(payment.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new InvalidSalePaymentsError();
    }

    return { method: payment.method, amount: amount.toFixed(2) };
  });
}

/**
 * Validates the order invariants: at least one product line with a positive
 * whole quantity (each product listed once), and one or more payment lines
 * (each a valid, unique method with a positive amount) covering the sale
 * "hybrid pay" style. Ported from tindaventory-web's
 * src/entities/models/sale.ts - whether the payment amounts actually sum to
 * the sale's total is enforced server-side (`assertSplitPaymentTotal`), since
 * the true total depends on each product's *current* server-resolved price.
 */
export function createSaleRequest(input: SaleRequestInput): SaleRequest {
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new InvalidSaleItemsError();
  }

  const seenProductIds = new Set<string>();
  const items = input.items.map((item): SaleItemRequest => {
    const productId = item.productId.trim();
    if (!productId) {
      throw new InvalidSaleProductError();
    }
    if (seenProductIds.has(productId)) {
      throw new InvalidSaleItemsError();
    }
    seenProductIds.add(productId);

    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new InvalidSaleQuantityError();
    }

    return { productId, quantity };
  });

  return {
    customerId: input.customerId?.trim() || null,
    items,
    payments: parsePayments(input.payments),
  };
}
