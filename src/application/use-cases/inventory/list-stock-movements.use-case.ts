import type { IStockMovementRepository } from "@/application/repositories/stock-movement-repository";
import type { StockMovementWithProduct } from "@/entities/models/stock-movement";

export class ListStockMovementsUseCase {
  constructor(private readonly stockMovementRepository: IStockMovementRepository) {}

  execute(): Promise<StockMovementWithProduct[]> {
    return this.stockMovementRepository.list();
  }
}
