export class ProductError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductError";
  }
}

export class InvalidProductNameError extends ProductError {
  constructor() {
    super("Product name is required.");
    this.name = "InvalidProductNameError";
  }
}

export class InvalidBarcodeError extends ProductError {
  constructor() {
    super("Barcode is required.");
    this.name = "InvalidBarcodeError";
  }
}

export class InvalidPriceError extends ProductError {
  constructor() {
    super("Price must be a positive number with up to 2 decimal places.");
    this.name = "InvalidPriceError";
  }
}

export class InvalidLowStockQuantityError extends ProductError {
  constructor() {
    super("Low stock quantity must be a whole number of 0 or more.");
    this.name = "InvalidLowStockQuantityError";
  }
}

export class InvalidProductImageError extends ProductError {
  constructor(message: string) {
    super(message);
    this.name = "InvalidProductImageError";
  }
}
