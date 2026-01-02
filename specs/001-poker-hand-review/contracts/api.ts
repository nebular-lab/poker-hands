/**
 * API Contracts: ポーカーハンドレビュー共有サイト
 *
 * Next.js Server Actions の型定義
 */

import { z } from "zod";

// ============================================
// Common Types
// ============================================

/** Server Action レスポンス共通型 */
export type Result<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/** ページネーションパラメータ */
export const PaginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(50),
});

/** ページネーション結果 */
export type PaginatedResult<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
};

// ============================================
// Auth API
// ============================================

/** Google OAuth コールバックレスポンス */
export type AuthCallbackResponse = Result<{
  isNewUser: boolean;
  redirectTo: string;
}>;

/** 現在のユーザー取得 */
export type GetCurrentUserResponse = Result<{
  id: string;
  userId: string;
  displayName: string;
} | null>;

/** ログアウト */
export type LogoutResponse = Result<{ success: true }>;

/** ユーザー登録状態確認 */
export const CheckUserRegistrationSchema = z.object({
  authUserId: z.string().uuid(),
});

export type CheckUserRegistrationInput = z.infer<
  typeof CheckUserRegistrationSchema
>;

export type CheckUserRegistrationResponse = Result<{
  isRegistered: boolean;
  userId: string | null;
  redirectTo: string;
}>;

// ============================================
// User API
// ============================================

/** ユーザー登録 */
export const RegisterUserSchema = z.object({
  userId: z
    .string()
    .min(3)
    .max(20)
    .regex(/^[a-zA-Z0-9_]+$/),
  displayName: z.string().min(1).max(20),
  termsAgreed: z.literal(true, { message: "利用規約に同意してください" }),
  privacyAgreed: z.literal(true, {
    message: "プライバシーポリシーに同意してください",
  }),
});

export type RegisterUserInput = z.infer<typeof RegisterUserSchema>;
export type RegisterUserResponse = Result<{
  id: string;
  userId: string;
  displayName: string;
}>;

/** ユーザーID重複チェック */
export const CheckUserIdSchema = z.object({
  userId: z
    .string()
    .min(3)
    .max(20)
    .regex(/^[a-zA-Z0-9_]+$/),
});

export type CheckUserIdResponse = Result<{
  available: boolean;
}>;

/** ユーザー情報取得 */
export const GetUserSchema = z.object({
  userId: z.string(),
});

export type GetUserResponse = Result<{
  id: string;
  userId: string;
  displayName: string;
  isFollowing: boolean; // ログインユーザーがフォロー中か
}>;

/** 表示名更新 */
export const UpdateDisplayNameSchema = z.object({
  displayName: z.string().min(1).max(20),
});

export type UpdateDisplayNameResponse = Result<{
  displayName: string;
}>;

/** アカウント削除 */
export type DeleteAccountResponse = Result<{ success: true }>;

// ============================================
// Follow API
// ============================================

/** フォロー */
export const FollowUserSchema = z.object({
  userId: z.string(),
});

export type FollowUserResponse = Result<{ success: true }>;

/** フォロー解除 */
export const UnfollowUserSchema = z.object({
  userId: z.string(),
});

export type UnfollowUserResponse = Result<{ success: true }>;

/** フォロー中一覧取得 */
export const GetFollowingSchema = PaginationSchema;

export type FollowingUser = {
  id: string;
  userId: string;
  displayName: string;
  followedAt: number;
};

export type GetFollowingResponse = Result<PaginatedResult<FollowingUser>>;

// ============================================
// Hand API
// ============================================

/** ゲーム設定 */
export const GameSettingsSchema = z.object({
  smallBlind: z.number().positive().optional(),
  bigBlind: z.number().positive().optional(),
  ante: z.number().min(0).optional(),
  unit: z.enum(["bb", "chips"]).optional(),
  playerCount: z.number().int().min(2).max(10).optional(),
});

/** ポジション番号（0-9、BB=8, SB=9は固定。2人プレイはSB/BBのみ） */
export const PositionSchema = z.number().int().min(0).max(9);

/** ポジション名 */
export const PositionNameSchema = z.enum([
  "BTN", // 0
  "CO", // 1
  "HJ", // 2
  "LJ", // 3
  "MP", // 4
  "UTG+2", // 5
  "UTG+1", // 6
  "UTG", // 7
  "BB", // 8
  "SB", // 9
]);

/** アクション */
export const ActionSchema = z.discriminatedUnion("action", [
  z.object({ position: PositionSchema, action: z.literal("fold") }),
  z.object({ position: PositionSchema, action: z.literal("check") }),
  z.object({
    position: PositionSchema,
    action: z.literal("call"),
    amount: z.number().positive(),
  }),
  z.object({
    position: PositionSchema,
    action: z.literal("bet"),
    amount: z.number().positive(),
  }),
  z.object({
    position: PositionSchema,
    action: z.literal("raise"),
    amount: z.number().positive(),
  }),
  z.object({
    position: PositionSchema,
    action: z.literal("allin"),
    amount: z.number().positive(),
  }),
]);

/** ストリート */
export const StreetSchema = z.object({
  type: z.enum(["preflop", "flop", "turn", "river"]),
  board: z.string().optional(), // "KsQh7d" (flop), "4c" (turn/river)
  actions: z.array(ActionSchema),
});

/** ハンド作成（空の投稿） */
export type CreateHandResponse = Result<{
  id: string;
  authorId: string;
}>;

/** プレイヤー情報 */
export const PlayerSchema = z.object({
  position: PositionSchema, // ポジション番号（0-9）
  hand: z.string().optional().nullable(), // "AcKs"（不明な場合はnull）
  initialStack: z.number().positive().optional().nullable(), // 初期スタック
});

/** ハンド更新 */
export const UpdateHandSchema = z.object({
  id: z.string(),
  visibility: z.enum(["private", "public"]).optional(),
  gameSettings: GameSettingsSchema.optional(),
  heroPosition: PositionSchema.optional().nullable(), // ポジション番号（0-9）
  players: z.array(PlayerSchema).optional().nullable(), // 各プレイヤーの情報
  streets: z.array(StreetSchema).optional().nullable(),
  body: z.string().max(50000).optional().nullable(), // TipTap JSON形式
});

export type UpdateHandInput = z.infer<typeof UpdateHandSchema>;
export type UpdateHandResponse = Result<{ success: true }>;

/** ハンド取得 */
export const GetHandSchema = z.object({
  userId: z.string(),
  handId: z.string(),
});

export type Player = {
  position: number; // ポジション番号（0-9）
  hand: string | null; // "AcKs"（不明な場合はnull）
  initialStack: number | null; // 初期スタック
};

export type HandDetail = {
  id: string;
  author: {
    id: string;
    userId: string;
    displayName: string;
  };
  visibility: "private" | "public";
  gameSettings: {
    smallBlind: number | null;
    bigBlind: number | null;
    ante: number | null;
    unit: "bb" | "chips" | null;
    playerCount: number | null;
  };
  heroPosition: number | null; // ポジション番号（0-9）
  players: Player[] | null; // 各プレイヤーの情報
  streets: z.infer<typeof StreetSchema>[] | null;
  body: string | null;
  createdAt: number;
  updatedAt: number;
  isOwner: boolean;
};

export type GetHandResponse = Result<HandDetail>;

/** ハンド削除 */
export const DeleteHandSchema = z.object({
  id: z.string(),
});

export type DeleteHandResponse = Result<{ success: true }>;

export type HandSummary = {
  id: string;
  visibility: "private" | "public";
  heroPosition: number | null; // ポジション番号（0-9）
  heroHand: string | null; // ヒーローのハンド（playersから取得）
  bodyPreview: string | null; // 最初の100文字
  createdAt: number;
};

/**
 * ユーザーのハンド一覧
 * - 本人の場合: 公開・非公開すべてのハンドを返す
 * - 他ユーザーの場合: 公開ハンドのみを返す
 */
export const GetUserHandsSchema = z.object({
  userId: z.string(),
  ...PaginationSchema.shape,
});

export type GetUserHandsResponse = Result<PaginatedResult<HandSummary>>;

// ============================================
// Comment API
// ============================================

/** コメント投稿 */
export const CreateCommentSchema = z.object({
  handId: z.string(),
  content: z.string().min(1).max(10000),
});

export type CreateCommentInput = z.infer<typeof CreateCommentSchema>;

export type Comment = {
  id: string;
  author: {
    id: string;
    userId: string;
    displayName: string;
  };
  content: string;
  isOwner: boolean;
  createdAt: number;
  updatedAt: number;
};

export type CreateCommentResponse = Result<Comment>;

/** コメント一覧取得 */
export const GetCommentsSchema = z.object({
  handId: z.string(),
});

export type GetCommentsResponse = Result<Comment[]>;

/** コメント編集 */
export const UpdateCommentSchema = z.object({
  id: z.string(),
  content: z.string().min(1).max(10000),
});

export type UpdateCommentResponse = Result<Comment>;

/** コメント削除 */
export const DeleteCommentSchema = z.object({
  id: z.string(),
});

export type DeleteCommentResponse = Result<{ success: true }>;

// ============================================
// User Settings (localStorage)
// ============================================

/**
 * ユーザー設定（ローカルストレージに保存）
 * Server Functions ではなくクライアント側で管理
 */
export type UserSettings = {
  defaultSB: number | null;
  defaultBB: number | null;
  defaultAnte: number | null;
  defaultUnit: "bb" | "chips" | null;
};

/** localStorage キー */
export const USER_SETTINGS_STORAGE_KEY = "poker-hands-user-settings";
