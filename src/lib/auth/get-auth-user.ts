import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/**
 * Get authenticated user from Supabase Auth
 * Returns null if not authenticated or token is invalid
 */
export async function getAuthUser(): Promise<User | null> {
  try {
    const client = await createClient();
    const {
      data: { user },
      error,
    } = await client.auth.getUser();

    if (error) {
      // Auth session missing is expected when user is not logged in
      return null;
    }

    return user;
  } catch {
    // Dynamic server usage errors are expected during static rendering
    return null;
  }
}
