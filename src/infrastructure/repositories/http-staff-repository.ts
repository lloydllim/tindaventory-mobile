import type { IStaffRepository } from "@/application/repositories/staff-repository";
import { NetworkError } from "@/entities/errors/common-errors";
import { StaffError } from "@/entities/errors/staff-errors";
import type { StaffProfile, UpdateStaffRequest } from "@/entities/models/staff";
import type { StaffInviteRequest } from "@/entities/models/staff-invite";
import type { UserRole } from "@/entities/models/user-role";
import { apiRequest } from "@/infrastructure/http/api-client";

/**
 * Calls tindaventory-web's Staff REST routes:
 *
 *   GET    /api/staff        -> 200 StaffViewModel[] ([] for non-managers, silent-deny)
 *   POST   /api/staff        -> 200 { success, message? } (sends a Supabase email invite)
 *   GET    /api/staff/[id]   -> 200 StaffViewModel, or 404 (missing OR non-manager caller)
 *   PATCH  /api/staff/[id]   -> 200 { success, message? }
 *   DELETE /api/staff/[id]   -> 200 { success, message? }
 *
 * The list/get silent-deny paths shouldn't normally be hit from mobile - the
 * use cases assert MANAGER before calling - but they make a stale/spoofed
 * client degrade to "empty" rather than an error, matching web.
 */

interface StaffJson {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

interface StaffMutationResultJson {
  success: boolean;
  message?: string;
}

function toStaffProfile(json: StaffJson): StaffProfile {
  return { ...json, createdAt: new Date(json.createdAt), updatedAt: new Date(json.updatedAt) };
}

async function parseJson<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    throw new NetworkError();
  }
}

async function readMutationResult(response: Response): Promise<void> {
  const body = await parseJson<StaffMutationResultJson>(response);
  if (!body.success) {
    throw new StaffError(body.message ?? "Something went wrong. Please try again.");
  }
}

export class HttpStaffRepository implements IStaffRepository {
  async invite(request: StaffInviteRequest): Promise<void> {
    const response = await apiRequest("/api/staff", { method: "POST", body: request });
    await readMutationResult(response);
  }

  async update(id: string, request: UpdateStaffRequest): Promise<void> {
    const response = await apiRequest(`/api/staff/${id}`, { method: "PATCH", body: request });
    await readMutationResult(response);
  }

  async delete(id: string): Promise<void> {
    const response = await apiRequest(`/api/staff/${id}`, { method: "DELETE" });
    await readMutationResult(response);
  }

  async findById(id: string): Promise<StaffProfile | null> {
    const response = await apiRequest(`/api/staff/${id}`);
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new StaffError("Something went wrong. Please try again.");
    }
    return toStaffProfile(await parseJson<StaffJson>(response));
  }

  async list(): Promise<StaffProfile[]> {
    const response = await apiRequest("/api/staff");
    if (!response.ok) {
      throw new StaffError("Something went wrong. Please try again.");
    }
    const json = await parseJson<StaffJson[]>(response);
    return json.map(toStaffProfile);
  }
}
