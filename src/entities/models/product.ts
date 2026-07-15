import {
  InvalidBarcodeError,
  InvalidLowStockQuantityError,
  InvalidPriceError,
  InvalidProductNameError,
} from "@/entities/errors/product-errors";

/** Default reorder point for new products when the form leaves it blank. */
export const DEFAULT_LOW_STOCK_QUANTITY = 10;

export interface Product {
  id: string;
  name: string;
  description: string | null;
  barcode: string;
  price: string;
  lowStockQuantity: number;
  picture: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductWithStock extends Product {
  quantityOnHand: number;
}

export interface ProductRequestInput {
  name: string;
  description?: string | null;
  barcode: string;
  price: string;
  lowStockQuantity?: number | string | null;
}

export interface ProductRequest {
  name: string;
  description: string | null;
  barcode: string;
  price: string;
  lowStockQuantity: number;
}

const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;

function parseLowStockQuantity(input: number | string | null | undefined): number {
  if (input === undefined || input === null || input === "") {
    return DEFAULT_LOW_STOCK_QUANTITY;
  }
  const quantity = Number(input);
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new InvalidLowStockQuantityError();
  }
  return quantity;
}

/**
 * Validates product invariants (non-empty identity fields, a well-formed
 * positive price, a non-negative whole-number reorder point) before the
 * request reaches the use case. Ported verbatim from tindaventory-web's
 * src/entities/models/product.ts - picture is handled separately (see
 * interface-adapters/controllers/product.controller.ts) since on mobile it's
 * a locally-picked file, not a resolved storage path.
 */
export function createProductRequest(input: ProductRequestInput): ProductRequest {
  const name = input.name.trim();
  const barcode = input.barcode.trim();
  const price = input.price.trim();

  if (name.length < 1) {
    throw new InvalidProductNameError();
  }
  if (barcode.length < 1) {
    throw new InvalidBarcodeError();
  }
  if (!PRICE_PATTERN.test(price) || Number(price) <= 0) {
    throw new InvalidPriceError();
  }

  return {
    name,
    barcode,
    price,
    lowStockQuantity: parseLowStockQuantity(input.lowStockQuantity),
    description: input.description?.trim() || null,
  };
}
