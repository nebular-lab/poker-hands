import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/env";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Component では cookie の設定ができないため無視
          }
        },
      },
    },
  );
}

export async function getAuthUser() {
  try {
    const client = await createClient();
    const {
      data: { user },
      error,
    } = await client.auth.getUser();

    // Handle invalid/expired tokens gracefully
    if (error) {
      console.warn("Auth error:", error.message);
      return null;
    }

    return user;
  } catch (error) {
    // Catch any unexpected errors (e.g., network issues)
    console.warn("Failed to get auth user:", error);
    return null;
  }
}
