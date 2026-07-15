export type UserRole = "MANAGER" | "INVENTORY" | "CASHIER";

export const USER_ROLES: UserRole[] = ["MANAGER", "INVENTORY", "CASHIER"];

export function isUserRole(value: string): value is UserRole {
  return USER_ROLES.includes(value as UserRole);
}
