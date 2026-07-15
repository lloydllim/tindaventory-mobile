import type { IProductRepository } from "@/application/repositories/product-repository";
import type { Product } from "@/entities/models/product";

export class GetProductUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  execute(id: string): Promise<Product | null> {
    return this.productRepository.findById(id);
  }
}
