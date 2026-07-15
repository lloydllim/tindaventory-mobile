import { NetworkError, UnauthorizedError } from "@/entities/errors/common-errors";
import { StaffError } from "@/entities/errors/staff-errors";
import type { StaffProfile } from "@/entities/models/staff";
import type { UserRole } from "@/entities/models/user-role";

export const ROLE_LABELS: Record<UserRole, string> = {
  MANAGER: "Manager",
  INVENTORY: "Inventory Personnel",
  CASHIER: "Cashier",
};

/** Role badge accents mirror web: amber=Manager, sky=Inventory Personnel, emerald=Cashier. */
export const ROLE_BADGE_COLORS: Record<UserRole, "warning" | "info" | "success"> = {
  MANAGER: "warning",
  INVENTORY: "info",
  CASHIER: "success",
};

export interface StaffViewModel {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface StaffMutationResult {
  success: boolean;
  message?: string;
}

const KNOWN_ERRORS = [StaffError, UnauthorizedError, NetworkError];

export function presentStaff(staff: StaffProfile): StaffViewModel {
  return {
    id: staff.id,
    name: staff.name,
    email: staff.email,
    phone: staff.phone,
    role: staff.role,
    createdAt: staff.createdAt.toISOString(),
    updatedAt: staff.updatedAt.toISOString(),
  };
}

export function presentStaffList(staff: StaffProfile[]): StaffViewModel[] {
  return staff.map(presentStaff);
}

export function presentStaffMutationSuccess(): StaffMutationResult {
  return { success: true };
}

export function presentStaffMutationError(error: unknown): StaffMutationResult {
  if (KNOWN_ERRORS.some((ErrorClass) => error instanceof ErrorClass)) {
    return { success: false, message: (error as Error).message };
  }

  console.error("Unexpected staff error:", error);
  return { success: false, message: "Something went wrong. Please try again." };
}
