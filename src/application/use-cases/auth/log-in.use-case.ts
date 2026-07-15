import type { IAuthService, LogInResult } from "@/application/services/auth-service";
import type { LogInRequest } from "@/entities/models/log-in-request";

export class LogInUseCase {
  constructor(private readonly authService: IAuthService) {}

  execute(request: LogInRequest): Promise<LogInResult> {
    return this.authService.logIn(request);
  }
}
