/**
 * Position utilities for poker hand representation
 *
 * Positions are numbered 0-9:
 * - 0: BTN (Button)
 * - 1: CO (Cutoff)
 * - 2: HJ (Hijack)
 * - 3: LJ (Lojack)
 * - 4: MP (Middle Position)
 * - 5: UTG+2 (Under the Gun + 2, 10 players only)
 * - 6: UTG+1 (Under the Gun + 1, 9+ players)
 * - 7: UTG (Under the Gun, 6+ players)
 * - 8: BB (Big Blind, always present)
 * - 9: SB (Small Blind, always present)
 */

import { z } from "zod";
import type { PlayerCount, Position, PositionName } from "@/types/database";
import {
  POSITION_NAMES,
  VALID_POSITIONS_BY_PLAYER_COUNT,
} from "@/types/database";

// Re-export for convenience
export { POSITION_NAMES, VALID_POSITIONS_BY_PLAYER_COUNT };
export type { PlayerCount, Position, PositionName };

// ============================================================================
// Zod Schemas
// ============================================================================

/**
 * Schema for position number (0-9)
 */
export const PositionSchema = z
  .number()
  .int()
  .min(0)
  .max(9)
  .transform((val) => val as Position);

/**
 * Schema for player count (2-10)
 */
export const PlayerCountSchema = z
  .number()
  .int()
  .min(2)
  .max(10)
  .transform((val) => val as PlayerCount);

/**
 * Schema for position name
 */
export const PositionNameSchema = z.enum([
  "BTN",
  "CO",
  "HJ",
  "LJ",
  "MP",
  "UTG+2",
  "UTG+1",
  "UTG",
  "BB",
  "SB",
]);

/**
 * Create a schema that validates a position is valid for a given player count
 * @param playerCount - Number of players
 * @returns Zod schema for valid positions
 */
export function createPositionForPlayerCountSchema(playerCount: PlayerCount) {
  const validPositions = VALID_POSITIONS_BY_PLAYER_COUNT[playerCount];
  return z
    .number()
    .int()
    .refine(
      (val) => validPositions.includes(val as Position),
      `Invalid position for ${playerCount} players`,
    )
    .transform((val) => val as Position);
}

// ============================================================================
// Validation Functions (using Zod)
// ============================================================================

/**
 * Get the position name for a position number
 * @param position - Position number (0-9)
 * @returns Position name or null if invalid
 */
export function getPositionName(position: number): PositionName | null {
  if (position < 0 || position > 9 || !Number.isInteger(position)) {
    return null;
  }
  return POSITION_NAMES[position as Position];
}

/**
 * Get valid positions for a given player count
 * Returns positions in preflop action order
 * @param playerCount - Number of players (2-10)
 * @returns Array of valid position numbers, or empty array if invalid player count
 */
export function getValidPositions(playerCount: number): Position[] {
  if (playerCount < 2 || playerCount > 10 || !Number.isInteger(playerCount)) {
    return [];
  }
  return VALID_POSITIONS_BY_PLAYER_COUNT[playerCount as PlayerCount];
}

/**
 * Check if a position is valid for a given player count
 * @param position - Position number to check
 * @param playerCount - Number of players
 * @returns true if the position is valid for the player count
 */
export function isValidPosition(
  position: number,
  playerCount: number,
): boolean {
  if (!isValidPlayerCount(playerCount)) {
    return false;
  }
  const schema = createPositionForPlayerCountSchema(playerCount);
  return schema.safeParse(position).success;
}

/**
 * Check if a player count is valid (2-10)
 * @param playerCount - Number to check
 * @returns true if valid player count
 */
export function isValidPlayerCount(
  playerCount: number,
): playerCount is PlayerCount {
  return PlayerCountSchema.safeParse(playerCount).success;
}

/**
 * Get position number from position name
 * @param name - Position name (e.g., "BTN", "CO", "UTG+1")
 * @returns Position number or null if not found
 */
export function getPositionNumber(name: string): Position | null {
  const upperName = name.toUpperCase();
  for (const [pos, n] of Object.entries(POSITION_NAMES)) {
    if (n === upperName) {
      return Number(pos) as Position;
    }
  }
  return null;
}

/**
 * Get the preflop action order index for a position
 * Lower index means earlier in the action order
 * @param position - Position number
 * @param playerCount - Number of players
 * @returns Action order index (0 = first to act), or -1 if invalid
 */
export function getActionOrderIndex(
  position: number,
  playerCount: number,
): number {
  const validPositions = getValidPositions(playerCount);
  return validPositions.indexOf(position as Position);
}

/**
 * Get the post-flop action order index for a position
 * Post-flop, SB acts first (or first active player after SB)
 * @param position - Position number
 * @param playerCount - Number of players
 * @returns Post-flop action order index, or -1 if invalid
 */
export function getPostFlopActionOrderIndex(
  position: number,
  playerCount: number,
): number {
  const validPositions = getValidPositions(playerCount);
  if (!validPositions.includes(position as Position)) {
    return -1;
  }

  // Post-flop order: SB, BB, then others in positional order
  // Reorder: SB(9), BB(8), UTG(7), UTG+1(6), UTG+2(5), MP(4), LJ(3), HJ(2), CO(1), BTN(0)
  const postFlopOrder = [...validPositions].sort((a, b) => {
    // SB (9) first, then BB (8), then descending from 7 to 0
    if (a === 9) return -1;
    if (b === 9) return 1;
    if (a === 8) return -1;
    if (b === 8) return 1;
    return b - a; // Descending for others
  });

  return postFlopOrder.indexOf(position as Position);
}

/**
 * Get positions sorted by post-flop action order
 * @param playerCount - Number of players
 * @returns Positions in post-flop action order
 */
export function getPostFlopActionOrder(playerCount: number): Position[] {
  const validPositions = getValidPositions(playerCount);
  if (validPositions.length === 0) {
    return [];
  }

  return [...validPositions].sort((a, b) => {
    if (a === 9) return -1;
    if (b === 9) return 1;
    if (a === 8) return -1;
    if (b === 8) return 1;
    return b - a;
  });
}

/**
 * Check if a position is a blind position (SB or BB)
 * @param position - Position number
 * @returns true if the position is SB or BB
 */
export function isBlindPosition(position: number): boolean {
  return position === 8 || position === 9;
}

/**
 * Get all position names for a given player count
 * @param playerCount - Number of players
 * @returns Array of position names in preflop action order
 */
export function getPositionNamesForPlayerCount(
  playerCount: number,
): PositionName[] {
  const positions = getValidPositions(playerCount);
  return positions.map((p) => POSITION_NAMES[p]);
}
