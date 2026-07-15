import type { ICustomerRepository } from "@/application/repositories/customer-repository";
import type { Customer } from "@/entities/models/customer";

export class ListCustomersUseCase {
  constructor(private readonly customerRepository: ICustomerRepository) {}

  execute(): Promise<Customer[]> {
    return this.customerRepository.list();
  }
}
