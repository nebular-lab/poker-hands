import type { User } from "@supabase/supabase-js";
import { vi } from "vitest";

/**
 * Mock auth user data
 */
let mockAuthUser: User | null = null;

/**
 * Set the mock auth user for tests
 */
export function setMockAuthUser(user: User | null): void {
  mockAuthUser = user;
}

/**
 * Generate a valid UUID v4 for testing
 */
export function generateTestUUID(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Create a mock Supabase auth user
 */
export function createMockAuthUser(overrides?: Partial<User>): User {
  return {
    id: overrides?.id || generateTestUUID(),
    aud: "authenticated",
    role: "authenticated",
    email: "test@example.com",
    email_confirmed_at: new Date().toISOString(),
    phone: "",
    confirmed_at: new Date().toISOString(),
    last_sign_in_at: new Date().toISOString(),
    app_metadata: {
      provider: "google",
      providers: ["google"],
    },
    user_metadata: {
      full_name: "Test User",
      avatar_url: "https://example.com/avatar.png",
    },
    identities: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    is_anonymous: false,
    ...overrides,
  };
}

/**
 * Get the current mock auth user
 */
export function getMockAuthUser(): User | null {
  return mockAuthUser;
}

/**
 * Reset mock auth user to null
 */
export function resetMockAuthUser(): void {
  mockAuthUser = null;
}

/**
 * Setup Supabase mocks for testing
 */
export function setupSupabaseMocks(): void {
  vi.mock("@/lib/supabase/server", () => ({
    createClient: vi.fn(),
    getAuthUser: vi.fn(() => getMockAuthUser()),
  }));
}
