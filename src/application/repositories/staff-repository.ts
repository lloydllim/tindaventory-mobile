import type { StaffProfile, UpdateStaffRequest } from "@/entities/models/staff";
import type { StaffInviteRequest } from "@/entities/models/staff-invite";

/**
 * tindaventory-web splits this module across IUserRepository (CRUD) and
 * IStaffInviteService (Supabase email invite); on mobile both are the same
 * HTTP surface (/api/staff), so one repository covers the whole module.
 * Invite/update return void - the API's mutation result carries no entity
 * (an invited user's row only exists once they accept the email invite).
 */
export interface IStaffRepository {
  invite(request: StaffInviteRequest): Promise<void>;
  update(id: string, request: UpdateStaffRequest): Promise<void>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<StaffProfile | null>;
  list(): Promise<StaffProfile[]>;
}
