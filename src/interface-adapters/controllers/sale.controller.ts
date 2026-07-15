import { container } from "@di/container";
import { DI_SYMBOLS } from "@di/types";
import { CreateSaleUseCase } from "@/application/use-cases/pos/create-sale.use-case";
import { GetSaleUseCase } from "@/application/use-cases/pos/get-sale.use-case";
import { ListSalesUseCase } from "@/application/use-cases/pos/list-sales.use-case";
import { UnauthorizedError } from "@/entities/errors/common-errors";
import { createSaleRequest, type SaleRequestInput } from "@/entities/models/sale";
import { getCurrentUserController } from "@/interface-adapters/controllers/get-current-user.controller";
import {
  presentSale,
  presentSaleList,
  presentSaleMutationError,
  presentSaleMutationSuccess,
  type SaleMutationResult,
  type SaleViewModel,
} from "@/interface-adapters/presenters/sale-presenter";

async function requireActor() {
  const currentUser = await getCurrentUserController();
  if (!currentUser.isAuthenticated || !currentUser.userId || !currentUser.role) {
    throw new UnauthorizedError("You must be logged in to do that.");
  }
  return { id: currentUser.userId, role: currentUser.role };
}

export async function createSaleController(input: SaleRequestInput): Promise<SaleMutationResult> {
  try {
    const actor = await requireActor();
    const request = createSaleRequest(input);
    const saleRepository = container.get(DI_SYMBOLS.SALE_REPOSITORY);
    const useCase = new CreateSaleUseCase(saleRepository);
    const sale = await useCase.execute(actor.role, request);
    return presentSaleMutationSuccess(sale);
  } catch (error) {
    return presentSaleMutationError(error);
  }
}

export async function getSaleController(id: string): Promise<SaleViewModel | null> {
  await requireActor();
  const saleRepository = container.get(DI_SYMBOLS.SALE_REPOSITORY);
  const useCase = new GetSaleUseCase(saleRepository);
  const sale = await useCase.execute(id);
  return sale ? presentSale(sale) : null;
}

export async function listSalesController(): Promise<SaleViewModel[]> {
  await requireActor();
  const saleRepository = container.get(DI_SYMBOLS.SALE_REPOSITORY);
  const useCase = new ListSalesUseCase(saleRepository);
  const sales = await useCase.execute();
  return presentSaleList(sales);
}
