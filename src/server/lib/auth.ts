import { eq } from "drizzle-orm";
import { getAuthUser } from "@/lib/auth/get-auth-user";
import {
  type ActionResult,
  type AppError,
  appError,
  err,
  ok,
} from "@/lib/types/result";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";

/**
 * Authenticated user with both auth and profile data
 */
export interface AuthenticatedUser {
  authId: string;
  userId: string | null;
  displayName: string;
}

/**
 * Registered user with userId (completed registration)
 */
export interface RegisteredUser {
  authId: string;
  userId: string;
  displayName: string;
}

/**
 * Check if user is authenticated (signed in with Google)
 * Returns auth user data if authenticated
 */
export async function getAuthenticatedUser(): Promise<
  ActionResult<AuthenticatedUser | null>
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
      return ok({
        authId: authUser.id,
        userId: null,
        displayName: authUser.user_metadata?.full_name || "User",
      });
    }

    return ok({
      authId: authUser.id,
      userId: userRecord.userId,
      displayName: userRecord.displayName,
    });
  } catch (error) {
    console.error("Failed to get authenticated user:", error);
    return err(appError("INTERNAL_ERROR", "認証情報の取得に失敗しました"));
  }
}

/**
 * Require authentication - returns error if not authenticated
 */
export async function requireAuth(): Promise<ActionResult<AuthenticatedUser>> {
  const result = await getAuthenticatedUser();

  if (!result.success) {
    return result;
  }

  if (!result.data) {
    return err(appError("UNAUTHORIZED", "ログインが必要です"));
  }

  return ok(result.data);
}

/**
 * Require completed registration - returns error if not registered
 */
export async function requireRegistration(): Promise<
  ActionResult<RegisteredUser>
> {
  const result = await requireAuth();

  if (!result.success) {
    return result;
  }

  const { userId } = result.data;
  if (!userId) {
    return err(appError("FORBIDDEN", "ユーザー登録が完了していません"));
  }

  return ok({
    authId: result.data.authId,
    userId,
    displayName: result.data.displayName,
  });
}

/**
 * Check if the current user owns a resource
 */
export async function requireOwner(
  resourceOwnerId: string,
): Promise<ActionResult<RegisteredUser>> {
  const result = await requireRegistration();

  if (!result.success) {
    return result;
  }

  if (result.data.authId !== resourceOwnerId) {
    return err(appError("FORBIDDEN", "この操作を行う権限がありません"));
  }

  return ok(result.data);
}

/**
 * Create a standard authentication error
 */
export function authError(message: string): AppError {
  return appError("UNAUTHORIZED", message);
}

/**
 * Create a standard forbidden error
 */
export function forbiddenError(message: string): AppError {
  return appError("FORBIDDEN", message);
}
