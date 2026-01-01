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
      console.warn("Auth error:", error.message);
      return null;
    }

    return user;
  } catch (error) {
    console.warn("Failed to get auth user:", error);
    return null;
  }
}
