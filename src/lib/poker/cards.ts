/**
 * Card utilities for poker hand representation
 *
 * Cards are represented as 2-character strings: Rank + Suit
 * Examples: "As" (Ace of Spades), "Kh" (King of Hearts), "Td" (Ten of Diamonds)
 */

import { z } from "zod";
import type { Card, Rank, Suit } from "@/types/database";
import { RANKS, SUITS } from "@/types/database";

// ============================================================================
// Zod Schemas
// ============================================================================

/**
 * Schema for card rank (A, K, Q, J, T, 9-2)
 */
export const RankSchema = z.enum([
  "A",
  "K",
  "Q",
  "J",
  "T",
  "9",
  "8",
  "7",
  "6",
  "5",
  "4",
  "3",
  "2",
]);

/**
 * Schema for card suit (s, h, d, c)
 */
export const SuitSchema = z.enum(["s", "h", "d", "c"]);

/**
 * Schema for a single card (e.g., "As", "Kh", "Td")
 */
export const CardSchema = z
  .string()
  .regex(/^[2-9TJQKA][cdhs]$/, "Invalid card notation")
  .transform((val) => val as Card);

/**
 * Schema for parsed card with rank and suit
 */
export const ParsedCardSchema = z.object({
  rank: RankSchema,
  suit: SuitSchema,
});

/**
 * Schema for hole cards (2 different cards, e.g., "AcKs")
 */
export const HoleCardsSchema = z
  .string()
  .regex(/^[2-9TJQKA][cdhs][2-9TJQKA][cdhs]$/, "Invalid hole cards notation")
  .refine(
    (val) => val.slice(0, 2) !== val.slice(2, 4),
    "Hole cards must be different",
  );

/**
 * Schema for flop board (exactly 3 different cards)
 */
export const FlopSchema = z
  .string()
  .length(6, "Flop must be exactly 3 cards (6 characters)")
  .regex(/^([2-9TJQKA][cdhs]){3}$/, "Invalid flop notation")
  .refine((val) => {
    const cards = [val.slice(0, 2), val.slice(2, 4), val.slice(4, 6)];
    return new Set(cards).size === 3;
  }, "Flop cards must all be different");

/**
 * Schema for turn or river (exactly 1 card)
 */
export const TurnOrRiverSchema = CardSchema;

/**
 * Schema for board cards (any number of cards, no duplicates)
 */
export const BoardSchema = z
  .string()
  .refine(
    (val) => val.length % 2 === 0 && val.length > 0,
    "Invalid board length",
  )
  .refine((val) => /^([2-9TJQKA][cdhs])*$/.test(val), "Invalid board notation")
  .refine((val) => {
    const cards: string[] = [];
    for (let i = 0; i < val.length; i += 2) {
      cards.push(val.slice(i, i + 2));
    }
    return new Set(cards).size === cards.length;
  }, "Board cards must all be different");

// ============================================================================
// Constants
// ============================================================================

/**
 * All 52 cards in a standard deck
 */
export const ALL_CARDS: Card[] = RANKS.flatMap((rank) =>
  SUITS.map((suit) => `${rank}${suit}` as Card),
);

// ============================================================================
// Validation Functions (using Zod)
// ============================================================================

/**
 * Check if a string is a valid card notation
 */
export function isValidCard(card: string): card is Card {
  return CardSchema.safeParse(card).success;
}

/**
 * Check if a string is valid hole cards notation
 */
export function isValidHoleCards(holeCards: string): boolean {
  return HoleCardsSchema.safeParse(holeCards).success;
}

/**
 * Validate flop board (exactly 3 cards)
 */
export function isValidFlop(board: string): boolean {
  return FlopSchema.safeParse(board).success;
}

/**
 * Validate turn or river card (exactly 1 card)
 */
export function isValidTurnOrRiver(card: string): boolean {
  return TurnOrRiverSchema.safeParse(card).success;
}

/**
 * Validate board cards
 */
export function isValidBoard(board: string): boolean {
  return BoardSchema.safeParse(board).success;
}

// ============================================================================
// Parse Functions
// ============================================================================

/**
 * Parse a card string into rank and suit
 * @returns Object with rank and suit, or null if invalid
 */
export function parseCard(card: string): { rank: Rank; suit: Suit } | null {
  const result = CardSchema.safeParse(card);
  if (!result.success) {
    return null;
  }

  return {
    rank: result.data[0] as Rank,
    suit: result.data[1] as Suit,
  };
}

/**
 * Parse hole cards (2 cards) string
 * @returns Array of two parsed cards, or null if invalid
 */
export function parseHoleCards(
  holeCards: string,
): [{ rank: Rank; suit: Suit }, { rank: Rank; suit: Suit }] | null {
  const result = HoleCardsSchema.safeParse(holeCards);
  if (!result.success) {
    return null;
  }

  const card1 = parseCard(holeCards.slice(0, 2));
  const card2 = parseCard(holeCards.slice(2, 4));

  if (!card1 || !card2) {
    return null;
  }

  return [card1, card2];
}

/**
 * Parse board cards
 * @returns Array of parsed cards, or null if invalid
 */
export function parseBoard(
  board: string,
): Array<{ rank: Rank; suit: Suit }> | null {
  const result = BoardSchema.safeParse(board);
  if (!result.success) {
    return null;
  }

  const cards: Array<{ rank: Rank; suit: Suit }> = [];
  for (let i = 0; i < board.length; i += 2) {
    const parsed = parseCard(board.slice(i, i + 2));
    if (!parsed) {
      return null;
    }
    cards.push(parsed);
  }

  return cards;
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get the numeric value of a rank (for comparison)
 * A=14, K=13, Q=12, J=11, T=10, 9-2 = face value
 */
export function getRankValue(rank: Rank): number {
  switch (rank) {
    case "A":
      return 14;
    case "K":
      return 13;
    case "Q":
      return 12;
    case "J":
      return 11;
    case "T":
      return 10;
    default:
      return Number.parseInt(rank, 10);
  }
}

/**
 * Format a card for display with Unicode suit symbols
 */
export function formatCard(card: Card): string {
  const parsed = parseCard(card);
  if (!parsed) {
    return card;
  }

  const suitSymbols: Record<Suit, string> = {
    s: "♠",
    h: "♥",
    d: "♦",
    c: "♣",
  };

  return `${parsed.rank}${suitSymbols[parsed.suit]}`;
}

/**
 * Format hole cards for display
 */
export function formatHoleCards(holeCards: string): string {
  const parsed = parseHoleCards(holeCards);
  if (!parsed) {
    return holeCards;
  }

  const card1 = `${parsed[0].rank}${holeCards[1]}` as Card;
  const card2 = `${parsed[1].rank}${holeCards[3]}` as Card;

  return `${formatCard(card1)}${formatCard(card2)}`;
}
