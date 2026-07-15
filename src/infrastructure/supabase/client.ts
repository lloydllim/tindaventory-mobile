import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

import { largeSecureStore } from "@/infrastructure/supabase/large-secure-store";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: largeSecureStore,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Supabase's token auto-refresh runs on a timer that keeps firing in the
// background unless told otherwise - tying it to app foreground/background
// state (their documented RN guidance) avoids wasted refresh calls and
// possible sign-outs from a stale timer while backgrounded.
AppState.addEventListener("change", (state) => {
  if (state === "active") {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
