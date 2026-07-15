import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";

import type { LogInRequestInput } from "@/entities/models/log-in-request";
import type { SignUpRequestInput } from "@/entities/models/sign-up-request";
import { supabase } from "@/infrastructure/supabase/client";
import { getCurrentUserController } from "@/interface-adapters/controllers/get-current-user.controller";
import { clearPersistedQueryCache } from "@/lib/query-client";
import { logInController } from "@/interface-adapters/controllers/log-in.controller";
import { logOutController } from "@/interface-adapters/controllers/log-out.controller";
import { signUpController } from "@/interface-adapters/controllers/sign-up.controller";
import type { AuthViewModel } from "@/interface-adapters/presenters/auth-presenter";
import type { CurrentUserViewModel } from "@/interface-adapters/presenters/current-user-presenter";

interface SessionContextValue {
  session: Session | null;
  currentUser: CurrentUserViewModel | null;
  isLoading: boolean;
  signIn: (input: LogInRequestInput) => Promise<AuthViewModel>;
  signUp: (input: SignUpRequestInput) => Promise<AuthViewModel>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error("useSession must be used within a <SessionProvider />");
  }
  return value;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [currentUser, setCurrentUser] = useState<CurrentUserViewModel | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Supabase invokes this immediately on subscribe with the current
    // (possibly null) session, so a separate initial getSession() call isn't
    // needed to resolve isLoading.
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);

      if (!nextSession) {
        setCurrentUser(null);
        setIsLoading(false);
        // Wipe the query cache (memory + disk) so this account's tenant data
        // never flashes on screen for the next login on a shared device.
        void clearPersistedQueryCache();
        return;
      }

      // Never trust the client for role/authorization - this re-derives it
      // server-side on every session change. UI convenience only (handoff
      // doc §7); real enforcement stays in the API's assertRole() checks.
      const user = await getCurrentUserController();
      setCurrentUser(user);
      setIsLoading(false);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const value: SessionContextValue = {
    session,
    currentUser,
    isLoading,
    signIn: (input) => logInController(input),
    signUp: (input) => signUpController(input),
    signOut: () => logOutController(),
  };

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
