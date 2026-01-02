/**
 * Card utilities for poker hand representation
 *
 * Cards are represented as 2-character strings: Rank + Suit
 * Examples: "As" (Ace of Spades), "Kh" (King of Hearts), "Td" (Ten of Diamonds)
 */

import type { Card, Rank, Suit } from "@/types/database";
import { RANKS, SUITS } from "@/types/database";

/**
 * Regular expression for validating a single card notation
 * Examples: "As", "Kh", "Td", "2c"
 */
export const CARD_PATTERN = /^[2-9TJQKA][cdhs]$/;

/**
 * Regular expression for validating a hole card pair (2 cards)
 * Examples: "AcKs", "QhQd"
 */
export const HOLE_CARDS_PATTERN = /^[2-9TJQKA][cdhs][2-9TJQKA][cdhs]$/;

/**
 * All 52 cards in a standard deck
 */
export const ALL_CARDS: Card[] = RANKS.flatMap((rank) =>
  SUITS.map((suit) => `${rank}${suit}` as Card),
);

/**
 * Parse a card string into rank and suit
 * @param card - Card notation (e.g., "As", "Kh")
 * @returns Object with rank and suit, or null if invalid
 */
export function parseCard(card: string): { rank: Rank; suit: Suit } | null {
  if (!CARD_PATTERN.test(card)) {
    return null;
  }

  const rank = card[0] as Rank;
  const suit = card[1] as Suit;

  if (!RANKS.includes(rank) || !SUITS.includes(suit)) {
    return null;
  }

  return { rank, suit };
}

/**
 * Check if a string is a valid card notation
 * @param card - String to validate
 * @returns true if valid card notation
 */
export function isValidCard(card: string): card is Card {
  return parseCard(card) !== null;
}

/**
 * Parse hole cards (2 cards) string
 * @param holeCards - Hole cards notation (e.g., "AcKs")
 * @returns Array of two parsed cards, or null if invalid
 */
export function parseHoleCards(
  holeCards: string,
): [{ rank: Rank; suit: Suit }, { rank: Rank; suit: Suit }] | null {
  if (!HOLE_CARDS_PATTERN.test(holeCards)) {
    return null;
  }

  const card1 = parseCard(holeCards.slice(0, 2));
  const card2 = parseCard(holeCards.slice(2, 4));

  if (!card1 || !card2) {
    return null;
  }

  // Check for duplicate cards
  if (holeCards.slice(0, 2) === holeCards.slice(2, 4)) {
    return null;
  }

  return [card1, card2];
}

/**
 * Check if a string is valid hole cards notation
 * @param holeCards - String to validate
 * @returns true if valid hole cards notation (2 different cards)
 */
export function isValidHoleCards(holeCards: string): boolean {
  return parseHoleCards(holeCards) !== null;
}

/**
 * Parse board cards (flop: 3 cards, turn: 1 card, river: 1 card)
 * @param board - Board notation (e.g., "KsQh7d" for flop, "4c" for turn)
 * @returns Array of parsed cards, or null if invalid
 */
export function parseBoard(
  board: string,
): Array<{ rank: Rank; suit: Suit }> | null {
  // Must be multiple of 2 characters
  if (board.length % 2 !== 0 || board.length === 0) {
    return null;
  }

  const cards: Array<{ rank: Rank; suit: Suit }> = [];
  const seenCards = new Set<string>();

  for (let i = 0; i < board.length; i += 2) {
    const cardStr = board.slice(i, i + 2);
    const parsed = parseCard(cardStr);

    if (!parsed) {
      return null;
    }

    // Check for duplicates on the board
    if (seenCards.has(cardStr)) {
      return null;
    }
    seenCards.add(cardStr);

    cards.push(parsed);
  }

  return cards;
}

/**
 * Validate flop board (exactly 3 cards)
 * @param board - Board notation for flop (e.g., "KsQh7d")
 * @returns true if valid flop
 */
export function isValidFlop(board: string): boolean {
  if (board.length !== 6) {
    return false;
  }
  return parseBoard(board) !== null;
}

/**
 * Validate turn or river card (exactly 1 card)
 * @param card - Single card notation (e.g., "4c")
 * @returns true if valid single card
 */
export function isValidTurnOrRiver(card: string): boolean {
  return isValidCard(card);
}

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
 * @param card - Card notation (e.g., "As")
 * @returns Formatted string with suit symbol (e.g., "A♠")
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
 * @param holeCards - Hole cards notation (e.g., "AcKs")
 * @returns Formatted string (e.g., "A♣K♠")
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
