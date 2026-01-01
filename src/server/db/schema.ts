import { relations, sql } from "drizzle-orm";
import {
  check,
  index,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// ============================================================================
// Users
// Note: auth.users への外部キー制約は設けない（トリガーで連携）
// ============================================================================
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey(),
    userId: varchar("user_id", { length: 20 }).unique(), // NULLは未登録/登録中断状態
    displayName: varchar("display_name", { length: 80 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("idx_users_user_id").on(table.userId)],
);

export const usersRelations = relations(users, ({ many }) => ({
  hands: many(hands),
  comments: many(comments),
  following: many(follows, { relationName: "follower" }),
  followers: many(follows, { relationName: "following" }),
}));

// ============================================================================
// Follows
// ============================================================================
export const follows = pgTable(
  "follows",
  {
    followerId: uuid("follower_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    followingId: uuid("following_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.followerId, table.followingId] }),
    check("no_self_follow", sql`${table.followerId} != ${table.followingId}`),
    index("idx_follows_follower").on(table.followerId),
    index("idx_follows_following").on(table.followingId),
  ],
);

export const followsRelations = relations(follows, ({ one }) => ({
  follower: one(users, {
    fields: [follows.followerId],
    references: [users.id],
    relationName: "follower",
  }),
  following: one(users, {
    fields: [follows.followingId],
    references: [users.id],
    relationName: "following",
  }),
}));

// ============================================================================
// Hands
// ============================================================================
export const hands = pgTable(
  "hands",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    visibility: varchar("visibility", { length: 10 })
      .notNull()
      .default("private"),
    smallBlind: numeric("small_blind", { precision: 10, scale: 2 }),
    bigBlind: numeric("big_blind", { precision: 10, scale: 2 }),
    ante: numeric("ante", { precision: 10, scale: 2 }),
    unit: varchar("unit", { length: 10 }),
    playerCount: smallint("player_count"),
    heroPosition: smallint("hero_position"), // 0-9
    body: text("body"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_hands_author").on(table.authorId),
    index("idx_hands_visibility_created").on(table.visibility, table.createdAt),
    index("idx_hands_author_created").on(table.authorId, table.createdAt),
  ],
);

export const handsRelations = relations(hands, ({ one, many }) => ({
  author: one(users, {
    fields: [hands.authorId],
    references: [users.id],
  }),
  players: many(players),
  streets: many(streets),
  comments: many(comments),
}));

// ============================================================================
// Players
// ============================================================================
export const players = pgTable(
  "players",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    handId: uuid("hand_id")
      .notNull()
      .references(() => hands.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(), // 0=BTN, 1=CO, ..., 7=UTG, 8=BB, 9=SB
    hand: varchar("hand", { length: 4 }), // "AcKs" (NULL if unknown)
    initialStack: numeric("initial_stack", { precision: 10, scale: 2 }),
  },
  (table) => [
    unique("players_hand_position_unique").on(table.handId, table.position),
    index("idx_players_hand").on(table.handId),
  ],
);

export const playersRelations = relations(players, ({ one }) => ({
  handRecord: one(hands, {
    fields: [players.handId],
    references: [hands.id],
  }),
}));

// ============================================================================
// Streets
// ============================================================================
export const streets = pgTable(
  "streets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    handId: uuid("hand_id")
      .notNull()
      .references(() => hands.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 10 }).notNull(), // 'preflop', 'flop', 'turn', 'river'
    board: varchar("board", { length: 8 }), // "KsQh7d" (flop), "4c" (turn), "Jh" (river)
  },
  (table) => [
    unique("streets_hand_type_unique").on(table.handId, table.type),
    index("idx_streets_hand_type").on(table.handId, table.type),
  ],
);

export const streetsRelations = relations(streets, ({ one, many }) => ({
  handRecord: one(hands, {
    fields: [streets.handId],
    references: [hands.id],
  }),
  actions: many(streetActions),
}));

// ============================================================================
// Street Actions
// ============================================================================
export const streetActions = pgTable(
  "street_actions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    streetId: uuid("street_id")
      .notNull()
      .references(() => streets.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(), // 0-9
    action: varchar("action", { length: 10 }).notNull(), // 'fold', 'check', 'call', 'bet', 'raise', 'allin'
    amount: numeric("amount", { precision: 10, scale: 2 }), // NULL for fold/check
    sortOrder: smallint("sort_order").notNull(),
  },
  (table) => [
    check(
      "valid_amount",
      sql`
				(${table.action} IN ('fold', 'check') AND ${table.amount} IS NULL) OR
				(${table.action} IN ('call', 'bet', 'raise', 'allin') AND ${table.amount} IS NOT NULL)
			`,
    ),
    index("idx_street_actions_street_order").on(
      table.streetId,
      table.sortOrder,
    ),
  ],
);

export const streetActionsRelations = relations(streetActions, ({ one }) => ({
  street: one(streets, {
    fields: [streetActions.streetId],
    references: [streets.id],
  }),
}));

// ============================================================================
// Comments
// ============================================================================
export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    handId: uuid("hand_id")
      .notNull()
      .references(() => hands.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    content: text("content").notNull(), // 最大10,000文字
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_comments_hand_created").on(table.handId, table.createdAt),
    index("idx_comments_author").on(table.authorId),
  ],
);

export const commentsRelations = relations(comments, ({ one }) => ({
  handRecord: one(hands, {
    fields: [comments.handId],
    references: [hands.id],
  }),
  author: one(users, {
    fields: [comments.authorId],
    references: [users.id],
  }),
}));
