import { createContainer } from "@evyweb/ioctopus";

import { HttpCustomerRepository } from "@/infrastructure/repositories/http-customer-repository";
import { HttpProductRepository } from "@/infrastructure/repositories/http-product-repository";
import { HttpSaleRepository } from "@/infrastructure/repositories/http-sale-repository";
import { HttpStaffRepository } from "@/infrastructure/repositories/http-staff-repository";
import { HttpStockMovementRepository } from "@/infrastructure/repositories/http-stock-movement-repository";
import { SupabaseAuthService } from "@/infrastructure/services/supabase-auth-service";

import { DI_SYMBOLS, type DI_RETURN_TYPES } from "./types";

export const container = createContainer<DI_RETURN_TYPES>();

container.bind(DI_SYMBOLS.AUTH_SERVICE).toClass(SupabaseAuthService);
container.bind(DI_SYMBOLS.PRODUCT_REPOSITORY).toClass(HttpProductRepository);
container.bind(DI_SYMBOLS.STOCK_MOVEMENT_REPOSITORY).toClass(HttpStockMovementRepository);
container.bind(DI_SYMBOLS.SALE_REPOSITORY).toClass(HttpSaleRepository);
container.bind(DI_SYMBOLS.STAFF_REPOSITORY).toClass(HttpStaffRepository);
container.bind(DI_SYMBOLS.CUSTOMER_REPOSITORY).toClass(HttpCustomerRepository);
