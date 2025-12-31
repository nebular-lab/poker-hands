# Data Model: ポーカーハンドレビュー共有サイト

**Date**: 2025-12-31
**Feature Branch**: `001-poker-hand-review`
**Database**: Supabase (PostgreSQL)
**Auth**: Supabase Auth (セッション管理含む)
**ORM**: Drizzle ORM

## Position Number Mapping

ポジションは数字で管理。BB(8)とSB(9)は固定値、他はプレイヤー数に応じて使用有無が変動。

| Number | Name | 2人 | 3人 | 4人 | 5人 | 6人 | 7人 | 8人 | 9人 | 10人 |
|--------|------|-----|-----|-----|-----|-----|-----|-----|-----|------|
| 0 | BTN | - | BTN | BTN | BTN | BTN | BTN | BTN | BTN | BTN |
| 1 | CO | - | - | CO | CO | CO | CO | CO | CO | CO |
| 2 | HJ | - | - | - | HJ | HJ | HJ | HJ | HJ | HJ |
| 3 | LJ | - | - | - | - | - | LJ | LJ | LJ | LJ |
| 4 | MP | - | - | - | - | - | - | MP | MP | MP |
| 5 | UTG+2 | - | - | - | - | - | - | - | - | UTG+2 |
| 6 | UTG+1 | - | - | - | - | - | - | - | UTG+1 | UTG+1 |
| 7 | UTG | - | - | - | - | UTG | UTG | UTG | UTG | UTG |
| 8 | BB | BB | BB | BB | BB | BB | BB | BB | BB | BB |
| 9 | SB | SB | SB | SB | SB | SB | SB | SB | SB | SB |

**Notes:**
- 2人（ヘッズアップ）: SBとBBのみ（BTNなし）
- BB(8)とSB(9)は全プレイヤー数で固定

**ポジション構成（プレイヤー数別・アクション順）:**
- 2人: SB → BB
- 3人: BTN → SB → BB
- 4人: CO → BTN → SB → BB
- 5人: HJ → CO → BTN → SB → BB
- 6人: UTG → HJ → CO → BTN → SB → BB
- 7人: UTG → LJ → HJ → CO → BTN → SB → BB
- 8人: UTG → MP → LJ → HJ → CO → BTN → SB → BB
- 9人: UTG → UTG+1 → MP → LJ → HJ → CO → BTN → SB → BB
- 10人: UTG → UTG+1 → UTG+2 → MP → LJ → HJ → CO → BTN → SB → BB

**ポジション番号の定義（固定）:**
- BTN (0): ボタン（ディーラー）
- CO (1): カットオフ（4人以上）
- HJ (2): ハイジャック（5人以上）
- LJ (3): ロージャック（7人以上）
- MP (4): ミドルポジション（8人以上）
- UTG+2 (5): アンダーザガン+2（10人のみ）
- UTG+1 (6): アンダーザガン+1（9人以上）
- UTG (7): アンダーザガン（6人以上）
- BB (8): ビッグブラインド（固定）
- SB (9): スモールブラインド（固定）

**表示名の計算ロジック:**
```typescript
/** ポジション番号 → ポジション名 */
const POSITION_NAMES: Record<number, string> = {
  0: 'BTN',
  1: 'CO',
  2: 'HJ',
  3: 'LJ',
  4: 'MP',
  5: 'UTG+2',
  6: 'UTG+1',
  7: 'UTG',
  8: 'BB',
  9: 'SB',
};

/** プレイヤー数ごとの有効なポジション番号（アクション順） */
const VALID_POSITIONS_BY_PLAYER_COUNT: Record<number, number[]> = {
  2: [9, 8],           // SB, BB
  3: [0, 9, 8],        // BTN, SB, BB
  4: [1, 0, 9, 8],     // CO, BTN, SB, BB
  5: [2, 1, 0, 9, 8],  // HJ, CO, BTN, SB, BB
  6: [7, 2, 1, 0, 9, 8],        // UTG, HJ, CO, BTN, SB, BB
  7: [7, 3, 2, 1, 0, 9, 8],     // UTG, LJ, HJ, CO, BTN, SB, BB
  8: [7, 4, 3, 2, 1, 0, 9, 8],  // UTG, MP, LJ, HJ, CO, BTN, SB, BB
  9: [7, 6, 4, 3, 2, 1, 0, 9, 8],     // UTG, UTG+1, MP, LJ, HJ, CO, BTN, SB, BB
  10: [7, 6, 5, 4, 3, 2, 1, 0, 9, 8], // UTG, UTG+1, UTG+2, MP, LJ, HJ, CO, BTN, SB, BB
};

function getPositionName(position: number): string | null {
  return POSITION_NAMES[position] ?? null;
}

function getValidPositions(playerCount: number): number[] {
  return VALID_POSITIONS_BY_PLAYER_COUNT[playerCount] ?? [];
}

function isValidPosition(position: number, playerCount: number): boolean {
  return getValidPositions(playerCount).includes(position);
}
```

**Server Actions でのバリデーション例:**
```typescript
// src/app/actions/hands.ts
'use server';

import { z } from 'zod';
import { UpdateHandSchema } from '@/specs/contracts/api';
import { getAuthUser } from '@/lib/supabase/server';
import { isValidPosition } from '@/lib/poker/positions';

export async function updateHand(input: z.infer<typeof UpdateHandSchema>) {
  const data = UpdateHandSchema.parse(input);
  const user = await getAuthUser();
  // ... 認証・認可チェック ...

  // プレイヤー数別ポジション検証
  if (data.gameSettings?.playerCount && data.heroPosition != null) {
    if (!isValidPosition(data.heroPosition, data.gameSettings.playerCount)) {
      throw new Error('VALIDATION_ERROR: Invalid position for player count');
    }
  }

  // streets 内のアクションポジションも検証
  if (data.streets && data.gameSettings?.playerCount) {
    for (const street of data.streets) {
      for (const action of street.actions) {
        if (!isValidPosition(action.position, data.gameSettings.playerCount)) {
          throw new Error('VALIDATION_ERROR: Invalid action position');
        }
      }
    }
  }

  // ... DB更新 ...
}
```

## Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  auth.users 作成時に public.users を自動作成するトリガーを使用              │
│  (handle_new_user 関数 → on_auth_user_created トリガー)                     │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│  public.users   │       │      Hand       │       │    Comment      │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK, UUID)   │──┐    │ id (PK)         │──┬───>│ id (PK)         │
│ userId          │  │    │ authorId (FK)   │──┘    │ handId (FK)     │
│ displayName     │  │    │ visibility      │       │ authorId (FK)   │
│ createdAt       │  │    │ gameSettings    │       │ content         │
│ updatedAt       │  └───>│ playerCount     │       │ createdAt       │
└─────────────────┘       │ heroPosition    │       │ updatedAt       │
       │                  │ body (JSON)     │       └─────────────────┘
       │                  │ createdAt       │
       │                  │ updatedAt       │
       │                  └────────┬────────┘
       │                           │
       │                  ┌────────┴────────┐
       │                  │                 │
       │          ┌───────▼───────┐ ┌───────▼───────┐
       │          │    Player     │ │    Street     │
       │          ├───────────────┤ ├───────────────┤
       │          │ id (PK)       │ │ id (PK)       │
       │          │ handId (FK)   │ │ handId (FK)   │
       │          │ position (num)│ │ type          │
       │          │ hand          │ │ board         │
       │          │ initialStack  │ │ sortOrder     │
       │          └───────────────┘ └───────┬───────┘
       │                                   │
       │                           ┌───────▼───────┐
       │                           │ StreetAction  │
       │                           ├───────────────┤
       │                           │ id (PK)       │
       │                           │ streetId (FK) │
       │                           │ position (num)│
       │                           │ action        │
       │                           │ amount        │
       │                           │ sortOrder     │
       │                           └───────────────┘
       ▼
┌─────────────────┐
│     Follow      │
├─────────────────┤
│ followerId (FK) │
│ followingId(FK) │
│ createdAt       │
└─────────────────┘

Note: UserSettings はローカルストレージに保存（DBテーブル不要）
```

## Tables

### 1. users

ユーザーアカウント情報（auth.users 作成時にトリガーで自動作成）

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Supabase Auth ユーザーID（auth.users.id と同じ値） |
| user_id | VARCHAR(20) | UNIQUE | ユーザーID（3-20文字、英数字とアンダースコア。NULLは未登録/登録中断状態） |
| display_name | VARCHAR(80) | NOT NULL | 表示名（1-20文字、絵文字可、UTF-8で最大80バイト） |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 作成日時 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 更新日時 |

**Indexes**:
- `idx_users_user_id` ON `user_id`

**Validation Rules**:
- `user_id`: `/^[a-zA-Z0-9_]{3,20}$/` または NULL（未登録/登録中断状態）。空文字は不可
- `display_name`: 1-20文字（Unicode grapheme clusters）または空文字（未登録状態）

**Note**: `google_id` は不要。Supabase Auth の `auth.identities` テーブルで OAuth プロバイダー情報を管理。`auth.users` への外部キー制約は設けない。`auth.users` 作成時にトリガーで `public.users` を自動作成する。

---

### 2. follows

フォロー関係

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| follower_id | UUID | NOT NULL, FK(users.id) ON DELETE CASCADE | フォローする側のユーザー |
| following_id | UUID | NOT NULL, FK(users.id) ON DELETE CASCADE | フォローされる側のユーザー |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | フォロー日時 |

**Primary Key**: (follower_id, following_id)

**Indexes**:
- `idx_follows_follower` ON `follower_id`
- `idx_follows_following` ON `following_id`

**Constraints**:
- `follower_id != following_id`（自分自身はフォロー不可）

---

### 3. hands

ハンドレビュー投稿

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | 投稿ID |
| author_id | UUID | NOT NULL, FK(users.id) ON DELETE CASCADE | 投稿者 |
| visibility | VARCHAR(10) | NOT NULL, DEFAULT 'private' | 'private' or 'public' |
| small_blind | NUMERIC(10,2) | NULL | スモールブラインド額 |
| big_blind | NUMERIC(10,2) | NULL | ビッグブラインド額 |
| ante | NUMERIC(10,2) | NULL | アンティ額 |
| unit | VARCHAR(10) | NULL | 'bb' or 'chips' |
| player_count | SMALLINT | NULL | プレイヤー数（2-10） |
| hero_position | SMALLINT | NULL | ヒーローのポジション番号（0-9） |
| body | TEXT | NULL | 本文（TipTap JSON、最大50,000文字） |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 作成日時 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 更新日時 |

**Indexes**:
- `idx_hands_author` ON `author_id`
- `idx_hands_visibility_created` ON `visibility, created_at DESC`
- `idx_hands_author_created` ON `author_id, created_at DESC`

**Validation Rules**:
- `visibility`: 'private' | 'public'
- `unit`: 'bb' | 'chips' | NULL
- `player_count`: 2-10 | NULL
- `hero_position`: 0-9 | NULL（BTN=0, CO=1, ..., UTG=7, BB=8, SB=9）
- `body`: 最大50,000文字（TipTap JSON は HTML より長くなる傾向）

---

### 4. players

各プレイヤーの情報（ハンドと初期スタック）

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | ID |
| hand_id | UUID | NOT NULL, FK(hands.id) ON DELETE CASCADE | 対象のハンドレビュー |
| position | SMALLINT | NOT NULL | ポジション番号（0-9） |
| hand | VARCHAR(4) | NULL | ハンド（例: "AcKs"）、不明な場合はNULL |
| initial_stack | NUMERIC(10,2) | NULL | 初期スタック |

**Indexes**:
- `idx_players_hand` ON `hand_id`

**Unique Constraint**:
- (hand_id, position) - 同じレビュー内で同じポジションは1つまで

**Validation Rules**:
- `position`: 0-9（BTN=0, CO=1, HJ=2, ..., UTG=7, BB=8, SB=9）
- `hand`: `/^[2-9TJQKA][cdhs][2-9TJQKA][cdhs]$/` | NULL
- `initial_stack`: 正の数 | NULL

---

### 5. streets

ストリート情報

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | ID |
| hand_id | UUID | NOT NULL, FK(hands.id) ON DELETE CASCADE | 対象のハンドレビュー |
| type | VARCHAR(10) | NOT NULL | 'preflop', 'flop', 'turn', 'river' |
| board | VARCHAR(8) | NULL | ボード（Flop: "KsQh7d", Turn: "4c", River: "Jh"） |

**Indexes**:
- `idx_streets_hand_type` ON `hand_id, type`

**Unique Constraint**:
- (hand_id, type) - 同じレビュー内で同じストリートは1つまで

**Validation Rules**:
- `type`: 'preflop' | 'flop' | 'turn' | 'river'
- `board`: NULL (preflop) or カード表記（flop=6文字、turn=2文字、river=2文字）

**Note**: 表示順は `type` から計算（preflop=0, flop=1, turn=2, river=3）

---

### 6. street_actions

ストリート内のアクション

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | ID |
| street_id | UUID | NOT NULL, FK(streets.id) ON DELETE CASCADE | 対象のストリート |
| position | SMALLINT | NOT NULL | アクションしたポジション番号（0-9） |
| action | VARCHAR(10) | NOT NULL | アクション種別 |
| amount | NUMERIC(10,2) | NULL | 金額（fold/check は NULL、他は必須） |
| sort_order | SMALLINT | NOT NULL | アクション順序 |

**Indexes**:
- `idx_street_actions_street_order` ON `street_id, sort_order`

**Validation Rules**:
- `position`: 0-9
- `action`: 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'allin'
- `amount`: fold/check の場合は NULL、call/bet/raise/allin の場合は NOT NULL

**Check Constraint**:
```sql
CHECK (
  (action IN ('fold', 'check') AND amount IS NULL) OR
  (action IN ('call', 'bet', 'raise', 'allin') AND amount IS NOT NULL)
)
```

---

### 7. comments

ハンドレビューへのコメント

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | コメントID |
| hand_id | UUID | NOT NULL, FK(hands.id) ON DELETE CASCADE | 対象のハンドレビュー |
| author_id | UUID | NOT NULL, FK(users.id) ON DELETE CASCADE | コメント投稿者 |
| content | TEXT | NOT NULL | コメント本文（最大10,000文字） |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 作成日時 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 更新日時 |

**Indexes**:
- `idx_comments_post_created` ON `hand_id, created_at ASC`
- `idx_comments_author` ON `author_id`

**Validation Rules**:
- `content`: 1-10,000文字

---

### 8. user_settings (ローカルストレージ)

ユーザーのデフォルト設定はローカルストレージに保存。DBテーブルは不要。

```typescript
// localStorage キー: "poker-hands-user-settings"
type UserSettings = {
  defaultSB: number | null;
  defaultBB: number | null;
  defaultAnte: number | null;
  defaultUnit: "bb" | "chips" | null;
};
```

---

## Session Management

セッション管理は **Supabase Auth** が自動的に行う。

- JWT + Refresh Token による認証
- Cookie: `sb-<project-ref>-auth-token`
- セッション有効期間: 30日（アクティビティで自動延長）
- `@supabase/ssr` を使用してサーバーサイドでセッション検証

**Note**: 独自の sessions テーブルや KV ストレージは不要。

---

## State Transitions

### Hand Visibility

```
┌───────────┐     save with      ┌───────────┐
│  private  │ ──────────────────>│  public   │
│ (default) │  visibility=public │           │
└───────────┘                    └───────────┘
      ▲                                │
      │      save with                 │
      └────────────────────────────────┘
             visibility=private
```

### Comment Lifecycle

```
┌───────────┐     delete      ┌───────────┐
│  active   │ ───────────────>│  (削除)   │
│           │                 │ DBから削除│
└───────────┘                 └───────────┘
      │
      │ edit
      ▼
┌───────────┐
│  active   │
│ (updated) │
└───────────┘
```

**Note**: コメント削除は完全削除（ハードデリート）。削除後の復元は不可。

---

## Data Integrity Rules

### Cascade Deletes (User Deletion)

PostgreSQL の `ON DELETE CASCADE` により自動的に削除:

1. `follows` - follower_id または following_id が一致するレコード
2. `hands` - author_id が一致するレコード
3. `players` - hand_id 経由で削除
4. `streets` - hand_id 経由で削除
5. `street_actions` - street_id 経由で削除
6. `comments` - author_id が一致するレコード

**Note**:
- Supabase Auth の `auth.users` からユーザーを削除すると、`handle_delete_user()` トリガーで `public.users` も削除される
- `user_settings` はローカルストレージに保存のため、ブラウザ側で自動的にクリアされない（必要に応じてクライアントで削除）

### Referential Integrity

PostgreSQL は完全な外部キー制約と CASCADE DELETE をサポート。アプリケーション層での削除ロジックは不要。

---

## Server-side Authorization

DBアクセスはサーバーのみ。RLS は使用せず、Server Functions 内で認可ロジックを実装。

**Note**: `service_role` キーを使用するため RLS はバイパスされる。認可は Server Functions で行う。

### 認可ヘルパー (`src/server/lib/auth.ts`)

```typescript
import { User } from '@supabase/supabase-js';

// エラー型
export class AuthError extends Error {
  constructor(public code: 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND') {
    super(code);
    this.name = 'AuthError';
  }
}

// 認証必須
export function requireAuth(user: User | null): asserts user is User {
  if (!user) {
    throw new AuthError('UNAUTHORIZED');
  }
}

// リソース所有者チェック
export function requireOwner(user: User | null, ownerId: string): void {
  requireAuth(user);
  if (user.id !== ownerId) {
    throw new AuthError('FORBIDDEN');
  }
}

// ハンドアクセス権チェック
export type HandWithAuthor = {
  authorId: string;
  visibility: 'private' | 'public';
};

export function canViewHand(user: User | null, hand: HandWithAuthor): boolean {
  if (hand.visibility === 'public') return true;
  if (!user) return false;
  return user.id === hand.authorId;
}

export function requireHandAccess(user: User | null, hand: HandWithAuthor | null): asserts hand is HandWithAuthor {
  if (!hand) {
    throw new AuthError('NOT_FOUND');
  }
  if (!canViewHand(user, hand)) {
    throw new AuthError('NOT_FOUND'); // 非公開は存在しないように見せる
  }
}

export function requireHandOwner(user: User | null, hand: HandWithAuthor | null): void {
  if (!hand) {
    throw new AuthError('NOT_FOUND');
  }
  requireOwner(user, hand.authorId);
}
```

### 認可ルール

| リソース | 操作 | 認可ルール |
|----------|------|-----------|
| users | 閲覧 | 誰でも |
| users | 作成 | 認証済み（自分のみ） |
| users | 更新 | 本人のみ |
| users | 削除 | 本人のみ |
| follows | フォロー中一覧の閲覧 | 本人のみ |
| follows | フォロワー一覧の閲覧 | 誰も閲覧不可（本人も含む） |
| follows | 作成/削除 | 本人のみ |
| hands | 閲覧 | 公開: 誰でも / 非公開: 作者のみ |
| hands | 作成 | 認証済み |
| hands | 更新/削除 | 作者のみ |
| comments | 閲覧 | ハンドにアクセス可能なユーザー |
| comments | 作成 | 認証済み（公開ハンドのみ） |
| comments | 更新/削除 | 投稿者のみ |
| user_settings | 全操作 | 本人のみ |

### Server Actions での使用例

```typescript
// src/app/actions/hands.ts
'use server';

import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/server/db';
import { hands } from '@/server/db/schema';
import { getAuthUser } from '@/lib/supabase/server';
import { requireAuth, requireHandOwner, AuthError } from '@/server/lib/auth';
import { revalidatePath } from 'next/cache';

export async function createHand() {
  const user = await getAuthUser();
  requireAuth(user);

  const [hand] = await db
    .insert(hands)
    .values({ authorId: user.id })
    .returning({ id: hands.id, authorId: hands.authorId });

  return { id: hand.id, authorId: hand.authorId };
}

export async function deleteHand(input: { id: string }) {
  const { id } = z.object({ id: z.string().uuid() }).parse(input);
  const user = await getAuthUser();

  const hand = await db.query.hands.findFirst({
    where: eq(hands.id, id),
  });

  requireHandOwner(user, hand);

  await db.delete(hands).where(eq(hands.id, id));

  // キャッシュ無効化
  revalidatePath(`/u/${user.userId}`);

  return { success: true };
}
```

---

## Drizzle Schema

マイグレーションは Drizzle ORM のスキーマ定義から生成。RLS は使用しない（service_role でアクセス）。

**Note**: `auth.users` への外部キー制約は設けない。代わりにトリガーで `public.users` の作成・削除を管理する。

```typescript
// src/server/db/schema.ts
import {
  pgTable,
  uuid,
  varchar,
  text,
  smallint,
  numeric,
  timestamp,
  primaryKey,
  unique,
  check,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// Users
// Note: auth.users への外部キー制約は設けない（トリガーで連携）
export const users = pgTable('users', {
  id: uuid('id').primaryKey(),
  userId: varchar('user_id', { length: 20 }).unique(), // NULLは未登録/登録中断状態
  displayName: varchar('display_name', { length: 80 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Follows
export const follows = pgTable('follows', {
  followerId: uuid('follower_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  followingId: uuid('following_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  primaryKey({ columns: [table.followerId, table.followingId] }),
  check('no_self_follow', sql`${table.followerId} != ${table.followingId}`),
]);

// Hands
export const hands = pgTable('hands', {
  id: uuid('id').primaryKey().defaultRandom(),
  authorId: uuid('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  visibility: varchar('visibility', { length: 10 }).notNull().default('private'),
  smallBlind: numeric('small_blind', { precision: 10, scale: 2 }),
  bigBlind: numeric('big_blind', { precision: 10, scale: 2 }),
  ante: numeric('ante', { precision: 10, scale: 2 }),
  unit: varchar('unit', { length: 10 }),
  playerCount: smallint('player_count'),
  heroPosition: smallint('hero_position'), // 0-9
  body: text('body'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Players
export const players = pgTable('players', {
  id: uuid('id').primaryKey().defaultRandom(),
  handId: uuid('hand_id').notNull().references(() => hands.id, { onDelete: 'cascade' }),
  position: smallint('position').notNull(), // 0=BTN, 1=CO, ..., 7=UTG, 8=BB, 9=SB
  hand: varchar('hand', { length: 4 }), // "AcKs" (NULL if unknown)
  initialStack: numeric('initial_stack', { precision: 10, scale: 2 }), // 初期スタック
}, (table) => [
  unique().on(table.handId, table.position),
]);

// Streets
export const streets = pgTable('streets', {
  id: uuid('id').primaryKey().defaultRandom(),
  handId: uuid('hand_id').notNull().references(() => hands.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 10 }).notNull(), // 'preflop', 'flop', 'turn', 'river'
  board: varchar('board', { length: 8 }), // "KsQh7d" (flop), "4c" (turn), "Jh" (river)
}, (table) => [
  unique().on(table.handId, table.type),
]);

// Street Actions
export const streetActions = pgTable('street_actions', {
  id: uuid('id').primaryKey().defaultRandom(),
  streetId: uuid('street_id').notNull().references(() => streets.id, { onDelete: 'cascade' }),
  position: smallint('position').notNull(), // 0-9
  action: varchar('action', { length: 10 }).notNull(), // 'fold', 'check', 'call', 'bet', 'raise', 'allin'
  amount: numeric('amount', { precision: 10, scale: 2 }), // NULL for fold/check, required for others
  sortOrder: smallint('sort_order').notNull(),
}, (table) => [
  check('valid_amount', sql`
    (${table.action} IN ('fold', 'check') AND ${table.amount} IS NULL) OR
    (${table.action} IN ('call', 'bet', 'raise', 'allin') AND ${table.amount} IS NOT NULL)
  `),
]);

// Comments
export const comments = pgTable('comments', {
  id: uuid('id').primaryKey().defaultRandom(),
  handId: uuid('hand_id').notNull().references(() => hands.id, { onDelete: 'cascade' }),
  authorId: uuid('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  content: text('content').notNull(), // 最大10,000文字
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Note: User Settings はローカルストレージに保存（DBテーブル不要）
```

### Drizzle Config

```typescript
// drizzle.config.ts
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/server/db/schema.ts',
  out: './supabase/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  entities: {
    roles: {
      provider: 'supabase', // Supabase 組み込みロールを除外
    },
  },
});
```

### Migration Commands

```bash
# マイグレーションファイル生成
pnpm drizzle-kit generate

# マイグレーション適用（Supabase CLI 経由）
pnpm supabase db push

# または直接適用
pnpm drizzle-kit push
```

### Migration SQL（手動追加分）

以下のSQLはDrizzleで生成されないため、マイグレーションファイルに手動追加が必要:

```sql
-- auth.users 作成時に public.users を自動作成するトリガー関数
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, user_id, display_name)
  VALUES (
    NEW.id,
    NULL, -- NULL（/register で設定。未登録/登録中断状態を示す）
    ''    -- 空文字（/register で設定）
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- トリガーの作成
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- auth.users 削除時に public.users も削除するトリガー関数
CREATE OR REPLACE FUNCTION public.handle_delete_user()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM public.users WHERE id = OLD.id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 削除トリガーの作成
CREATE TRIGGER on_auth_user_deleted
  BEFORE DELETE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_delete_user();
```

**Note**:
- `auth.users` への外部キー制約は設けない（Drizzle から `auth` スキーマを参照できないため）
- `handle_new_user()` は `SECURITY DEFINER` を指定し、トリガー作成者の権限で実行
- `user_id` は NULL で初期化し、`/register` ページで設定（空文字は登録不可）
- `display_name` は空文字で初期化し、`/register` ページで設定
- 登録完了の判定は `user_id` が NULL でないことで行う（NULLの場合は未登録/登録中断状態）
- `auth.users` 削除時は `handle_delete_user()` トリガーで `public.users` も削除

---

## Type Definitions

```typescript
// src/types/database.ts
export type Position = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type PositionName = 'BTN' | 'CO' | 'HJ' | 'LJ' | 'MP' | 'UTG+2' | 'UTG+1' | 'UTG' | 'BB' | 'SB';

export type StreetType = 'preflop' | 'flop' | 'turn' | 'river';

export type ActionType = 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'allin';

export type Visibility = 'private' | 'public';

export type Unit = 'bb' | 'chips';

export type PlayerCount = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

/** ポジション番号 → ポジション名 */
export const POSITION_NAMES: Record<Position, PositionName> = {
  0: 'BTN',
  1: 'CO',
  2: 'HJ',
  3: 'LJ',
  4: 'MP',
  5: 'UTG+2',
  6: 'UTG+1',
  7: 'UTG',
  8: 'BB',
  9: 'SB',
};

/** プレイヤー数ごとの有効なポジション番号（アクション順） */
export const VALID_POSITIONS: Record<PlayerCount, Position[]> = {
  2: [9, 8],           // SB, BB
  3: [0, 9, 8],        // BTN, SB, BB
  4: [1, 0, 9, 8],     // CO, BTN, SB, BB
  5: [2, 1, 0, 9, 8],  // HJ, CO, BTN, SB, BB
  6: [7, 2, 1, 0, 9, 8],        // UTG, HJ, CO, BTN, SB, BB
  7: [7, 3, 2, 1, 0, 9, 8],     // UTG, LJ, HJ, CO, BTN, SB, BB
  8: [7, 4, 3, 2, 1, 0, 9, 8],  // UTG, MP, LJ, HJ, CO, BTN, SB, BB
  9: [7, 6, 4, 3, 2, 1, 0, 9, 8],     // UTG, UTG+1, MP, LJ, HJ, CO, BTN, SB, BB
  10: [7, 6, 5, 4, 3, 2, 1, 0, 9, 8], // UTG, UTG+1, UTG+2, MP, LJ, HJ, CO, BTN, SB, BB
};
```
