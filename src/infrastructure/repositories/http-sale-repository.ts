import type { ISaleRepository } from "@/application/repositories/sale-repository";
import { NetworkError } from "@/entities/errors/common-errors";
import { SaleError } from "@/entities/errors/sale-errors";
import type { PaymentMethod, SaleRequest, SaleWithDetails } from "@/entities/models/sale";
import { apiRequest } from "@/infrastructure/http/api-client";

/**
 * Calls tindaventory-web's Sales REST routes:
 *
 *   GET  /api/sales        -> 200 SaleViewModel[] (presented server-side)
 *   POST /api/sales        -> 200 { success, message?, sale?: SaleViewModel }
 *   GET  /api/sales/[id]   -> 200 SaleViewModel, or 404 if missing
 *
 * No PATCH/DELETE - sales are immutable once created. The web presenter
 * ships computed fields (lineTotal, totalAmount, percentage) alongside the
 * raw ones; this repository maps only the raw fields into the domain read
 * model and lets the mobile presenter recompute the derived values, so both
 * apps share one source of truth for that arithmetic (entities/models/money).
 */

interface SaleItemJson {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: string;
}

interface SalePaymentJson {
  id: string;
  method: PaymentMethod;
  amount: string;
}

interface SaleJson {
  id: string;
  customerId: string | null;
  customerName: string | null;
  payments: SalePaymentJson[];
  items: SaleItemJson[];
  createdAt: string;
  updatedAt: string;
}

interface SaleMutationResultJson {
  success: boolean;
  message?: string;
  sale?: SaleJson;
}

function toSaleWithDetails(json: SaleJson): SaleWithDetails {
  return {
    id: json.id,
    customerId: json.customerId,
    customerName: json.customerName,
    payments: json.payments.map((payment) => ({ id: payment.id, method: payment.method, amount: payment.amount })),
    items: json.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    })),
    createdAt: new Date(json.createdAt),
    updatedAt: new Date(json.updatedAt),
  };
}

async function parseJson<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    throw new NetworkError();
  }
}

export class HttpSaleRepository implements ISaleRepository {
  async create(request: SaleRequest): Promise<SaleWithDetails> {
    const response = await apiRequest("/api/sales", { method: "POST", body: request });
    const body = await parseJson<SaleMutationResultJson>(response);
    if (!body.success || !body.sale) {
      throw new SaleError(body.message ?? "Something went wrong. Please try again.");
    }
    return toSaleWithDetails(body.sale);
  }

  async findById(id: string): Promise<SaleWithDetails | null> {
    const response = await apiRequest(`/api/sales/${id}`);
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new SaleError("Something went wrong. Please try again.");
    }
    return toSaleWithDetails(await parseJson<SaleJson>(response));
  }

  async list(): Promise<SaleWithDetails[]> {
    const response = await apiRequest("/api/sales");
    if (!response.ok) {
      throw new SaleError("Something went wrong. Please try again.");
    }
    const json = await parseJson<SaleJson[]>(response);
    return json.map(toSaleWithDetails);
  }
}
