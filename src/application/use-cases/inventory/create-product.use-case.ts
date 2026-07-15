import type { IProductRepository } from "@/application/repositories/product-repository";
import type { PickedImage } from "@/entities/models/picked-image";
import type { Product, ProductRequest } from "@/entities/models/product";
import type { UserRole } from "@/entities/models/user-role";
import { assertRole } from "@/entities/policies/role-policy";

export class CreateProductUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  execute(
    actorRole: UserRole,
    request: ProductRequest,
    picture: PickedImage | null | undefined
  ): Promise<Product> {
    assertRole(actorRole, ["MANAGER", "INVENTORY"]);
    return this.productRepository.create(request, picture);
  }
}
