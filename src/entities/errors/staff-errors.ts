export class StaffError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StaffError";
  }
}

export class InvalidStaffNameError extends StaffError {
  constructor() {
    super("Name must be at least 2 characters long.");
    this.name = "InvalidStaffNameError";
  }
}

export class InvalidStaffEmailError extends StaffError {
  constructor() {
    super("Enter a valid email address.");
    this.name = "InvalidStaffEmailError";
  }
}

export class InvalidStaffRoleError extends StaffError {
  constructor() {
    super("Select a valid role.");
    this.name = "InvalidStaffRoleError";
  }
}

export class StaffNotFoundError extends StaffError {
  constructor() {
    super("Staff member not found.");
    this.name = "StaffNotFoundError";
  }
}
