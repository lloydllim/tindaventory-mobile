export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

export class InvalidUsernameError extends AuthError {
  constructor() {
    super("Username must be at least 2 characters long.");
    this.name = "InvalidUsernameError";
  }
}

export class InvalidEmailError extends AuthError {
  constructor() {
    super("Enter a valid email address.");
    this.name = "InvalidEmailError";
  }
}

export class WeakPasswordError extends AuthError {
  constructor() {
    super("Password must be at least 8 characters long.");
    this.name = "WeakPasswordError";
  }
}

export class PasswordMismatchError extends AuthError {
  constructor() {
    super("Passwords do not match.");
    this.name = "PasswordMismatchError";
  }
}

export class EmailAlreadyInUseError extends AuthError {
  constructor(email: string) {
    super(`An account with the email "${email}" already exists.`);
    this.name = "EmailAlreadyInUseError";
  }
}

export class InvalidCredentialsError extends AuthError {
  constructor() {
    // Deliberately vague - don't reveal whether the email is registered.
    super("Invalid email or password.");
    this.name = "InvalidCredentialsError";
  }
}

export class AuthRateLimitedError extends AuthError {
  constructor() {
    super("Too many attempts right now. Please wait a few minutes and try again.");
    this.name = "AuthRateLimitedError";
  }
}
