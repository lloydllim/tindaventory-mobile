import type { ICustomerRepository } from "@/application/repositories/customer-repository";
import type { IProductRepository } from "@/application/repositories/product-repository";
import type { ISaleRepository } from "@/application/repositories/sale-repository";
import type { IStaffRepository } from "@/application/repositories/staff-repository";
import type { IStockMovementRepository } from "@/application/repositories/stock-movement-repository";
import type { IAuthService } from "@/application/services/auth-service";

// Each symbol must be its own top-level `const Symbol(...)` - TS only infers
// `unique symbol` for const variable declarations, not for properties inside
// an object literal (even with `as const`). Without distinct unique-symbol
// types, container.get(...) can't narrow to the right interface and instead
// returns a union of every bound type.
const AUTH_SERVICE = Symbol("AUTH_SERVICE");
const PRODUCT_REPOSITORY = Symbol("PRODUCT_REPOSITORY");
const STOCK_MOVEMENT_REPOSITORY = Symbol("STOCK_MOVEMENT_REPOSITORY");
const SALE_REPOSITORY = Symbol("SALE_REPOSITORY");
const STAFF_REPOSITORY = Symbol("STAFF_REPOSITORY");
const CUSTOMER_REPOSITORY = Symbol("CUSTOMER_REPOSITORY");

export const DI_SYMBOLS = {
  AUTH_SERVICE,
  PRODUCT_REPOSITORY,
  STOCK_MOVEMENT_REPOSITORY,
  SALE_REPOSITORY,
  STAFF_REPOSITORY,
  CUSTOMER_REPOSITORY,
} as const;

export interface DI_RETURN_TYPES {
  [DI_SYMBOLS.AUTH_SERVICE]: IAuthService;
  [DI_SYMBOLS.PRODUCT_REPOSITORY]: IProductRepository;
  [DI_SYMBOLS.STOCK_MOVEMENT_REPOSITORY]: IStockMovementRepository;
  [DI_SYMBOLS.SALE_REPOSITORY]: ISaleRepository;
  [DI_SYMBOLS.STAFF_REPOSITORY]: IStaffRepository;
  [DI_SYMBOLS.CUSTOMER_REPOSITORY]: ICustomerRepository;
}
