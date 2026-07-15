import {
  AuthError,
  AuthRateLimitedError,
  EmailAlreadyInUseError,
  InvalidCredentialsError,
  InvalidEmailError,
  InvalidUsernameError,
  PasswordMismatchError,
  WeakPasswordError,
} from "@/entities/errors/auth-errors";

export interface AuthViewModel {
  success: boolean;
  message?: string;
}

const KNOWN_ERRORS = [
  AuthRateLimitedError,
  EmailAlreadyInUseError,
  InvalidCredentialsError,
  InvalidEmailError,
  InvalidUsernameError,
  PasswordMismatchError,
  WeakPasswordError,
];

export function presentAuthSuccess(): AuthViewModel {
  return { success: true };
}

export function presentAuthError(error: unknown): AuthViewModel {
  if (KNOWN_ERRORS.some((ErrorClass) => error instanceof ErrorClass)) {
    return { success: false, message: (error as AuthError).message };
  }

  console.error("Unexpected auth error:", error);
  return {
    success: false,
    message: "Something went wrong. Please try again.",
  };
}
