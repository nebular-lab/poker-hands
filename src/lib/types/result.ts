/**
 * Result type for handling success/error states in Server Actions
 * Inspired by Rust's Result type - provides type-safe error handling
 */

export type Result<T, E = Error> =
  | { success: true; data: T }
  | { success: false; error: E };

/**
 * Create a success result
 */
export function ok<T>(data: T): Result<T, never> {
  return { success: true, data };
}

/**
 * Create an error result
 */
export function err<E>(error: E): Result<never, E> {
  return { success: false, error };
}

/**
 * Standard error codes for Server Actions
 */
export type ErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "CONFLICT"
  | "INTERNAL_ERROR";

/**
 * Application error with code and message
 */
export interface AppError {
  code: ErrorCode;
  message: string;
  details?: Record<string, string>;
}

/**
 * Result type with AppError
 */
export type ActionResult<T> = Result<T, AppError>;

/**
 * Create an application error
 */
export function appError(
  code: ErrorCode,
  message: string,
  details?: Record<string, string>,
): AppError {
  return { code, message, details };
}
