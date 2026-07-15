import type { IStaffRepository } from "@/application/repositories/staff-repository";
import type { UpdateStaffRequest } from "@/entities/models/staff";
import type { UserRole } from "@/entities/models/user-role";
import { assertRole } from "@/entities/policies/role-policy";

export class UpdateStaffUseCase {
  constructor(private readonly staffRepository: IStaffRepository) {}

  execute(actorRole: UserRole, id: string, request: UpdateStaffRequest): Promise<void> {
    assertRole(actorRole, ["MANAGER"]);
    return this.staffRepository.update(id, request);
  }
}
