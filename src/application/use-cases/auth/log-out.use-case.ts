import type { IAuthService } from "@/application/services/auth-service";

export class LogOutUseCase {
  constructor(private readonly authService: IAuthService) {}

  execute(): Promise<void> {
    return this.authService.logOut();
  }
}
