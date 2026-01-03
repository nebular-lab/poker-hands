"use server";

import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { type ActionResult, appError, err, ok } from "@/lib/types/result";
import { db } from "@/server/db";
import {
  hands,
  players,
  streetActions,
  streets,
  users,
} from "@/server/db/schema";
import {
  getAuthenticatedUser,
  requireOwner,
  requireRegistration,
} from "@/server/lib/auth";
import type {
  ActionType,
  Position,
  StreetType,
  Visibility,
} from "@/types/database";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "@/types/database";

// ============================================================================
// Zod Schemas
// ============================================================================

const visibilitySchema = z.enum(["private", "public"]);
const streetTypeSchema = z.enum(["preflop", "flop", "turn", "river"]);
const actionTypeSchema = z.enum([
  "fold",
  "check",
  "call",
  "bet",
  "raise",
  "allin",
]);

const playerInputSchema = z.object({
  position: z.number().int().min(0).max(9),
  hand: z
    .string()
    .regex(/^[2-9TJQKA][cdhs][2-9TJQKA][cdhs]$/)
    .nullable()
    .optional(),
  initialStack: z.number().positive().nullable().optional(),
});

const streetActionInputSchema = z.object({
  position: z.number().int().min(0).max(9),
  action: actionTypeSchema,
  amount: z.number().positive().nullable().optional(),
});

const streetInputSchema = z.object({
  type: streetTypeSchema,
  board: z
    .string()
    .regex(/^([2-9TJQKA][cdhs])*$/)
    .nullable()
    .optional(),
  actions: z.array(streetActionInputSchema),
});

const updateHandSchema = z.object({
  visibility: visibilitySchema.optional(),
  smallBlind: z.number().positive().nullable().optional(),
  bigBlind: z.number().positive().nullable().optional(),
  ante: z.number().positive().nullable().optional(),
  playerCount: z.number().int().min(2).max(10).nullable().optional(),
  heroPosition: z.number().int().min(0).max(9).nullable().optional(),
  body: z.string().max(100000).nullable().optional(),
  players: z.array(playerInputSchema).optional(),
  streets: z.array(streetInputSchema).optional(),
});

export type UpdateHandInput = z.infer<typeof updateHandSchema>;
export type PlayerInput = z.infer<typeof playerInputSchema>;
export type StreetInput = z.infer<typeof streetInputSchema>;
export type StreetActionInput = z.infer<typeof streetActionInputSchema>;

// ============================================================================
// Types
// ============================================================================

export interface HandSummary {
  id: string;
  visibility: Visibility;
  smallBlind: number | null;
  bigBlind: number | null;
  ante: number | null;
  playerCount: number | null;
  heroPosition: number | null;
  createdAt: Date;
  updatedAt: Date;
  author: {
    userId: string;
    displayName: string;
  };
  // タグ表示用の情報
  preflopRaiseCount: number;
  hasFlopOrLater: boolean;
  heroHand: string | null;
  board: string | null;
}

export interface HandDetail extends HandSummary {
  body: string | null;
  players: PlayerData[];
  streets: StreetData[];
}

export interface PlayerData {
  id: string;
  position: Position;
  hand: string | null;
  initialStack: number | null;
}

export interface StreetData {
  id: string;
  type: StreetType;
  board: string | null;
  actions: StreetActionData[];
}

export interface StreetActionData {
  id: string;
  position: Position;
  action: ActionType;
  amount: number | null;
  sortOrder: number;
}

export interface PaginatedHands {
  hands: HandSummary[];
  hasMore: boolean;
  total: number;
}

// ============================================================================
// Actions
// ============================================================================

/**
 * Create a new empty hand with private visibility
 */
export async function createHand(): Promise<ActionResult<{ id: string }>> {
  const authResult = await requireRegistration();
  if (!authResult.success) {
    return authResult;
  }

  try {
    const [hand] = await db
      .insert(hands)
      .values({
        authorId: authResult.data.authId,
        visibility: "private",
      })
      .returning({ id: hands.id });

    if (!hand) {
      return err(appError("INTERNAL_ERROR", "ハンドの作成に失敗しました"));
    }

    return ok({ id: hand.id });
  } catch (error) {
    console.error("Failed to create hand:", error);
    return err(appError("INTERNAL_ERROR", "ハンドの作成に失敗しました"));
  }
}

/**
 * Update a hand with validation
 * Only the owner can update a hand
 */
export async function updateHand(
  handId: string,
  input: UpdateHandInput,
): Promise<ActionResult<HandDetail>> {
  // Validate input
  const parseResult = updateHandSchema.safeParse(input);
  if (!parseResult.success) {
    const firstError = parseResult.error.issues[0];
    return err(
      appError(
        "VALIDATION_ERROR",
        firstError?.message || "入力内容に誤りがあります",
      ),
    );
  }

  try {
    // Get the hand to check ownership
    const hand = await db.query.hands.findFirst({
      where: eq(hands.id, handId),
    });

    if (!hand) {
      return err(appError("NOT_FOUND", "ハンドが見つかりません"));
    }

    // Verify ownership
    const ownerResult = await requireOwner(hand.authorId);
    if (!ownerResult.success) {
      return ownerResult;
    }

    const data = parseResult.data;

    // Update hand fields
    await db
      .update(hands)
      .set({
        visibility: data.visibility,
        smallBlind: data.smallBlind?.toString(),
        bigBlind: data.bigBlind?.toString(),
        ante: data.ante?.toString() ?? null,
        playerCount: data.playerCount,
        heroPosition: data.heroPosition,
        body: data.body,
        updatedAt: new Date(),
      })
      .where(eq(hands.id, handId));

    // Update players if provided
    if (data.players !== undefined) {
      // Delete existing players
      await db.delete(players).where(eq(players.handId, handId));

      // Insert new players
      if (data.players.length > 0) {
        await db.insert(players).values(
          data.players.map((p) => ({
            handId,
            position: p.position,
            hand: p.hand ?? null,
            initialStack: p.initialStack?.toString() ?? null,
          })),
        );
      }
    }

    // Update streets if provided
    if (data.streets !== undefined) {
      // Delete existing streets (cascades to actions)
      await db.delete(streets).where(eq(streets.handId, handId));

      // Insert new streets and actions
      for (const streetData of data.streets) {
        const [street] = await db
          .insert(streets)
          .values({
            handId,
            type: streetData.type,
            board: streetData.board ?? null,
          })
          .returning({ id: streets.id });

        if (street && streetData.actions.length > 0) {
          await db.insert(streetActions).values(
            streetData.actions.map((a, index) => ({
              streetId: street.id,
              position: a.position,
              action: a.action,
              amount: a.amount?.toString() ?? null,
              sortOrder: index,
            })),
          );
        }
      }
    }

    // Return updated hand detail
    return getHandDetail(handId);
  } catch (error) {
    console.error("Failed to update hand:", error);
    return err(appError("INTERNAL_ERROR", "ハンドの更新に失敗しました"));
  }
}

/**
 * Delete a hand
 * Only the owner can delete a hand
 */
export async function deleteHand(
  handId: string,
): Promise<ActionResult<{ success: true }>> {
  try {
    // Get the hand to check ownership
    const hand = await db.query.hands.findFirst({
      where: eq(hands.id, handId),
    });

    if (!hand) {
      return err(appError("NOT_FOUND", "ハンドが見つかりません"));
    }

    // Verify ownership
    const ownerResult = await requireOwner(hand.authorId);
    if (!ownerResult.success) {
      return ownerResult;
    }

    // Delete the hand (cascades to players, streets, actions, comments)
    await db.delete(hands).where(eq(hands.id, handId));

    return ok({ success: true as const });
  } catch (error) {
    console.error("Failed to delete hand:", error);
    return err(appError("INTERNAL_ERROR", "ハンドの削除に失敗しました"));
  }
}

/**
 * Get user's hands with pagination
 * - Owner sees all hands (public and private)
 * - Others see only public hands
 */
export async function getUserHands(
  userId: string,
  options?: { page?: number; pageSize?: number },
): Promise<ActionResult<PaginatedHands>> {
  const page = Math.max(1, options?.page ?? 1);
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, options?.pageSize ?? DEFAULT_PAGE_SIZE),
  );
  const offset = (page - 1) * pageSize;

  try {
    // Get target user
    const targetUser = await db.query.users.findFirst({
      where: eq(users.userId, userId),
    });

    if (!targetUser) {
      return err(appError("NOT_FOUND", "ユーザーが見つかりません"));
    }

    // Check if current user is the owner
    const authResult = await getAuthenticatedUser();
    const isOwner =
      authResult.success && authResult.data?.authId === targetUser.id;

    // Build query conditions
    const whereCondition = isOwner
      ? eq(hands.authorId, targetUser.id)
      : and(eq(hands.authorId, targetUser.id), eq(hands.visibility, "public"));

    // Get total count
    const allHands = await db.query.hands.findMany({
      where: whereCondition,
    });
    const total = allHands.length;

    // Get paginated hands with players and streets
    const handRecords = await db.query.hands.findMany({
      where: whereCondition,
      orderBy: [desc(hands.createdAt)],
      limit: pageSize + 1, // Fetch one extra to check if there are more
      offset,
      with: {
        author: true,
        players: true,
        streets: {
          with: {
            actions: true,
          },
        },
      },
    });

    const hasMore = handRecords.length > pageSize;
    const handsToReturn = hasMore
      ? handRecords.slice(0, pageSize)
      : handRecords;

    const handSummaries: HandSummary[] = handsToReturn.map((h) => {
      // preflopのレイズ回数をカウント
      const preflopStreet = h.streets.find((s) => s.type === "preflop");
      const preflopRaiseCount = preflopStreet
        ? preflopStreet.actions.filter(
            (a) => a.action === "raise" || a.action === "allin",
          ).length
        : 0;

      // flopに進んだかどうか
      const hasFlopOrLater = h.streets.some(
        (s) => s.type === "flop" || s.type === "turn" || s.type === "river",
      );

      // heroのカードを取得
      const heroPlayer =
        h.heroPosition !== null
          ? h.players.find((p) => p.position === h.heroPosition)
          : null;
      const heroHand = heroPlayer?.hand ?? null;

      // ボードを取得（flop, turn, riverのboardを結合）
      const boardParts: string[] = [];
      for (const streetType of ["flop", "turn", "river"] as const) {
        const street = h.streets.find((s) => s.type === streetType);
        if (street?.board) {
          boardParts.push(street.board);
        }
      }
      const board = boardParts.length > 0 ? boardParts.join("") : null;

      return {
        id: h.id,
        visibility: h.visibility as Visibility,
        smallBlind: h.smallBlind ? Number(h.smallBlind) : null,
        bigBlind: h.bigBlind ? Number(h.bigBlind) : null,
        ante: h.ante ? Number(h.ante) : null,
        playerCount: h.playerCount,
        heroPosition: h.heroPosition,
        createdAt: h.createdAt,
        updatedAt: h.updatedAt,
        author: {
          userId: h.author.userId ?? "",
          displayName: h.author.displayName,
        },
        preflopRaiseCount,
        hasFlopOrLater,
        heroHand,
        board,
      };
    });

    return ok({
      hands: handSummaries,
      hasMore,
      total,
    });
  } catch (error) {
    console.error("Failed to get user hands:", error);
    return err(appError("INTERNAL_ERROR", "ハンド一覧の取得に失敗しました"));
  }
}

/**
 * Get full hand detail including players, streets, and actions
 * - Public hands are visible to everyone
 * - Private hands are only visible to the owner
 */
export async function getHandDetail(
  handId: string,
): Promise<ActionResult<HandDetail>> {
  try {
    const hand = await db.query.hands.findFirst({
      where: eq(hands.id, handId),
      with: {
        author: true,
        players: true,
        streets: {
          with: {
            actions: {
              orderBy: [streetActions.sortOrder],
            },
          },
        },
      },
    });

    if (!hand) {
      return err(appError("NOT_FOUND", "ハンドが見つかりません"));
    }

    // Check visibility
    if (hand.visibility === "private") {
      const authResult = await getAuthenticatedUser();
      const isOwner =
        authResult.success && authResult.data?.authId === hand.authorId;

      if (!isOwner) {
        return err(
          appError("FORBIDDEN", "このハンドを閲覧する権限がありません"),
        );
      }
    }

    // Sort streets by type order
    const streetOrder: StreetType[] = ["preflop", "flop", "turn", "river"];
    const sortedStreets = [...hand.streets].sort(
      (a, b) =>
        streetOrder.indexOf(a.type as StreetType) -
        streetOrder.indexOf(b.type as StreetType),
    );

    // preflopのレイズ回数をカウント
    const preflopStreet = hand.streets.find((s) => s.type === "preflop");
    const preflopRaiseCount = preflopStreet
      ? preflopStreet.actions.filter(
          (a) => a.action === "raise" || a.action === "allin",
        ).length
      : 0;

    // flopに進んだかどうか
    const hasFlopOrLater = hand.streets.some(
      (s) => s.type === "flop" || s.type === "turn" || s.type === "river",
    );

    // heroのカードを取得
    const heroPlayer =
      hand.heroPosition !== null
        ? hand.players.find((p) => p.position === hand.heroPosition)
        : null;
    const heroHand = heroPlayer?.hand ?? null;

    // ボードを取得（flop, turn, riverのboardを結合）
    const boardParts: string[] = [];
    for (const st of ["flop", "turn", "river"] as const) {
      const street = hand.streets.find((s) => s.type === st);
      if (street?.board) {
        boardParts.push(street.board);
      }
    }
    const board = boardParts.length > 0 ? boardParts.join("") : null;

    const handDetail: HandDetail = {
      id: hand.id,
      visibility: hand.visibility as Visibility,
      smallBlind: hand.smallBlind ? Number(hand.smallBlind) : null,
      bigBlind: hand.bigBlind ? Number(hand.bigBlind) : null,
      ante: hand.ante ? Number(hand.ante) : null,
      playerCount: hand.playerCount,
      heroPosition: hand.heroPosition,
      body: hand.body,
      createdAt: hand.createdAt,
      updatedAt: hand.updatedAt,
      author: {
        userId: hand.author.userId ?? "",
        displayName: hand.author.displayName,
      },
      preflopRaiseCount,
      hasFlopOrLater,
      heroHand,
      board,
      players: hand.players.map((p) => ({
        id: p.id,
        position: p.position as Position,
        hand: p.hand,
        initialStack: p.initialStack ? Number(p.initialStack) : null,
      })),
      streets: sortedStreets.map((s) => ({
        id: s.id,
        type: s.type as StreetType,
        board: s.board,
        actions: s.actions.map((a) => ({
          id: a.id,
          position: a.position as Position,
          action: a.action as ActionType,
          amount: a.amount ? Number(a.amount) : null,
          sortOrder: a.sortOrder,
        })),
      })),
    };

    return ok(handDetail);
  } catch (error) {
    console.error("Failed to get hand detail:", error);
    return err(appError("INTERNAL_ERROR", "ハンド詳細の取得に失敗しました"));
  }
}
