/**
 * Vendor-portable Auth boundary.
 * Backing tables live in public.users / public.sessions / public.oauth_accounts
 * so auth providers (Better Auth, Auth.js, custom OAuth) can be swapped freely.
 */
export interface AuthUser {
  id: string;
  email: string;
  displayName: string | null;
  plan: "free" | "sprint_7d" | "pro_monthly" | "pass_90d";
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  // Day 2 wires session cookie verification against public.sessions.
  return null;
}
