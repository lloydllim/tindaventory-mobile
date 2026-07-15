import type { IStaffRepository } from "@/application/repositories/staff-repository";
import type { StaffProfile } from "@/entities/models/staff";
import type { UserRole } from "@/entities/models/user-role";
import { assertRole } from "@/entities/policies/role-policy";

export class GetStaffUseCase {
  constructor(private readonly staffRepository: IStaffRepository) {}

  execute(actorRole: UserRole, id: string): Promise<StaffProfile | null> {
    assertRole(actorRole, ["MANAGER"]);
    return this.staffRepository.findById(id);
  }
}
