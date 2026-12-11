import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY?.trim();

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error(
    "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in server/.env. Copy server/.env.example to server/.env and fill in your Supabase credentials."
  );
}

// Service-role client for database queries and token verification.
// Never call user signIn/signUp directly on this shared singleton.
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Per-request stateless auth client so user sessions never mutate supabaseAdmin.
export function createAuthClient() {
  return createClient(supabaseUrl, supabaseAnonKey || supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      flowType: "implicit",
    },
  });
}

export function mapCustomer(user) {
  if (!user) return null;
  const fullName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    (user.email ? user.email.split("@")[0] : "");

  return {
    id: String(user.id),
    fullName: String(fullName || ""),
    email: String(user.email || user.user_metadata?.email || ""),
    mobile: String(user.user_metadata?.mobile || ""),
    provider: user.app_metadata?.provider === "google" ? "google" : "email",
  };
}
