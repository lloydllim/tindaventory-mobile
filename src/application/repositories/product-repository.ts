import type { PickedImage } from "@/entities/models/picked-image";
import type { Product, ProductRequest, ProductWithStock } from "@/entities/models/product";

/**
 * `picture` follows tindaventory-web's controller convention: a new
 * `PickedImage` replaces it, `null` removes it, `undefined` leaves it
 * unchanged.
 */
export interface IProductRepository {
  create(request: ProductRequest, picture: PickedImage | null | undefined): Promise<Product>;
  update(
    id: string,
    request: ProductRequest,
    picture: PickedImage | null | undefined
  ): Promise<Product>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<Product | null>;
  list(): Promise<ProductWithStock[]>;
}
