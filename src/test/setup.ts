import { config } from "dotenv";
import { afterEach, beforeAll, vi } from "vitest";

// Load .env.test for test environment
config({ path: ".env.test" });

// Mock Next.js cookies - must be before any imports that use it
vi.mock("next/headers", () => ({
  cookies: vi.fn(() => ({
    getAll: vi.fn(() => []),
    set: vi.fn(),
  })),
}));

// Mock Supabase client
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

// Mock getAuthUser - uses dynamic import to get mock value
vi.mock("@/lib/auth/get-auth-user", () => ({
  getAuthUser: vi.fn(async () => {
    const { getMockAuthUser } = await import("./mocks/supabase");
    return getMockAuthUser();
  }),
}));

// Mock the database module to use test database
vi.mock("@/server/db", async () => {
  const { testDb } = await import("./db");
  return { db: testDb };
});

// Setup test database before all tests
beforeAll(async () => {
  const { setupTestDatabase } = await import("./db");
  await setupTestDatabase();
});

// Cleanup after each test
afterEach(async () => {
  const { cleanupTestDatabase } = await import("./db");
  const { resetMockAuthUser } = await import("./mocks/supabase");
  await cleanupTestDatabase();
  resetMockAuthUser();
  vi.clearAllMocks();
});
