import { InvalidStaffNameError, InvalidStaffRoleError } from "@/entities/errors/staff-errors";
import { isUserRole, type UserRole } from "@/entities/models/user-role";

export interface StaffProfile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateStaffRequestInput {
  name: string;
  phone?: string | null;
  role: string;
}

export interface UpdateStaffRequest {
  name: string;
  phone: string | null;
  role: UserRole;
}

/**
 * Validates the editable staff fields (name of at least 2 characters, a
 * known role). Ported from tindaventory-web's src/entities/models/staff.ts -
 * email is intentionally absent, it's not editable after the invite.
 */
export function createUpdateStaffRequest(input: UpdateStaffRequestInput): UpdateStaffRequest {
  const name = input.name.trim();

  if (name.length < 2) {
    throw new InvalidStaffNameError();
  }
  if (!isUserRole(input.role)) {
    throw new InvalidStaffRoleError();
  }

  return { name, phone: input.phone?.trim() || null, role: input.role };
}
