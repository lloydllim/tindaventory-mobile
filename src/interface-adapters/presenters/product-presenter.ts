import { NetworkError, UnauthorizedError } from "@/entities/errors/common-errors";
import { ProductError } from "@/entities/errors/product-errors";
import type { Product, ProductWithStock } from "@/entities/models/product";

export interface ProductViewModel {
  id: string;
  name: string;
  description: string | null;
  barcode: string;
  price: string;
  lowStockQuantity: number;
  picture: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductListItemViewModel extends ProductViewModel {
  quantityOnHand: number;
}

export interface ProductMutationResult {
  success: boolean;
  message?: string;
  product?: ProductViewModel;
}

const KNOWN_ERRORS = [ProductError, UnauthorizedError, NetworkError];

export function presentProduct(product: Product): ProductViewModel {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    barcode: product.barcode,
    price: product.price,
    lowStockQuantity: product.lowStockQuantity,
    picture: product.picture,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export function presentProductList(products: ProductWithStock[]): ProductListItemViewModel[] {
  return products.map((product) => ({ ...presentProduct(product), quantityOnHand: product.quantityOnHand }));
}

export function presentProductMutationSuccess(product: Product): ProductMutationResult {
  return { success: true, product: presentProduct(product) };
}

export function presentProductMutationError(error: unknown): ProductMutationResult {
  if (KNOWN_ERRORS.some((ErrorClass) => error instanceof ErrorClass)) {
    return { success: false, message: (error as Error).message };
  }

  console.error("Unexpected product error:", error);
  return { success: false, message: "Something went wrong. Please try again." };
}
