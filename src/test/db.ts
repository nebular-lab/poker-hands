import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/server/db/schema";

// Test database connection
// Uses DATABASE_URL from environment, or defaults to test port (54332)
const connectionString =
  process.env.DATABASE_URL ||
  `postgresql://postgres:postgres@127.0.0.1:${process.env.SUPABASE_DB_PORT || 54332}/postgres`;

const testClient = postgres(connectionString, {
  prepare: false,
  max: 1,
});

export const testDb = drizzle(testClient, { schema });

/**
 * Check if test database is available
 */
export async function isTestDatabaseAvailable(): Promise<boolean> {
  try {
    await testClient`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

/**
 * Setup test database
 */
export async function setupTestDatabase(): Promise<void> {
  const isAvailable = await isTestDatabaseAvailable();
  if (!isAvailable) {
    console.warn(
      "\n⚠️  Test database is not available. Run `pnpm supabase:test:start` first.\n",
    );
  }
}

/**
 * Cleanup all test data from database
 */
export async function cleanupTestDatabase(): Promise<void> {
  // Delete in reverse order of dependencies
  await testDb.delete(schema.streetActions);
  await testDb.delete(schema.streets);
  await testDb.delete(schema.players);
  await testDb.delete(schema.comments);
  await testDb.delete(schema.hands);
  await testDb.delete(schema.follows);
  await testDb.delete(schema.users);
}

/**
 * Create a test user in the database
 */
export async function createTestUser(data: {
  id: string;
  userId?: string | null;
  displayName?: string;
}): Promise<typeof schema.users.$inferSelect> {
  const [user] = await testDb
    .insert(schema.users)
    .values({
      id: data.id,
      userId: data.userId ?? null,
      displayName: data.displayName ?? "Test User",
    })
    .returning();

  if (!user) {
    throw new Error("Failed to create test user");
  }

  return user;
}

/**
 * Create a test hand in the database
 */
export async function createTestHand(data: {
  id?: string;
  authorId: string;
  visibility?: "private" | "public";
}): Promise<typeof schema.hands.$inferSelect> {
  const [hand] = await testDb
    .insert(schema.hands)
    .values({
      id: data.id,
      authorId: data.authorId,
      visibility: data.visibility ?? "private",
    })
    .returning();

  if (!hand) {
    throw new Error("Failed to create test hand");
  }

  return hand;
}

/**
 * Close test database connection
 */
export async function closeTestDatabase(): Promise<void> {
  await testClient.end();
}
