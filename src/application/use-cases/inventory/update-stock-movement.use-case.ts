import type { IStockMovementRepository } from "@/application/repositories/stock-movement-repository";
import type { StockMovement, StockMovementRequest } from "@/entities/models/stock-movement";
import type { UserRole } from "@/entities/models/user-role";
import { assertRole } from "@/entities/policies/role-policy";

export class UpdateStockMovementUseCase {
  constructor(private readonly stockMovementRepository: IStockMovementRepository) {}

  execute(actorRole: UserRole, id: string, request: StockMovementRequest): Promise<StockMovement> {
    assertRole(actorRole, ["MANAGER", "INVENTORY"]);
    return this.stockMovementRepository.update(id, request);
  }
}
