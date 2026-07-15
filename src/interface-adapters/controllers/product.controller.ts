import { container } from "@di/container";
import { DI_SYMBOLS } from "@di/types";
import { CreateProductUseCase } from "@/application/use-cases/inventory/create-product.use-case";
import { DeleteProductUseCase } from "@/application/use-cases/inventory/delete-product.use-case";
import { GetProductUseCase } from "@/application/use-cases/inventory/get-product.use-case";
import { ListProductsUseCase } from "@/application/use-cases/inventory/list-products.use-case";
import { UpdateProductUseCase } from "@/application/use-cases/inventory/update-product.use-case";
import { UnauthorizedError } from "@/entities/errors/common-errors";
import { InvalidProductImageError } from "@/entities/errors/product-errors";
import type { PickedImage } from "@/entities/models/picked-image";
import { createProductRequest, type ProductRequestInput } from "@/entities/models/product";
import { getCurrentUserController } from "@/interface-adapters/controllers/get-current-user.controller";
import {
  presentProduct,
  presentProductList,
  presentProductMutationError,
  presentProductMutationSuccess,
  type ProductListItemViewModel,
  type ProductMutationResult,
  type ProductViewModel,
} from "@/interface-adapters/presenters/product-presenter";

const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_PRODUCT_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export interface ProductFormInput extends ProductRequestInput {
  /** A newly picked file to upload, `null` to remove the current picture, or `undefined` to leave it unchanged. */
  picture?: PickedImage | null;
}

async function requireActor() {
  const currentUser = await getCurrentUserController();
  if (!currentUser.isAuthenticated || !currentUser.userId || !currentUser.role) {
    throw new UnauthorizedError("You must be logged in to do that.");
  }
  return { id: currentUser.userId, role: currentUser.role };
}

function validateProductImage(picture: PickedImage): void {
  if (!ALLOWED_PRODUCT_IMAGE_TYPES.has(picture.mimeType)) {
    throw new InvalidProductImageError("Picture must be a JPEG, PNG, WEBP, or GIF image.");
  }
  if (picture.size > MAX_PRODUCT_IMAGE_BYTES) {
    throw new InvalidProductImageError("Picture must be smaller than 5MB.");
  }
}

export async function createProductController(input: ProductFormInput): Promise<ProductMutationResult> {
  try {
    const actor = await requireActor();
    if (input.picture) {
      validateProductImage(input.picture);
    }
    const request = createProductRequest(input);
    const productRepository = container.get(DI_SYMBOLS.PRODUCT_REPOSITORY);
    const useCase = new CreateProductUseCase(productRepository);
    const product = await useCase.execute(actor.role, request, input.picture);
    return presentProductMutationSuccess(product);
  } catch (error) {
    return presentProductMutationError(error);
  }
}

export async function updateProductController(
  id: string,
  input: ProductFormInput
): Promise<ProductMutationResult> {
  try {
    const actor = await requireActor();
    if (input.picture) {
      validateProductImage(input.picture);
    }
    const request = createProductRequest(input);
    const productRepository = container.get(DI_SYMBOLS.PRODUCT_REPOSITORY);
    const useCase = new UpdateProductUseCase(productRepository);
    const product = await useCase.execute(actor.role, id, request, input.picture);
    return presentProductMutationSuccess(product);
  } catch (error) {
    return presentProductMutationError(error);
  }
}

export async function deleteProductController(id: string): Promise<ProductMutationResult> {
  try {
    const actor = await requireActor();
    const productRepository = container.get(DI_SYMBOLS.PRODUCT_REPOSITORY);
    const useCase = new DeleteProductUseCase(productRepository);
    await useCase.execute(actor.role, id);
    return { success: true };
  } catch (error) {
    return presentProductMutationError(error);
  }
}

export async function getProductController(id: string): Promise<ProductViewModel | null> {
  await requireActor();
  const productRepository = container.get(DI_SYMBOLS.PRODUCT_REPOSITORY);
  const useCase = new GetProductUseCase(productRepository);
  const product = await useCase.execute(id);
  return product ? presentProduct(product) : null;
}

export async function listProductsController(): Promise<ProductListItemViewModel[]> {
  await requireActor();
  const productRepository = container.get(DI_SYMBOLS.PRODUCT_REPOSITORY);
  const useCase = new ListProductsUseCase(productRepository);
  const products = await useCase.execute();
  return presentProductList(products);
}
