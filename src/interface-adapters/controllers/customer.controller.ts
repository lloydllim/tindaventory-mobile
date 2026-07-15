import { container } from "@di/container";
import { DI_SYMBOLS } from "@di/types";
import { ListCustomersUseCase } from "@/application/use-cases/customers/list-customers.use-case";
import { UnauthorizedError } from "@/entities/errors/common-errors";
import { getCurrentUserController } from "@/interface-adapters/controllers/get-current-user.controller";
import {
  presentCustomerList,
  type CustomerViewModel,
} from "@/interface-adapters/presenters/customer-presenter";

async function requireActor() {
  const currentUser = await getCurrentUserController();
  if (!currentUser.isAuthenticated || !currentUser.userId || !currentUser.role) {
    throw new UnauthorizedError("You must be logged in to do that.");
  }
  return { id: currentUser.userId, role: currentUser.role };
}

export async function listCustomersController(): Promise<CustomerViewModel[]> {
  await requireActor();
  const customerRepository = container.get(DI_SYMBOLS.CUSTOMER_REPOSITORY);
  const useCase = new ListCustomersUseCase(customerRepository);
  const customers = await useCase.execute();
  return presentCustomerList(customers);
}
