import { container } from "@di/container";
import { DI_SYMBOLS } from "@di/types";
import { CreateStockMovementUseCase } from "@/application/use-cases/inventory/create-stock-movement.use-case";
import { DeleteStockMovementUseCase } from "@/application/use-cases/inventory/delete-stock-movement.use-case";
import { GetStockMovementUseCase } from "@/application/use-cases/inventory/get-stock-movement.use-case";
import { ListStockMovementsUseCase } from "@/application/use-cases/inventory/list-stock-movements.use-case";
import { UpdateStockMovementUseCase } from "@/application/use-cases/inventory/update-stock-movement.use-case";
import { UnauthorizedError } from "@/entities/errors/common-errors";
import { createStockMovementRequest, type StockMovementRequestInput } from "@/entities/models/stock-movement";
import { getCurrentUserController } from "@/interface-adapters/controllers/get-current-user.controller";
import {
  presentStockMovementList,
  presentStockMovementMutationError,
  presentStockMovementMutationSuccess,
  presentStockMovementWithProduct,
  type StockMovementListItemViewModel,
  type StockMovementMutationResult,
} from "@/interface-adapters/presenters/stock-movement-presenter";

async function requireActor() {
  const currentUser = await getCurrentUserController();
  if (!currentUser.isAuthenticated || !currentUser.userId || !currentUser.role) {
    throw new UnauthorizedError("You must be logged in to do that.");
  }
  return { id: currentUser.userId, role: currentUser.role };
}

export async function createStockMovementController(
  input: StockMovementRequestInput
): Promise<StockMovementMutationResult> {
  try {
    const actor = await requireActor();
    const request = createStockMovementRequest(input);
    const stockMovementRepository = container.get(DI_SYMBOLS.STOCK_MOVEMENT_REPOSITORY);
    const useCase = new CreateStockMovementUseCase(stockMovementRepository);
    const stockMovement = await useCase.execute(actor.role, request);
    return presentStockMovementMutationSuccess(stockMovement);
  } catch (error) {
    return presentStockMovementMutationError(error);
  }
}

export async function updateStockMovementController(
  id: string,
  input: StockMovementRequestInput
): Promise<StockMovementMutationResult> {
  try {
    const actor = await requireActor();
    const request = createStockMovementRequest(input);
    const stockMovementRepository = container.get(DI_SYMBOLS.STOCK_MOVEMENT_REPOSITORY);
    const useCase = new UpdateStockMovementUseCase(stockMovementRepository);
    const stockMovement = await useCase.execute(actor.role, id, request);
    return presentStockMovementMutationSuccess(stockMovement);
  } catch (error) {
    return presentStockMovementMutationError(error);
  }
}

export async function deleteStockMovementController(id: string): Promise<StockMovementMutationResult> {
  try {
    const actor = await requireActor();
    const stockMovementRepository = container.get(DI_SYMBOLS.STOCK_MOVEMENT_REPOSITORY);
    const useCase = new DeleteStockMovementUseCase(stockMovementRepository);
    await useCase.execute(actor.role, id);
    return { success: true };
  } catch (error) {
    return presentStockMovementMutationError(error);
  }
}

export async function getStockMovementController(id: string): Promise<StockMovementListItemViewModel | null> {
  await requireActor();
  const stockMovementRepository = container.get(DI_SYMBOLS.STOCK_MOVEMENT_REPOSITORY);
  const useCase = new GetStockMovementUseCase(stockMovementRepository);
  const stockMovement = await useCase.execute(id);
  return stockMovement ? presentStockMovementWithProduct(stockMovement) : null;
}

export async function listStockMovementsController(): Promise<StockMovementListItemViewModel[]> {
  await requireActor();
  const stockMovementRepository = container.get(DI_SYMBOLS.STOCK_MOVEMENT_REPOSITORY);
  const useCase = new ListStockMovementsUseCase(stockMovementRepository);
  const stockMovements = await useCase.execute();
  return presentStockMovementList(stockMovements);
}
