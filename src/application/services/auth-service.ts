import type { LogInRequest } from "@/entities/models/log-in-request";
import type { SignUpRequest } from "@/entities/models/sign-up-request";
import type { UserRole } from "@/entities/models/user-role";

export interface SignUpResult {
  userId: string;
}

export interface LogInResult {
  userId: string;
}

export interface CurrentUser {
  userId: string;
  email: string;
  role: UserRole;
}

export interface IAuthService {
  signUp(request: SignUpRequest): Promise<SignUpResult>;
  logIn(request: LogInRequest): Promise<LogInResult>;
  getCurrentUser(): Promise<CurrentUser | null>;
  logOut(): Promise<void>;
}
