/**
 * Action utilities for poker street actions
 *
 * Actions:
 * - fold: Player discards hand and forfeits claim to pot
 * - check: Player passes action (only when no bet to call)
 * - call: Player matches the current bet
 * - bet: Player makes first bet on a street
 * - raise: Player increases the current bet
 * - allin: Player bets all remaining chips
 */

import { z } from "zod";
import type { ActionType, StreetType } from "@/types/database";
import {
  ACTIONS_WITH_AMOUNT,
  ACTIONS_WITHOUT_AMOUNT,
  STREET_ORDER,
} from "@/types/database";

// Re-export for convenience
export { ACTIONS_WITH_AMOUNT, ACTIONS_WITHOUT_AMOUNT, STREET_ORDER };
export type { ActionType, StreetType };

// ============================================================================
// Zod Schemas
// ============================================================================

/**
 * Schema for action type
 */
export const ActionTypeSchema = z.enum([
  "fold",
  "check",
  "call",
  "bet",
  "raise",
  "allin",
]);

/**
 * Schema for street type
 */
export const StreetTypeSchema = z.enum(["preflop", "flop", "turn", "river"]);

/**
 * Schema for action with amount (call, bet, raise, allin)
 */
export const ActionWithAmountSchema = z.object({
  action: z.enum(["call", "bet", "raise", "allin"]),
  amount: z.number().positive(),
});

/**
 * Schema for action without amount (fold, check)
 */
export const ActionWithoutAmountSchema = z.object({
  action: z.enum(["fold", "check"]),
  amount: z.null().optional(),
});

/**
 * Schema for any valid action
 */
export const ActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("fold"), amount: z.null().optional() }),
  z.object({ action: z.literal("check"), amount: z.null().optional() }),
  z.object({ action: z.literal("call"), amount: z.number().positive() }),
  z.object({ action: z.literal("bet"), amount: z.number().positive() }),
  z.object({ action: z.literal("raise"), amount: z.number().positive() }),
  z.object({ action: z.literal("allin"), amount: z.number().positive() }),
]);

// ============================================================================
// Constants
// ============================================================================

/**
 * All valid action types
 */
export const ALL_ACTIONS: ActionType[] = [
  "fold",
  "check",
  "call",
  "bet",
  "raise",
  "allin",
];

// ============================================================================
// Validation Functions (using Zod)
// ============================================================================

/**
 * Check if an action requires an amount
 * @param action - Action type to check
 * @returns true if the action requires an amount
 */
export function actionRequiresAmount(action: ActionType): boolean {
  return ACTIONS_WITH_AMOUNT.includes(action);
}

/**
 * Check if an action type is valid
 * @param action - String to check
 * @returns true if valid action type
 */
export function isValidActionType(action: string): action is ActionType {
  return ActionTypeSchema.safeParse(action).success;
}

/**
 * Check if an action is valid with the given amount
 * @param action - Action type
 * @param amount - Amount (can be null/undefined)
 * @returns true if the action-amount combination is valid
 */
export function isValidActionAmount(
  action: ActionType,
  amount: number | null | undefined,
): boolean {
  return ActionSchema.safeParse({ action, amount }).success;
}

/**
 * Check if a street type is valid
 * @param street - String to check
 * @returns true if valid street type
 */
export function isValidStreetType(street: string): street is StreetType {
  return StreetTypeSchema.safeParse(street).success;
}

/**
 * Get the sort order index for a street type
 * @param street - Street type
 * @returns Sort order index (0=preflop, 1=flop, 2=turn, 3=river), or -1 if invalid
 */
export function getStreetSortOrder(street: string): number {
  return STREET_ORDER.indexOf(street as StreetType);
}

/**
 * Action display names (for UI)
 */
export const ACTION_DISPLAY_NAMES: Record<ActionType, string> = {
  fold: "Fold",
  check: "Check",
  call: "Call",
  bet: "Bet",
  raise: "Raise",
  allin: "All-in",
};

/**
 * Action display names in Japanese (for UI)
 */
export const ACTION_DISPLAY_NAMES_JA: Record<ActionType, string> = {
  fold: "フォールド",
  check: "チェック",
  call: "コール",
  bet: "ベット",
  raise: "レイズ",
  allin: "オールイン",
};

/**
 * Street display names (for UI)
 */
export const STREET_DISPLAY_NAMES: Record<StreetType, string> = {
  preflop: "Preflop",
  flop: "Flop",
  turn: "Turn",
  river: "River",
};

/**
 * Street display names in Japanese (for UI)
 */
export const STREET_DISPLAY_NAMES_JA: Record<StreetType, string> = {
  preflop: "プリフロップ",
  flop: "フロップ",
  turn: "ターン",
  river: "リバー",
};

/**
 * Format an action for display
 * @param action - Action type
 * @param amount - Amount (optional)
 * @param unit - Unit string (optional, e.g., "BB", "$")
 * @returns Formatted action string
 */
export function formatAction(
  action: ActionType,
  amount?: number | null,
  unit?: string,
): string {
  const name = ACTION_DISPLAY_NAMES[action];

  if (!actionRequiresAmount(action) || amount == null) {
    return name;
  }

  const amountStr = formatAmount(amount);
  if (unit) {
    return `${name} ${amountStr} ${unit}`;
  }
  return `${name} ${amountStr}`;
}

/**
 * Format an amount for display
 * @param amount - Amount to format
 * @returns Formatted amount string
 */
export function formatAmount(amount: number): string {
  // Format with up to 2 decimal places, removing trailing zeros
  if (Number.isInteger(amount)) {
    return amount.toString();
  }
  return amount.toFixed(2).replace(/\.?0+$/, "");
}

/**
 * Parse an action string (e.g., "raise 50", "fold", "allin")
 * @param actionStr - Action string to parse
 * @returns Parsed action and amount, or null if invalid
 */
export function parseActionString(
  actionStr: string,
): { action: ActionType; amount: number | null } | null {
  const parts = actionStr.trim().toLowerCase().split(/\s+/);

  if (parts.length === 0) {
    return null;
  }

  const action = parts[0];
  if (!isValidActionType(action)) {
    return null;
  }

  if (parts.length === 1) {
    if (actionRequiresAmount(action)) {
      return null; // Amount required but not provided
    }
    return { action, amount: null };
  }

  const amount = Number.parseFloat(parts[1]);
  if (Number.isNaN(amount) || amount <= 0) {
    return null;
  }

  if (!actionRequiresAmount(action)) {
    return null; // Amount provided but not allowed
  }

  return { action, amount };
}
