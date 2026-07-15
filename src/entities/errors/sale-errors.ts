export class SaleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SaleError";
  }
}

export class InvalidSaleProductError extends SaleError {
  constructor() {
    super("Select a product.");
    this.name = "InvalidSaleProductError";
  }
}

export class InvalidPaymentMethodError extends SaleError {
  constructor() {
    super("Select a valid payment method.");
    this.name = "InvalidPaymentMethodError";
  }
}

export class InvalidSalePaymentsError extends SaleError {
  constructor() {
    super("Add at least one payment, with each method used only once and a positive amount.");
    this.name = "InvalidSalePaymentsError";
  }
}

export class InvalidSaleQuantityError extends SaleError {
  constructor() {
    super("Quantity must be a positive whole number.");
    this.name = "InvalidSaleQuantityError";
  }
}

export class InvalidSaleItemsError extends SaleError {
  constructor() {
    super("Add at least one product, with each product listed only once.");
    this.name = "InvalidSaleItemsError";
  }
}
