import type { ICustomerRepository } from "@/application/repositories/customer-repository";
import { NetworkError } from "@/entities/errors/common-errors";
import { CustomerError } from "@/entities/errors/customer-errors";
import type { Customer } from "@/entities/models/customer";
import { apiRequest } from "@/infrastructure/http/api-client";

/**
 * Calls tindaventory-web's GET /api/customers (200 CustomerViewModel[]).
 * Mobile only lists customers today (POS checkout picker); the web API also
 * offers full CRUD if a customers module lands here later.
 */

interface CustomerJson {
  id: string;
  name: string;
  phone: string | null;
  createdAt: string;
  updatedAt: string;
}

export class HttpCustomerRepository implements ICustomerRepository {
  async list(): Promise<Customer[]> {
    const response = await apiRequest("/api/customers");
    if (!response.ok) {
      throw new CustomerError("Something went wrong. Please try again.");
    }
    let json: CustomerJson[];
    try {
      json = (await response.json()) as CustomerJson[];
    } catch {
      throw new NetworkError();
    }
    return json.map((customer) => ({
      ...customer,
      createdAt: new Date(customer.createdAt),
      updatedAt: new Date(customer.updatedAt),
    }));
  }
}
