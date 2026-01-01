"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth/get-auth-user";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, appError, err, ok } from "@/lib/types/result";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";

// Re-export getAuthUser for convenience
export { getAuthUser } from "@/lib/auth/get-auth-user";

/**
 * Current user information
 */
export interface CurrentUser {
  authId: string;
  userId: string | null;
  displayName: string;
  email: string | null;
}

/**
 * Registration status
 */
export interface RegistrationStatus {
  isAuthenticated: boolean;
  isRegistered: boolean;
  userId: string | null;
}

/**
 * Get the current user's information
 * Returns null if not authenticated
 */
export async function getCurrentUser(): Promise<
  ActionResult<CurrentUser | null>
> {
  try {
    const authUser = await getAuthUser();

    if (!authUser) {
      return ok(null);
    }

    const userRecord = await db.query.users.findFirst({
      where: eq(users.id, authUser.id),
    });

    if (!userRecord) {
      // Authenticated but not registered
      return ok({
        authId: authUser.id,
        userId: null,
        displayName: authUser.user_metadata?.full_name || "User",
        email: authUser.email || null,
      });
    }

    return ok({
      authId: authUser.id,
      userId: userRecord.userId,
      displayName: userRecord.displayName,
      email: authUser.email || null,
    });
  } catch (error) {
    console.error("Failed to get current user:", error);
    return err(appError("INTERNAL_ERROR", "ユーザー情報の取得に失敗しました"));
  }
}

/**
 * Check if the current user has completed registration
 */
export async function checkUserRegistration(): Promise<
  ActionResult<RegistrationStatus>
> {
  try {
    const authUser = await getAuthUser();

    if (!authUser) {
      return ok({
        isAuthenticated: false,
        isRegistered: false,
        userId: null,
      });
    }

    const userRecord = await db.query.users.findFirst({
      where: eq(users.id, authUser.id),
    });

    // User is registered if they have a userId (completed registration)
    const isRegistered = userRecord?.userId != null;

    return ok({
      isAuthenticated: true,
      isRegistered,
      userId: userRecord?.userId || null,
    });
  } catch (error) {
    console.error("Failed to check user registration:", error);
    return err(appError("INTERNAL_ERROR", "登録状態の確認に失敗しました"));
  }
}

/**
 * Log out the current user
 */
export async function logout(): Promise<ActionResult<void>> {
  try {
    const client = await createClient();
    const { error } = await client.auth.signOut();

    if (error) {
      console.error("Logout error:", error);
      return err(appError("INTERNAL_ERROR", "ログアウトに失敗しました"));
    }

    return ok(undefined);
  } catch (error) {
    console.error("Failed to logout:", error);
    return err(appError("INTERNAL_ERROR", "ログアウトに失敗しました"));
  }
}

/**
 * Log out and redirect to home page
 * Use this in forms/buttons that need a redirect after logout
 */
export async function logoutAndRedirect(): Promise<never> {
  const client = await createClient();
  await client.auth.signOut();
  redirect("/");
}
