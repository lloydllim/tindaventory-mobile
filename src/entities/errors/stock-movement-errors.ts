export class StockMovementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StockMovementError";
  }
}

export class InvalidQuantityError extends StockMovementError {
  constructor() {
    super("Quantity must be a positive whole number.");
    this.name = "InvalidQuantityError";
  }
}

export class InvalidStockMovementRemarksError extends StockMovementError {
  constructor() {
    super("A reason is required for stock out.");
    this.name = "InvalidStockMovementRemarksError";
  }
}

export class InsufficientStockError extends StockMovementError {
  constructor(availableQuantity: number) {
    super(`Not enough stock on hand. Only ${availableQuantity} unit(s) available.`);
    this.name = "InsufficientStockError";
  }
}
