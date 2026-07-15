import { UnauthorizedError } from "@/entities/errors/common-errors";
import type { UserRole } from "@/entities/models/user-role";

/** Authoritative RBAC check for use cases - mirrors the DB's RLS policies. */
export function assertRole(role: UserRole, allowed: UserRole[]): void {
  if (!allowed.includes(role)) {
    throw new UnauthorizedError();
  }
}
