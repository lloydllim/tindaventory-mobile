import type { IStockMovementRepository } from "@/application/repositories/stock-movement-repository";
import type { StockMovementWithProduct } from "@/entities/models/stock-movement";

export class GetStockMovementUseCase {
  constructor(private readonly stockMovementRepository: IStockMovementRepository) {}

  execute(id: string): Promise<StockMovementWithProduct | null> {
    return this.stockMovementRepository.findById(id);
  }
}
