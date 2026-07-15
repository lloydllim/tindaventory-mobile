import type { CurrentUser } from "@/application/services/auth-service";
import type { UserRole } from "@/entities/models/user-role";

export interface CurrentUserViewModel {
  isAuthenticated: boolean;
  userId?: string;
  email?: string;
  role?: UserRole;
}

export function presentCurrentUser(user: CurrentUser | null): CurrentUserViewModel {
  if (!user) {
    return { isAuthenticated: false };
  }
  return { isAuthenticated: true, userId: user.userId, email: user.email, role: user.role };
}
