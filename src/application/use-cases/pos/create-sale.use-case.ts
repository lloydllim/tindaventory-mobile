import type { ISaleRepository } from "@/application/repositories/sale-repository";
import type { SaleRequest, SaleWithDetails } from "@/entities/models/sale";
import type { UserRole } from "@/entities/models/user-role";
import { assertRole } from "@/entities/policies/role-policy";

export class CreateSaleUseCase {
  constructor(private readonly saleRepository: ISaleRepository) {}

  execute(actorRole: UserRole, request: SaleRequest): Promise<SaleWithDetails> {
    assertRole(actorRole, ["MANAGER", "CASHIER"]);
    return this.saleRepository.create(request);
  }
}
