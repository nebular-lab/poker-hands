/**
 * Pot calculation utilities for poker hands
 *
 * Pot calculation rules:
 * - Initial pot = SB + BB + (ante * playerCount)
 * - Each action adds to the pot based on action type
 */

import { z } from "zod";
import type { ActionType } from "@/types/database";
import { ActionTypeSchema, actionRequiresAmount } from "./actions";

// ============================================================================
// Zod Schemas
// ============================================================================

/**
 * Schema for game settings
 */
export const GameSettingsSchema = z.object({
  smallBlind: z.number().positive(),
  bigBlind: z.number().positive(),
  ante: z.number().positive().nullable().optional(),
  playerCount: z.number().int().min(2).max(10),
});

/**
 * Schema for street action
 */
export const StreetActionSchema = z.object({
  action: ActionTypeSchema,
  amount: z.number().positive().nullable().optional(),
});

// ============================================================================
// Types (inferred from Zod schemas)
// ============================================================================

/**
 * Game settings for pot calculation
 */
export interface GameSettings {
  smallBlind: number;
  bigBlind: number;
  ante?: number | null;
  playerCount: number;
}

/**
 * Street action for pot calculation
 */
export interface StreetAction {
  action: ActionType;
  amount?: number | null;
}

// ============================================================================
// Calculation Functions
// ============================================================================

/**
 * Calculate the initial pot (before any action on preflop)
 * Initial pot = SB + BB + (ante * playerCount)
 *
 * @param settings - Game settings
 * @returns Initial pot size
 */
export function calculateInitialPot(settings: GameSettings): number {
  const { smallBlind, bigBlind, ante, playerCount } = settings;

  let pot = smallBlind + bigBlind;

  if (ante && ante > 0) {
    pot += ante * playerCount;
  }

  return pot;
}

/**
 * Calculate the pot size after a series of actions
 *
 * @param initialPot - Starting pot size
 * @param actions - Array of actions with their amounts
 * @returns Final pot size
 */
export function calculatePotAfterActions(
  initialPot: number,
  actions: StreetAction[],
): number {
  let pot = initialPot;

  for (const action of actions) {
    if (actionRequiresAmount(action.action) && action.amount) {
      pot += action.amount;
    }
  }

  return pot;
}

/**
 * Calculate pot with game settings and all actions
 *
 * @param settings - Game settings (SB, BB, ante, playerCount)
 * @param allActions - All actions from all streets
 * @returns Total pot size
 */
export function calculateTotalPot(
  settings: GameSettings,
  allActions: StreetAction[],
): number {
  const initialPot = calculateInitialPot(settings);
  return calculatePotAfterActions(initialPot, allActions);
}

/**
 * Calculate pot odds
 * Pot odds = call amount / (pot + call amount)
 *
 * @param pot - Current pot size
 * @param callAmount - Amount to call
 * @returns Pot odds as a percentage (0-100)
 */
export function calculatePotOdds(pot: number, callAmount: number): number {
  if (callAmount <= 0) {
    return 0;
  }
  return (callAmount / (pot + callAmount)) * 100;
}

/**
 * Calculate stack-to-pot ratio (SPR)
 * SPR = effective stack / pot
 *
 * @param effectiveStack - Smaller of the two stacks in heads-up
 * @param pot - Current pot size
 * @returns SPR value
 */
export function calculateSPR(effectiveStack: number, pot: number): number {
  if (pot <= 0) {
    return Number.POSITIVE_INFINITY;
  }
  return effectiveStack / pot;
}

/**
 * Format pot size for display
 *
 * @param pot - Pot amount
 * @param unit - Unit string (e.g., "BB", "$")
 * @returns Formatted pot string
 */
export function formatPot(pot: number, unit?: string): string {
  const formattedAmount = Number.isInteger(pot)
    ? pot.toString()
    : pot.toFixed(2).replace(/\.?0+$/, "");

  if (unit) {
    return `${formattedAmount} ${unit}`;
  }
  return formattedAmount;
}

/**
 * Calculate bet sizing relative to pot
 *
 * @param betAmount - Bet amount
 * @param pot - Current pot size
 * @returns Bet size as percentage of pot
 */
export function calculateBetSizePercentage(
  betAmount: number,
  pot: number,
): number {
  if (pot <= 0) {
    return 0;
  }
  return (betAmount / pot) * 100;
}

/**
 * Common bet sizing options as fractions of pot
 */
export const COMMON_BET_SIZES = {
  quarterPot: 0.25,
  thirdPot: 0.33,
  halfPot: 0.5,
  twoThirdsPot: 0.67,
  threeFourthsPot: 0.75,
  fullPot: 1.0,
  overbet: 1.5,
} as const;

/**
 * Calculate bet amount for a given pot percentage
 *
 * @param pot - Current pot size
 * @param percentage - Bet size as fraction of pot (e.g., 0.5 for half pot)
 * @returns Bet amount
 */
export function calculateBetFromPercentage(
  pot: number,
  percentage: number,
): number {
  return pot * percentage;
}
