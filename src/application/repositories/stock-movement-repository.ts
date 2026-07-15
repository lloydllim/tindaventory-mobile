import type {
  StockMovement,
  StockMovementRequest,
  StockMovementWithProduct,
} from "@/entities/models/stock-movement";

export interface IStockMovementRepository {
  create(request: StockMovementRequest): Promise<StockMovement>;
  update(id: string, request: StockMovementRequest): Promise<StockMovement>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<StockMovementWithProduct | null>;
  list(): Promise<StockMovementWithProduct[]>;
}
