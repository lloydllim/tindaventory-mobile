import type { ISaleRepository } from "@/application/repositories/sale-repository";
import type { SaleWithDetails } from "@/entities/models/sale";

export class ListSalesUseCase {
  constructor(private readonly saleRepository: ISaleRepository) {}

  execute(): Promise<SaleWithDetails[]> {
    return this.saleRepository.list();
  }
}
