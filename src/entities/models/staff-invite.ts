import {
  InvalidStaffEmailError,
  InvalidStaffNameError,
  InvalidStaffRoleError,
} from "@/entities/errors/staff-errors";
import { isUserRole, type UserRole } from "@/entities/models/user-role";
import { EMAIL_PATTERN } from "@/entities/policies/email-pattern";

export interface StaffInviteRequestInput {
  name: string;
  email: string;
  role: string;
}

export interface StaffInviteRequest {
  name: string;
  email: string;
  role: UserRole;
}

/**
 * Validates a staff invite (name of at least 2 characters, a well-formed
 * email, a known role). Ported from tindaventory-web's
 * src/entities/models/staff-invite.ts - the invitee joins the inviting
 * manager's tenant server-side; no password is set here, they get an email
 * link to complete signup.
 */
export function createStaffInviteRequest(input: StaffInviteRequestInput): StaffInviteRequest {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  if (name.length < 2) {
    throw new InvalidStaffNameError();
  }
  if (!EMAIL_PATTERN.test(email)) {
    throw new InvalidStaffEmailError();
  }
  if (!isUserRole(input.role)) {
    throw new InvalidStaffRoleError();
  }

  return { name, email, role: input.role };
}
