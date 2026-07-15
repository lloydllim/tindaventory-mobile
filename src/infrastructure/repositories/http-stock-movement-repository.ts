import type { IStockMovementRepository } from "@/application/repositories/stock-movement-repository";
import { NetworkError } from "@/entities/errors/common-errors";
import { StockMovementError } from "@/entities/errors/stock-movement-errors";
import type {
  StockMovement,
  StockMovementRequest,
  StockMovementWithProduct,
} from "@/entities/models/stock-movement";
import { apiRequest } from "@/infrastructure/http/api-client";

/**
 * Calls the REST contract tindaventory-web's mobile handoff doc (§5) assigns
 * to Stock Movements. AS OF WRITING THIS, THESE ROUTES DON'T EXIST YET in
 * tindaventory-web - same situation as products (see
 * http-product-repository.ts). Someone needs to add, as thin wrappers around
 * a new `src/interface-adapters/controllers/stock-movement.controller.ts` on
 * the web side:
 *
 *   GET    /api/stock-movements         -> 200 StockMovementWithProductJson[]
 *   POST   /api/stock-movements         -> 201 StockMovementMutationResultJson
 *   GET    /api/stock-movements/[id]    -> 200 StockMovementWithProductJson, or 404 if missing
 *   PATCH  /api/stock-movements/[id]    -> 200 StockMovementMutationResultJson
 *   DELETE /api/stock-movements/[id]    -> 200 StockMovementMutationResultJson
 *
 * Bodies are JSON. `StockMovementWithProductJson` joins the product's
 * `name`/`picture` server-side so the mobile list/detail screens don't need a
 * second round trip per row.
 */

interface StockMovementJson {
  id: string;
  productId: string;
  action: "STOCK_IN" | "STOCK_OUT";
  quantity: number;
  remarks: string | null;
  saleId: string | null;
  createdAt: string;
  updatedAt: string;
}

interface StockMovementWithProductJson extends StockMovementJson {
  productName: string;
  productPicture: string | null;
}

interface StockMovementMutationResultJson {
  success: boolean;
  message?: string;
  stockMovement?: StockMovementJson;
}

function toStockMovement(json: StockMovementJson): StockMovement {
  return { ...json, createdAt: new Date(json.createdAt), updatedAt: new Date(json.updatedAt) };
}

function toStockMovementWithProduct(json: StockMovementWithProductJson): StockMovementWithProduct {
  return { ...toStockMovement(json), productName: json.productName, productPicture: json.productPicture };
}

async function parseJson<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    throw new NetworkError();
  }
}

async function readMutationResult(response: Response): Promise<StockMovement> {
  const body = await parseJson<StockMovementMutationResultJson>(response);
  if (!body.success || !body.stockMovement) {
    throw new StockMovementError(body.message ?? "Something went wrong. Please try again.");
  }
  return toStockMovement(body.stockMovement);
}

export class HttpStockMovementRepository implements IStockMovementRepository {
  async create(request: StockMovementRequest): Promise<StockMovement> {
    const response = await apiRequest("/api/stock-movements", { method: "POST", body: request });
    return readMutationResult(response);
  }

  async update(id: string, request: StockMovementRequest): Promise<StockMovement> {
    const response = await apiRequest(`/api/stock-movements/${id}`, { method: "PATCH", body: request });
    return readMutationResult(response);
  }

  async delete(id: string): Promise<void> {
    const response = await apiRequest(`/api/stock-movements/${id}`, { method: "DELETE" });
    const body = await parseJson<StockMovementMutationResultJson>(response);
    if (!body.success) {
      throw new StockMovementError(body.message ?? "Something went wrong. Please try again.");
    }
  }

  async findById(id: string): Promise<StockMovementWithProduct | null> {
    const response = await apiRequest(`/api/stock-movements/${id}`);
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new StockMovementError("Something went wrong. Please try again.");
    }
    return toStockMovementWithProduct(await parseJson<StockMovementWithProductJson>(response));
  }

  async list(): Promise<StockMovementWithProduct[]> {
    const response = await apiRequest("/api/stock-movements");
    if (!response.ok) {
      throw new StockMovementError("Something went wrong. Please try again.");
    }
    const json = await parseJson<StockMovementWithProductJson[]>(response);
    return json.map(toStockMovementWithProduct);
  }
}
