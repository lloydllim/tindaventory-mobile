import { NetworkError, UnauthorizedError } from "@/entities/errors/common-errors";
import { StockMovementError } from "@/entities/errors/stock-movement-errors";
import type {
  StockMovement,
  StockMovementAction,
  StockMovementWithProduct,
} from "@/entities/models/stock-movement";

export interface StockMovementViewModel {
  id: string;
  productId: string;
  action: StockMovementAction;
  quantity: number;
  remarks: string | null;
  saleId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovementListItemViewModel extends StockMovementViewModel {
  productName: string;
  productPicture: string | null;
}

export interface StockMovementMutationResult {
  success: boolean;
  message?: string;
  stockMovement?: StockMovementViewModel;
}

const KNOWN_ERRORS = [StockMovementError, UnauthorizedError, NetworkError];

export function presentStockMovement(stockMovement: StockMovement): StockMovementViewModel {
  return {
    id: stockMovement.id,
    productId: stockMovement.productId,
    action: stockMovement.action,
    quantity: stockMovement.quantity,
    remarks: stockMovement.remarks,
    saleId: stockMovement.saleId,
    createdAt: stockMovement.createdAt.toISOString(),
    updatedAt: stockMovement.updatedAt.toISOString(),
  };
}

export function presentStockMovementWithProduct(
  stockMovement: StockMovementWithProduct
): StockMovementListItemViewModel {
  return {
    ...presentStockMovement(stockMovement),
    productName: stockMovement.productName,
    productPicture: stockMovement.productPicture,
  };
}

export function presentStockMovementList(
  stockMovements: StockMovementWithProduct[]
): StockMovementListItemViewModel[] {
  return stockMovements.map(presentStockMovementWithProduct);
}

export function presentStockMovementMutationSuccess(stockMovement: StockMovement): StockMovementMutationResult {
  return { success: true, stockMovement: presentStockMovement(stockMovement) };
}

export function presentStockMovementMutationError(error: unknown): StockMovementMutationResult {
  if (KNOWN_ERRORS.some((ErrorClass) => error instanceof ErrorClass)) {
    return { success: false, message: (error as Error).message };
  }

  console.error("Unexpected stock movement error:", error);
  return { success: false, message: "Something went wrong. Please try again." };
}
