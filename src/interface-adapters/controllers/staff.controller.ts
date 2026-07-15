import { container } from "@di/container";
import { DI_SYMBOLS } from "@di/types";
import { DeleteStaffUseCase } from "@/application/use-cases/users/delete-staff.use-case";
import { GetStaffUseCase } from "@/application/use-cases/users/get-staff.use-case";
import { InviteStaffUseCase } from "@/application/use-cases/users/invite-staff.use-case";
import { ListStaffUseCase } from "@/application/use-cases/users/list-staff.use-case";
import { UpdateStaffUseCase } from "@/application/use-cases/users/update-staff.use-case";
import { UnauthorizedError } from "@/entities/errors/common-errors";
import { createUpdateStaffRequest, type UpdateStaffRequestInput } from "@/entities/models/staff";
import { createStaffInviteRequest, type StaffInviteRequestInput } from "@/entities/models/staff-invite";
import { getCurrentUserController } from "@/interface-adapters/controllers/get-current-user.controller";
import {
  presentStaff,
  presentStaffList,
  presentStaffMutationError,
  presentStaffMutationSuccess,
  type StaffMutationResult,
  type StaffViewModel,
} from "@/interface-adapters/presenters/staff-presenter";

async function requireActor() {
  const currentUser = await getCurrentUserController();
  if (!currentUser.isAuthenticated || !currentUser.userId || !currentUser.role) {
    throw new UnauthorizedError("You must be logged in to do that.");
  }
  return { id: currentUser.userId, role: currentUser.role };
}

export async function inviteStaffController(input: StaffInviteRequestInput): Promise<StaffMutationResult> {
  try {
    const actor = await requireActor();
    const request = createStaffInviteRequest(input);
    const staffRepository = container.get(DI_SYMBOLS.STAFF_REPOSITORY);
    const useCase = new InviteStaffUseCase(staffRepository);
    await useCase.execute(actor.role, request);
    return presentStaffMutationSuccess();
  } catch (error) {
    return presentStaffMutationError(error);
  }
}

export async function updateStaffController(
  id: string,
  input: UpdateStaffRequestInput
): Promise<StaffMutationResult> {
  try {
    const actor = await requireActor();
    const request = createUpdateStaffRequest(input);
    const staffRepository = container.get(DI_SYMBOLS.STAFF_REPOSITORY);
    const useCase = new UpdateStaffUseCase(staffRepository);
    await useCase.execute(actor.role, id, request);
    return presentStaffMutationSuccess();
  } catch (error) {
    return presentStaffMutationError(error);
  }
}

export async function deleteStaffController(id: string): Promise<StaffMutationResult> {
  try {
    const actor = await requireActor();
    const staffRepository = container.get(DI_SYMBOLS.STAFF_REPOSITORY);
    const useCase = new DeleteStaffUseCase(staffRepository);
    await useCase.execute(actor.role, id);
    return { success: true };
  } catch (error) {
    return presentStaffMutationError(error);
  }
}

/** Returns `null` for non-managers (silent-deny, same as web) as well as a missing id. */
export async function getStaffController(id: string): Promise<StaffViewModel | null> {
  try {
    const actor = await requireActor();
    const staffRepository = container.get(DI_SYMBOLS.STAFF_REPOSITORY);
    const useCase = new GetStaffUseCase(staffRepository);
    const staff = await useCase.execute(actor.role, id);
    return staff ? presentStaff(staff) : null;
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return null;
    }
    throw error;
  }
}

/** Returns `[]` for non-managers (silent-deny, same as web) instead of throwing. */
export async function listStaffController(): Promise<StaffViewModel[]> {
  try {
    const actor = await requireActor();
    const staffRepository = container.get(DI_SYMBOLS.STAFF_REPOSITORY);
    const useCase = new ListStaffUseCase(staffRepository);
    const staff = await useCase.execute(actor.role);
    return presentStaffList(staff);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return [];
    }
    throw error;
  }
}
