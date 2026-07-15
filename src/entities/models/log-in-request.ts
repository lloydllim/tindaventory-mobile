import { InvalidCredentialsError } from "@/entities/errors/auth-errors";
import { EMAIL_PATTERN } from "@/entities/policies/email-pattern";

export interface LogInRequest {
  email: string;
  password: string;
}

export interface LogInRequestInput {
  email: string;
  password: string;
}

/**
 * Rejects malformed input before it reaches the use case. Uses the same
 * generic InvalidCredentialsError a bad password would produce, so a
 * malformed email doesn't reveal anything an account-enumeration attempt
 * couldn't otherwise learn.
 */
export function createLogInRequest(input: LogInRequestInput): LogInRequest {
  const email = input.email.trim().toLowerCase();

  if (!EMAIL_PATTERN.test(email) || !input.password) {
    throw new InvalidCredentialsError();
  }

  return { email, password: input.password };
}
