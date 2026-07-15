import type { IStaffRepository } from "@/application/repositories/staff-repository";
import type { StaffInviteRequest } from "@/entities/models/staff-invite";
import type { UserRole } from "@/entities/models/user-role";
import { assertRole } from "@/entities/policies/role-policy";

export class InviteStaffUseCase {
  constructor(private readonly staffRepository: IStaffRepository) {}

  execute(actorRole: UserRole, request: StaffInviteRequest): Promise<void> {
    assertRole(actorRole, ["MANAGER"]);
    return this.staffRepository.invite(request);
  }
}
