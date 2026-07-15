import type { IStaffRepository } from "@/application/repositories/staff-repository";
import type { UserRole } from "@/entities/models/user-role";
import { assertRole } from "@/entities/policies/role-policy";

export class DeleteStaffUseCase {
  constructor(private readonly staffRepository: IStaffRepository) {}

  execute(actorRole: UserRole, id: string): Promise<void> {
    assertRole(actorRole, ["MANAGER"]);
    return this.staffRepository.delete(id);
  }
}
