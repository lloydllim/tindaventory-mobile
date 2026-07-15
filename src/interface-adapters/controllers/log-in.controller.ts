import { container } from "@di/container";
import { DI_SYMBOLS } from "@di/types";
import { LogInUseCase } from "@/application/use-cases/auth/log-in.use-case";
import { createLogInRequest, type LogInRequestInput } from "@/entities/models/log-in-request";
import {
  presentAuthError,
  presentAuthSuccess,
  type AuthViewModel,
} from "@/interface-adapters/presenters/auth-presenter";

export async function logInController(input: LogInRequestInput): Promise<AuthViewModel> {
  try {
    const request = createLogInRequest(input);
    const authService = container.get(DI_SYMBOLS.AUTH_SERVICE);
    const useCase = new LogInUseCase(authService);
    await useCase.execute(request);
    return presentAuthSuccess();
  } catch (error) {
    return presentAuthError(error);
  }
}
