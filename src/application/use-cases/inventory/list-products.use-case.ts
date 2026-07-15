import type { IProductRepository } from "@/application/repositories/product-repository";
import type { ProductWithStock } from "@/entities/models/product";

export class ListProductsUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  execute(): Promise<ProductWithStock[]> {
    return this.productRepository.list();
  }
}
