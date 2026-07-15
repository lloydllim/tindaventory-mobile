import type { CurrentUser, IAuthService } from "@/application/services/auth-service";

export class GetCurrentUserUseCase {
  constructor(private readonly authService: IAuthService) {}

  execute(): Promise<CurrentUser | null> {
    return this.authService.getCurrentUser();
  }
}
