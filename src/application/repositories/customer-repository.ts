import type { Customer } from "@/entities/models/customer";

/** Read-only for now - mobile only needs the POS checkout's customer picker. */
export interface ICustomerRepository {
  list(): Promise<Customer[]>;
}
