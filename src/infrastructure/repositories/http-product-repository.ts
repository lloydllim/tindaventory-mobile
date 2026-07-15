import { File as FileSystemFile } from "expo-file-system";

import type { IProductRepository } from "@/application/repositories/product-repository";
import { NetworkError } from "@/entities/errors/common-errors";
import { ProductError } from "@/entities/errors/product-errors";
import type { PickedImage } from "@/entities/models/picked-image";
import type { Product, ProductRequest, ProductWithStock } from "@/entities/models/product";
import { apiRequest } from "@/infrastructure/http/api-client";

/**
 * Calls the REST contract tindaventory-web's mobile handoff doc (§5) assigns
 * to Products. AS OF WRITING THIS, THOSE ROUTES DON'T EXIST YET in
 * tindaventory-web - only `/api/auth/me` is built. Someone needs to add, as
 * thin wrappers around the existing `src/interface-adapters/controllers/
 * product.controller.ts` (same pattern as `app/api/auth/me/route.ts`, using
 * `lib/supabase/bearer.ts` for auth):
 *
 *   GET    /api/products         -> 200 ProductListItemViewModel[]
 *   POST   /api/products         -> 201 ProductMutationResult
 *   GET    /api/products/[id]    -> 200 ProductViewModel, or 404 if missing
 *   PATCH  /api/products/[id]    -> 200 ProductMutationResult
 *   DELETE /api/products/[id]    -> 200 ProductMutationResult
 *
 * POST/PATCH bodies are `multipart/form-data` (not JSON) so a picture can
 * ride along in the same request as the text fields - this maps directly
 * onto the controller's existing `ProductFormInput` shape once the route
 * handler does `await request.formData()`. Field-presence tri-state for
 * `picture` mirrors the controller's `File | null | undefined` contract:
 * omitted = leave unchanged, empty string = remove, a file part = replace.
 * `ProductViewModel`/`ProductMutationResult` shapes match
 * tindaventory-web's `src/interface-adapters/presenters/product-presenter.ts`.
 */

interface ProductJson {
  id: string;
  name: string;
  description: string | null;
  barcode: string;
  price: string;
  lowStockQuantity: number;
  picture: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ProductListItemJson extends ProductJson {
  quantityOnHand: number;
}

interface ProductMutationResultJson {
  success: boolean;
  message?: string;
  product?: ProductJson;
}

function toProduct(json: ProductJson): Product {
  return { ...json, createdAt: new Date(json.createdAt), updatedAt: new Date(json.updatedAt) };
}

function toProductWithStock(json: ProductListItemJson): ProductWithStock {
  return { ...toProduct(json), quantityOnHand: json.quantityOnHand };
}

function buildFormBody(request: ProductRequest, picture: PickedImage | null | undefined): FormData {
  const form = new FormData();
  form.append("name", request.name);
  form.append("barcode", request.barcode);
  form.append("price", request.price);
  form.append("lowStockQuantity", String(request.lowStockQuantity));
  if (request.description !== null) {
    form.append("description", request.description);
  }
  if (picture === null) {
    form.append("picture", "");
  } else if (picture !== undefined) {
    // Expo SDK 57 replaces global fetch with its WinterCG implementation, whose
    // FormData converter rejects RN's legacy `{ uri, name, type }` file part
    // ("Unsupported FormDataPart implementation") and only accepts strings and
    // Blob-interface objects. expo-file-system's File wraps the picked local
    // URI and implements Blob (name/type/bytes()), which that converter streams.
    form.append("picture", new FileSystemFile(picture.uri) as unknown as Blob);
  }
  return form;
}

async function parseJson<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    throw new NetworkError();
  }
}

async function readMutationResult(response: Response): Promise<Product> {
  const body = await parseJson<ProductMutationResultJson>(response);
  if (!body.success || !body.product) {
    throw new ProductError(body.message ?? "Something went wrong. Please try again.");
  }
  return toProduct(body.product);
}

export class HttpProductRepository implements IProductRepository {
  async create(request: ProductRequest, picture: PickedImage | null | undefined): Promise<Product> {
    const response = await apiRequest("/api/products", {
      method: "POST",
      body: buildFormBody(request, picture),
    });
    return readMutationResult(response);
  }

  async update(
    id: string,
    request: ProductRequest,
    picture: PickedImage | null | undefined
  ): Promise<Product> {
    const response = await apiRequest(`/api/products/${id}`, {
      method: "PATCH",
      body: buildFormBody(request, picture),
    });
    return readMutationResult(response);
  }

  async delete(id: string): Promise<void> {
    const response = await apiRequest(`/api/products/${id}`, { method: "DELETE" });
    const body = await parseJson<ProductMutationResultJson>(response);
    if (!body.success) {
      throw new ProductError(body.message ?? "Something went wrong. Please try again.");
    }
  }

  async findById(id: string): Promise<Product | null> {
    const response = await apiRequest(`/api/products/${id}`);
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new ProductError("Something went wrong. Please try again.");
    }
    return toProduct(await parseJson<ProductJson>(response));
  }

  async list(): Promise<ProductWithStock[]> {
    const response = await apiRequest("/api/products");
    if (!response.ok) {
      throw new ProductError("Something went wrong. Please try again.");
    }
    const json = await parseJson<ProductListItemJson[]>(response);
    return json.map(toProductWithStock);
  }
}
