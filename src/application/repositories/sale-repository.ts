import type { SaleRequest, SaleWithDetails } from "@/entities/models/sale";

export interface ISaleRepository {
  /**
   * Returns the created sale already joined with its details (product names,
   * customer name) so the receipt can render without a second round trip.
   * No update/delete - sales are immutable once created.
   */
  create(request: SaleRequest): Promise<SaleWithDetails>;
  findById(id: string): Promise<SaleWithDetails | null>;
  list(): Promise<SaleWithDetails[]>;
}
