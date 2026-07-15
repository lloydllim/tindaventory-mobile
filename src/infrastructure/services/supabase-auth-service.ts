import type {
  CurrentUser,
  IAuthService,
  LogInResult,
  SignUpResult,
} from "@/application/services/auth-service";
import {
  AuthError,
  AuthRateLimitedError,
  EmailAlreadyInUseError,
  InvalidCredentialsError,
} from "@/entities/errors/auth-errors";
import type { LogInRequest } from "@/entities/models/log-in-request";
import type { SignUpRequest } from "@/entities/models/sign-up-request";
import { isUserRole } from "@/entities/models/user-role";
import { supabase } from "@/infrastructure/supabase/client";

const ALREADY_REGISTERED_CODES = new Set(["user_already_exists", "email_exists"]);
const RATE_LIMIT_CODES = new Set(["over_email_send_rate_limit", "over_request_rate_limit"]);

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL!;

interface CurrentUserApiResponse {
  isAuthenticated: boolean;
  userId?: string;
  email?: string;
  role?: string;
}

export class SupabaseAuthService implements IAuthService {
  async signUp({ username, email, password }: SignUpRequest): Promise<SignUpResult> {
    // public.users is populated by the on_auth_user_created trigger, which
    // reads "name" out of this metadata - see tindaventory-web's prisma
    // migrations.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name: username } },
    });

    if (error) {
      if (ALREADY_REGISTERED_CODES.has(error.code ?? "") || /already registered/i.test(error.message)) {
        throw new EmailAlreadyInUseError(email);
      }
      if (RATE_LIMIT_CODES.has(error.code ?? "") || error.status === 429) {
        throw new AuthRateLimitedError();
      }
      throw new AuthError(error.message);
    }

    if (!data.user) {
      throw new AuthError("Sign up did not return a user.");
    }

    return { userId: data.user.id };
  }

  async logIn({ email, password }: LogInRequest): Promise<LogInResult> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    // Deliberately map every failure to the same generic error - distinguishing
    // "wrong password" from "no such account" would let an attacker enumerate
    // registered emails.
    if (error || !data.user) {
      throw new InvalidCredentialsError();
    }

    return { userId: data.user.id };
  }

  async getCurrentUser(): Promise<CurrentUser | null> {
    const { data } = await supabase.auth.getSession();
    const accessToken = data.session?.access_token;
    if (!accessToken) return null;

    // Mobile has no direct DB access, so unlike the web app (which resolves
    // role via withRLS()+Prisma in the same request), this hits the bearer
    // counterpart of that same lookup on the Next.js server.
    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
    } catch {
      return null;
    }

    if (!response.ok) return null;

    const body: CurrentUserApiResponse = await response.json();
    if (!body.isAuthenticated || !body.userId || !body.role || !isUserRole(body.role)) {
      return null;
    }

    return { userId: body.userId, email: body.email ?? "", role: body.role };
  }

  async logOut(): Promise<void> {
    await supabase.auth.signOut();
  }
}
