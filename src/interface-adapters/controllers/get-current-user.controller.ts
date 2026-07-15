import { container } from "@di/container";
import { DI_SYMBOLS } from "@di/types";
import { GetCurrentUserUseCase } from "@/application/use-cases/auth/get-current-user.use-case";
import {
  presentCurrentUser,
  type CurrentUserViewModel,
} from "@/interface-adapters/presenters/current-user-presenter";

export async function getCurrentUserController(): Promise<CurrentUserViewModel> {
  const authService = container.get(DI_SYMBOLS.AUTH_SERVICE);
  const useCase = new GetCurrentUserUseCase(authService);
  const user = await useCase.execute();
  return presentCurrentUser(user);
}
