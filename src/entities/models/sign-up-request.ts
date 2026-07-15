import {
  InvalidEmailError,
  InvalidUsernameError,
  PasswordMismatchError,
  WeakPasswordError,
} from "@/entities/errors/auth-errors";
import { EMAIL_PATTERN } from "@/entities/policies/email-pattern";

export interface SignUpRequest {
  username: string;
  email: string;
  password: string;
}

export interface SignUpRequestInput {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

/**
 * Validates the enterprise rules for signing up (matching passwords, minimum
 * strength, well-formed identity fields) as an invariant of construction, so
 * no invalid request can reach the use case or infrastructure layers.
 */
export function createSignUpRequest(input: SignUpRequestInput): SignUpRequest {
  const username = input.username.trim();
  const email = input.email.trim().toLowerCase();

  if (username.length < 2) {
    throw new InvalidUsernameError();
  }
  if (!EMAIL_PATTERN.test(email)) {
    throw new InvalidEmailError();
  }
  if (input.password.length < 8) {
    throw new WeakPasswordError();
  }
  if (input.password !== input.confirmPassword) {
    throw new PasswordMismatchError();
  }

  return { username, email, password: input.password };
}
