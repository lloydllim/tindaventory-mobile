import type { ISaleRepository } from "@/application/repositories/sale-repository";
import type { SaleWithDetails } from "@/entities/models/sale";

export class GetSaleUseCase {
  constructor(private readonly saleRepository: ISaleRepository) {}

  execute(id: string): Promise<SaleWithDetails | null> {
    return this.saleRepository.findById(id);
  }
}
