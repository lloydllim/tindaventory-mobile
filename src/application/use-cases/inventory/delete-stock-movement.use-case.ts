import type { IStockMovementRepository } from "@/application/repositories/stock-movement-repository";
import type { UserRole } from "@/entities/models/user-role";
import { assertRole } from "@/entities/policies/role-policy";

export class DeleteStockMovementUseCase {
  constructor(private readonly stockMovementRepository: IStockMovementRepository) {}

  execute(actorRole: UserRole, id: string): Promise<void> {
    assertRole(actorRole, ["MANAGER"]);
    return this.stockMovementRepository.delete(id);
  }
}
