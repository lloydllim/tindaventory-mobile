import { container } from "@di/container";
import { DI_SYMBOLS } from "@di/types";
import { SignUpUseCase } from "@/application/use-cases/auth/sign-up.use-case";
import { createSignUpRequest, type SignUpRequestInput } from "@/entities/models/sign-up-request";
import {
  presentAuthError,
  presentAuthSuccess,
  type AuthViewModel,
} from "@/interface-adapters/presenters/auth-presenter";

export async function signUpController(input: SignUpRequestInput): Promise<AuthViewModel> {
  try {
    const request = createSignUpRequest(input);
    const authService = container.get(DI_SYMBOLS.AUTH_SERVICE);
    const useCase = new SignUpUseCase(authService);
    await useCase.execute(request);
    return presentAuthSuccess();
  } catch (error) {
    return presentAuthError(error);
  }
}
