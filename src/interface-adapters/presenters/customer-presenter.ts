import type { Customer } from "@/entities/models/customer";

export interface CustomerViewModel {
  id: string;
  name: string;
  phone: string | null;
  createdAt: string;
  updatedAt: string;
}

export function presentCustomer(customer: Customer): CustomerViewModel {
  return {
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    createdAt: customer.createdAt.toISOString(),
    updatedAt: customer.updatedAt.toISOString(),
  };
}

export function presentCustomerList(customers: Customer[]): CustomerViewModel[] {
  return customers.map(presentCustomer);
}
