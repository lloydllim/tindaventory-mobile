import { container } from "@di/container";
import { DI_SYMBOLS } from "@di/types";
import { LogOutUseCase } from "@/application/use-cases/auth/log-out.use-case";

export async function logOutController(): Promise<void> {
  const authService = container.get(DI_SYMBOLS.AUTH_SERVICE);
  const useCase = new LogOutUseCase(authService);
  await useCase.execute();
}
