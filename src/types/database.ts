/**
 * Poker-related types derived from database schema
 */

/**
 * Position number (0-9)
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
export type Position = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/**
 * Position name mapping
 * Based on data-model.md specification
 */
export const POSITION_NAMES = {
  0: "BTN",
  1: "CO",
  2: "HJ",
  3: "LJ",
  4: "MP",
  5: "UTG+2",
  6: "UTG+1",
  7: "UTG",
  8: "BB",
  9: "SB",
} as const;

export type PositionName = (typeof POSITION_NAMES)[Position];

/**
 * Player count (2-10 players)
 */
export type PlayerCount = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

/**
 * Valid positions based on player count (2-10 players)
 * Array is in preflop action order (UTG acts first, then proceeds clockwise)
 * Based on data-model.md specification
 */
export const VALID_POSITIONS_BY_PLAYER_COUNT: Record<PlayerCount, Position[]> =
  {
    2: [9, 8], // Heads-up: SB, BB (no BTN)
    3: [0, 9, 8], // 3-handed: BTN, SB, BB
    4: [1, 0, 9, 8], // 4-handed: CO, BTN, SB, BB
    5: [2, 1, 0, 9, 8], // 5-handed: HJ, CO, BTN, SB, BB
    6: [7, 2, 1, 0, 9, 8], // 6-max: UTG, HJ, CO, BTN, SB, BB
    7: [7, 3, 2, 1, 0, 9, 8], // 7-handed: UTG, LJ, HJ, CO, BTN, SB, BB
    8: [7, 4, 3, 2, 1, 0, 9, 8], // 8-handed: UTG, MP, LJ, HJ, CO, BTN, SB, BB
    9: [7, 6, 4, 3, 2, 1, 0, 9, 8], // 9-max: UTG, UTG+1, MP, LJ, HJ, CO, BTN, SB, BB
    10: [7, 6, 5, 4, 3, 2, 1, 0, 9, 8], // Full ring: UTG, UTG+1, UTG+2, MP, LJ, HJ, CO, BTN, SB, BB
  };

/**
 * Visibility options for hands
 */
export type Visibility = "private" | "public";

/**
 * Street types in poker
 */
export type StreetType = "preflop" | "flop" | "turn" | "river";

export const STREET_ORDER: StreetType[] = ["preflop", "flop", "turn", "river"];

/**
 * Action types for street actions
 */
export type ActionType = "fold" | "check" | "call" | "bet" | "raise" | "allin";

/**
 * Actions that require an amount
 */
export const ACTIONS_WITH_AMOUNT: ActionType[] = [
  "call",
  "bet",
  "raise",
  "allin",
];

/**
 * Actions without an amount
 */
export const ACTIONS_WITHOUT_AMOUNT: ActionType[] = ["fold", "check"];

/**
 * Unit for chip/money values
 */
export type Unit = "dollar" | "yen" | "euro" | "point";

export const UNIT_SYMBOLS: Record<Unit, string> = {
  dollar: "$",
  yen: "¥",
  euro: "€",
  point: "pt",
};

/**
 * Card suit
 */
export type Suit = "s" | "h" | "d" | "c";

export const SUIT_NAMES: Record<Suit, string> = {
  s: "Spades",
  h: "Hearts",
  d: "Diamonds",
  c: "Clubs",
};

export const SUIT_SYMBOLS: Record<Suit, string> = {
  s: "♠",
  h: "♥",
  d: "♦",
  c: "♣",
};

/**
 * Card rank
 */
export type Rank =
  | "A"
  | "K"
  | "Q"
  | "J"
  | "T"
  | "9"
  | "8"
  | "7"
  | "6"
  | "5"
  | "4"
  | "3"
  | "2";

export const RANKS: Rank[] = [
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
];

export const SUITS: Suit[] = ["s", "h", "d", "c"];

/**
 * Card representation (e.g., "As", "Kh", "Qd", "Jc")
 */
export type Card = `${Rank}${Suit}`;

/**
 * User ID constraints
 */
export const USER_ID_MIN_LENGTH = 3;
export const USER_ID_MAX_LENGTH = 20;
export const USER_ID_PATTERN = /^[a-zA-Z0-9_]+$/;

/**
 * Display name constraints
 */
export const DISPLAY_NAME_MIN_LENGTH = 1;
export const DISPLAY_NAME_MAX_LENGTH = 80;

/**
 * Comment constraints
 */
export const COMMENT_MAX_LENGTH = 10000;

/**
 * Pagination defaults
 */
export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 100;
