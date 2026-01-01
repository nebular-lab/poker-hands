"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { type ActionResult, appError, err, ok } from "@/lib/types/result";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";
import { requireAuth } from "@/server/lib/auth";

/**
 * User ID validation schema
 * - 3-20 characters
 * - alphanumeric and underscore only
 * - must start with a letter
 */
const userIdSchema = z
  .string()
  .min(3, "ユーザーIDは3文字以上で入力してください")
  .max(20, "ユーザーIDは20文字以内で入力してください")
  .regex(
    /^[a-zA-Z][a-zA-Z0-9_]*$/,
    "ユーザーIDは英字で始まり、英数字とアンダースコアのみ使用できます",
  );

/**
 * Display name validation schema
 * - 1-80 characters
 */
const displayNameSchema = z
  .string()
  .min(1, "表示名を入力してください")
  .max(80, "表示名は80文字以内で入力してください");

/**
 * Register user input schema
 */
const registerUserSchema = z.object({
  userId: userIdSchema,
  displayName: displayNameSchema,
  termsAgreed: z.literal(true, { message: "利用規約に同意してください" }),
  privacyAgreed: z.literal(true, {
    message: "プライバシーポリシーに同意してください",
  }),
});

export type RegisterUserInput = z.infer<typeof registerUserSchema>;

/**
 * Public user data
 */
export interface PublicUser {
  userId: string;
  displayName: string;
  createdAt: Date;
}

/**
 * Register a new user
 * Creates or updates user record in public.users
 */
export async function registerUser(
  input: RegisterUserInput,
): Promise<ActionResult<PublicUser>> {
  // Require authentication
  const authResult = await requireAuth();
  if (!authResult.success) {
    return authResult;
  }

  // Validate input
  const parseResult = registerUserSchema.safeParse(input);
  if (!parseResult.success) {
    const firstError = parseResult.error.issues[0];
    return err(
      appError(
        "VALIDATION_ERROR",
        firstError?.message || "入力内容に誤りがあります",
      ),
    );
  }

  const { userId, displayName } = parseResult.data;
  const authId = authResult.data.authId;

  try {
    // Check if userId is already taken by another user
    const existingUser = await db.query.users.findFirst({
      where: eq(users.userId, userId),
    });

    if (existingUser && existingUser.id !== authId) {
      return err(appError("CONFLICT", "このユーザーIDは既に使用されています"));
    }

    // Check if user record exists (from OAuth trigger or previous incomplete registration)
    const currentUser = await db.query.users.findFirst({
      where: eq(users.id, authId),
    });

    let user: typeof users.$inferSelect;

    if (currentUser) {
      // Update existing record
      const [updated] = await db
        .update(users)
        .set({
          userId,
          displayName,
          updatedAt: new Date(),
        })
        .where(eq(users.id, authId))
        .returning();

      if (!updated) {
        return err(appError("INTERNAL_ERROR", "ユーザー登録に失敗しました"));
      }
      user = updated;
    } else {
      // Create new record
      const [created] = await db
        .insert(users)
        .values({
          id: authId,
          userId,
          displayName,
        })
        .returning();

      if (!created) {
        return err(appError("INTERNAL_ERROR", "ユーザー登録に失敗しました"));
      }
      user = created;
    }

    return ok({
      userId, // 上で検証済みなのでuserを使わずに直接返す
      displayName: user.displayName,
      createdAt: user.createdAt,
    });
  } catch (error) {
    console.error("Failed to register user:", error);
    return err(appError("INTERNAL_ERROR", "ユーザー登録に失敗しました"));
  }
}

/**
 * Check if a userId is available
 */
export async function checkUserId(
  userId: string,
): Promise<ActionResult<{ available: boolean; message?: string }>> {
  // Validate userId format
  const parseResult = userIdSchema.safeParse(userId);
  if (!parseResult.success) {
    const firstError = parseResult.error.issues[0];
    return ok({
      available: false,
      message: firstError?.message || "無効なユーザーIDです",
    });
  }

  try {
    const existingUser = await db.query.users.findFirst({
      where: eq(users.userId, userId),
    });

    return ok({
      available: !existingUser,
      message: existingUser
        ? "このユーザーIDは既に使用されています"
        : undefined,
    });
  } catch (error) {
    console.error("Failed to check userId:", error);
    return err(appError("INTERNAL_ERROR", "ユーザーIDの確認に失敗しました"));
  }
}

/**
 * Get user by userId
 */
export async function getUser(
  userId: string,
): Promise<ActionResult<PublicUser | null>> {
  try {
    const user = await db.query.users.findFirst({
      where: eq(users.userId, userId),
    });

    if (!user || !user.userId) {
      return ok(null);
    }

    return ok({
      userId: user.userId,
      displayName: user.displayName,
      createdAt: user.createdAt,
    });
  } catch (error) {
    console.error("Failed to get user:", error);
    return err(appError("INTERNAL_ERROR", "ユーザー情報の取得に失敗しました"));
  }
}
