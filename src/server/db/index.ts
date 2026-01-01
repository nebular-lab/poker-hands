import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/env";
import * as schema from "./schema";

const connectionString = env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

// Connection pooling用の設定（Supabase Transaction mode）
const client = postgres(connectionString, {
  prepare: false, // Transaction mode では prepared statements を無効化
});

export const db = drizzle(client, { schema });
