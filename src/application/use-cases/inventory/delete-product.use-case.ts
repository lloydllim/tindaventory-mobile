import type { IProductRepository } from "@/application/repositories/product-repository";
import type { UserRole } from "@/entities/models/user-role";
import { assertRole } from "@/entities/policies/role-policy";

export class DeleteProductUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  execute(actorRole: UserRole, id: string): Promise<void> {
    assertRole(actorRole, ["MANAGER"]);
    return this.productRepository.delete(id);
  }
}
