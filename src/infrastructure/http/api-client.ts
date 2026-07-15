import { NetworkError, UnauthorizedError } from "@/entities/errors/common-errors";
import { supabase } from "@/infrastructure/supabase/client";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL!;

interface ApiRequestInit {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  /** A plain object is sent as `application/json`; a `FormData` is sent as-is (multipart). */
  body?: unknown;
}

/**
 * Thin transport wrapper shared by every `Http*Repository` - attaches the
 * current Supabase session's access token as a Bearer header (mirroring
 * `SupabaseAuthService.getCurrentUser()`'s `/api/auth/me` call), and
 * normalizes network/auth failures. Callers interpret the response body
 * themselves, since its shape differs per endpoint.
 */
export async function apiRequest(path: string, init: ApiRequestInit = {}): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  const accessToken = data.session?.access_token;
  if (!accessToken) {
    throw new UnauthorizedError("You must be logged in to do that.");
  }

  const headers: Record<string, string> = { Authorization: `Bearer ${accessToken}` };
  let body: BodyInit | undefined;
  if (init.body instanceof FormData) {
    body = init.body;
  } else if (init.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(init.body);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { method: init.method ?? "GET", headers, body });
  } catch (error) {
    console.error(`[apiRequest] fetch failed for ${init.method ?? "GET"} ${path}:`, error);
    throw new NetworkError();
  }

  if (response.status === 401) {
    throw new UnauthorizedError();
  }

  return response;
}
