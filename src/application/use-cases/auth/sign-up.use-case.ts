import type { IAuthService, SignUpResult } from "@/application/services/auth-service";
import type { SignUpRequest } from "@/entities/models/sign-up-request";

export class SignUpUseCase {
  constructor(private readonly authService: IAuthService) {}

  execute(request: SignUpRequest): Promise<SignUpResult> {
    return this.authService.signUp(request);
  }
}
