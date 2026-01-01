# Routes Contract: ポーカーハンドレビュー共有サイト

## Page Routes

Next.js 16 App Router を使用。

| Path | Directory | Auth Required | Description |
|------|-----------|---------------|-------------|
| `/` | `app/(public)/page.tsx` | No* | ランディングページ（サイト説明） |
| `/register` | `app/(auth)/register/page.tsx` | Yes** | 新規登録 |
| `/auth/callback` | `app/auth/callback/page.tsx` | No | OAuth コールバック |
| `/about` | `app/(public)/about/page.tsx` | No | サイト説明（詳細） |
| `/terms` | `app/(public)/terms/page.tsx` | No | 利用規約 |
| `/privacy` | `app/(public)/privacy/page.tsx` | No | プライバシーポリシー |
| `/settings` | `app/(protected)/settings/page.tsx` | Yes | 設定（表示名変更など） |
| `/settings/following-users` | `app/(protected)/settings/following-users/page.tsx` | Yes | フォロー中一覧 |
| `/settings/delete-user` | `app/(protected)/settings/delete-user/page.tsx` | Yes | アカウント削除確認 |
| `/u/[userId]` | `app/(public)/u/[userId]/page.tsx` | No | ユーザーページ（ハンド一覧） |
| `/u/[userId]/hands/[handId]` | `app/(public)/u/[userId]/hands/[handId]/page.tsx` | No*** | ハンド詳細 |
| `/u/[userId]/hands/[handId]/edit` | `app/(protected)/u/[userId]/hands/[handId]/edit/page.tsx` | Yes | ハンド編集 |

**Notes**:
- `*` `/` はログイン済みの場合、`/u/{自分のuserId}` にリダイレクト
- `**` `/register` は Google 認証済み（auth.users存在）かつ未登録（user_id = NULL）のみアクセス可能。登録済みユーザーは `/u/{自分のuserId}` にリダイレクト
- `***` 非公開投稿は本人のみ閲覧可能（他ユーザーは 404）
- `/u/[userId]` は本人の場合、非公開ハンドも一覧に表示される
- ログインページは不要。ヘッダーの「Googleでログイン」ボタンから直接 OAuth フローを開始

### Route Groups

```
app/
├── (public)/           # 認証不要ページ
│   ├── page.tsx        # / (ランディング)
│   ├── about/
│   ├── terms/
│   ├── privacy/
│   └── u/[userId]/     # ユーザーページ & ハンド詳細
├── (auth)/             # 認証フロー用
│   └── register/
├── (protected)/        # 認証必須ページ
│   ├── layout.tsx      # 認証チェック
│   ├── settings/
│   └── u/[userId]/hands/[handId]/edit/
└── auth/
    └── callback/       # OAuth コールバック
```

## Server Actions

Next.js 16 の Server Actions を使用。`'use server'` ディレクティブで定義。

### ファイル構成

```
app/actions/
├── auth.ts       # 認証関連
├── users.ts      # ユーザー関連
├── follows.ts    # フォロー関連
├── hands.ts      # ハンド関連
└── comments.ts   # コメント関連
```

**Note**: ユーザー設定はローカルストレージに保存のため、Server Actions は不要。

### 共通型

```typescript
// lib/types/result.ts
export type Result<T> =
  | { success: true; data: T }
  | { success: false; error: string };
```

### Auth (`app/actions/auth.ts`)

| Function | Auth | Description | Input | Output (data) |
|----------|------|-------------|-------|---------------|
| `getCurrentUser` | No | 現在のユーザー取得 | - | `User \| null` |
| `checkUserRegistration` | Yes | 登録状態確認 | `CheckUserRegistrationInput` | `CheckUserRegistrationResponse` |
| `logout` | Yes | ログアウト | - | `null` |

**Note**: Google OAuth は Supabase Auth が処理。`supabase.auth.signInWithOAuth()` をクライアントから直接呼び出す。

### Users (`app/actions/users.ts`)

| Function | Auth | Description | Input | Output (data) |
|----------|------|-------------|-------|---------------|
| `registerUser` | Yes* | ユーザー登録 | `{ userId, displayName }` | `User` |
| `checkUserId` | Yes* | ユーザーID重複チェック | `{ userId }` | `{ available: boolean }` |
| `getUser` | No | ユーザー情報取得 | `userId` | `User & { isFollowing }` |
| `updateDisplayName` | Yes | 表示名更新 | `{ displayName }` | `{ displayName }` |
| `deleteAccount` | Yes | アカウント削除 | - | `null` |

**Note**: `registerUser` はユーザーID の UNIQUE constraint により race condition を防止。重複時は `{ success: false, error: 'ユーザーIDは既に使用されています' }` を返す。

### Follows (`app/actions/follows.ts`)

| Function | Auth | Description | Input | Output (data) |
|----------|------|-------------|-------|---------------|
| `followUser` | Yes | フォロー | `{ userId }` | `null` |
| `unfollowUser` | Yes | フォロー解除 | `{ userId }` | `null` |
| `getFollowing` | Yes | フォロー中一覧 | `{ page?, limit? }` | `PaginatedResult<FollowingUser>` |

### Hands (`app/actions/hands.ts`)

| Function | Auth | Description | Input | Output (data) |
|----------|------|-------------|-------|---------------|
| `createHand` | Yes | ハンド作成（空） | - | `{ id }` |
| `updateHand` | Yes | ハンド更新 | `UpdateHandInput` | `null` |
| `deleteHand` | Yes | ハンド削除 | `{ id }` | `null` |
| `getUserHands` | No | ユーザーのハンド一覧 | `{ userId, page?, limit? }` | `PaginatedResult<HandSummary>` |
| `getHandDetail` | No | ハンド詳細 | `handId` | `HandDetail \| null` |

**Note**:
- 更新・削除時に `updateTag` で即座にキャッシュを更新
- 非公開ハンドはサーバーコンポーネント内で認証チェック後に取得

### Comments (`app/actions/comments.ts`)

| Function | Auth | Description | Input | Output (data) |
|----------|------|-------------|-------|---------------|
| `createComment` | Yes | コメント投稿 | `{ handId, content }` | `Comment` |
| `getComments` | No | コメント一覧 | `{ handId }` | `Comment[]` |
| `updateComment` | Yes | コメント編集 | `{ id, content }` | `Comment` |
| `deleteComment` | Yes | コメント削除 | `{ id }` | `null` |

### User Settings (ローカルストレージ)

ユーザー設定（デフォルトSB/BB/アンティ/単位）はローカルストレージに保存。Server Actions は不要。

```typescript
// src/hooks/use-user-settings.ts
'use client';

const STORAGE_KEY = "poker-hands-user-settings";

export function useUserSettings() {
  const getSettings = (): UserSettings | null => {
    if (typeof window === 'undefined') return null;
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  };

  const saveSettings = (settings: UserSettings): void => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  };

  return { getSettings, saveSettings };
}
```

## Server Action 実装例

```typescript
// app/actions/hands.ts
'use server';

import { updateTag } from 'next/cache';
import { db } from '@/server/db';
import { hands, users } from '@/server/db/schema';
import { eq, and, count } from 'drizzle-orm';
import { getAuthUser } from '@/lib/supabase/server';
import type { Result, PaginatedResult } from '@/lib/types/result';

export async function createHand(): Promise<Result<{ id: string }>> {
  const user = await getAuthUser();
  if (!user) {
    return { success: false, error: 'ログインが必要です' };
  }

  try {
    const currentUser = await db.query.users.findFirst({
      where: eq(users.id, user.id),
    });

    const [hand] = await db
      .insert(hands)
      .values({ authorId: user.id })
      .returning({ id: hands.id });

    updateTag(`user-hands-${currentUser!.userId}`);

    return { success: true, data: { id: hand.id } };
  } catch {
    return { success: false, error: '予期せぬエラーが発生しました' };
  }
}

export async function getUserHands(
  userId: string,
  page = 1,
  limit = 50
): Promise<Result<PaginatedResult<HandSummary>>> {
  try {
    const offset = (page - 1) * limit;
    const user = await getAuthUser();
    const isOwner = user?.id === userId;

    // 本人の場合は全て、他ユーザーの場合は公開のみ
    const whereClause = isOwner
      ? eq(hands.authorId, userId)
      : and(eq(hands.authorId, userId), eq(hands.visibility, 'public'));

    const [items, countResult] = await Promise.all([
      db.query.hands.findMany({
        where: whereClause,
        orderBy: (hands, { desc }) => [desc(hands.createdAt)],
        limit,
        offset,
      }),
      db.select({ count: count() }).from(hands).where(whereClause),
    ]);

    const total = countResult[0].count;

    return {
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        hasMore: offset + items.length < total,
      },
    };
  } catch {
    return { success: false, error: '予期せぬエラーが発生しました' };
  }
}

export async function updateHand(
  handId: string,
  data: UpdateHandInput
): Promise<Result<null>> {
  const user = await getAuthUser();
  if (!user) {
    return { success: false, error: 'ログインが必要です' };
  }

  try {
    const hand = await db.query.hands.findFirst({
      where: eq(hands.id, handId),
      with: { author: true },
    });

    if (!hand) {
      return { success: false, error: 'ハンドが見つかりません' };
    }

    if (hand.authorId !== user.id) {
      return { success: false, error: '編集権限がありません' };
    }

    await db.update(hands).set(data).where(eq(hands.id, handId));

    updateTag(`hand-${handId}`);
    updateTag(`user-hands-${hand.author.userId}`);

    return { success: true, data: null };
  } catch {
    return { success: false, error: '予期せぬエラーが発生しました' };
  }
}
```

## Auth Flow (Supabase Auth)

```
┌─────────────────────────────────────────────────────────────────┐
│                    Auth Flow (Supabase Auth)                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. User clicks "Googleでログイン" button (in header)            │
│     └─> Client: supabase.auth.signInWithOAuth({                 │
│           provider: 'google',                                   │
│           options: { redirectTo: `${origin}/auth/callback` }    │
│         })                                                      │
│         └─> Redirect to Google account selection                │
│                                                                 │
│  2. Google redirects back to /auth/callback                     │
│     └─> Supabase Auth handles token exchange                    │
│         └─> auth.users にレコード作成（初回のみ）                  │
│     └─> Session cookie set by @supabase/ssr                     │
│     └─> Client Component: checkUserRegistration()               │
│         │                                                       │
│         │  SELECT * FROM public.users                           │
│         │  WHERE id = auth.uid()                                │
│         │                                                       │
│         ├─> user_id が NULL でない                               │
│         │   └─> 登録完了済み → Redirect to /u/{userId}           │
│         │                                                       │
│         └─> user_id が NULL                                     │
│             └─> 未登録/登録中断 → Redirect to /register          │
│                                                                 │
│  3. User at /register (未登録ユーザーのみアクセス可能)             │
│     ├─> 登録済みユーザーがアクセス → Redirect to /u/{userId}     │
│     │                                                           │
│     └─> 登録フォーム表示                                         │
│         ├─> userId 入力（リアルタイム重複チェック）               │
│         ├─> displayName 入力                                    │
│         ├─> 利用規約に同意 checkbox                              │
│         └─> プライバシーポリシーに同意 checkbox                   │
│                                                                 │
│  4. User submits registration form                              │
│     └─> Call registerUser server action                         │
│         ├─> Validate: userId uniqueness                         │
│         ├─> Validate: all checkboxes checked                    │
│         ├─> UPDATE public.users SET user_id, display_name       │
│         └─> Redirect to /u/{userId}                             │
│                                                                 │
│  [中断ケース]                                                    │
│  - 登録フォーム入力中にブラウザを閉じた場合:                       │
│    └─> auth.users: 存在する                                     │
│    └─> public.users: 存在する（user_id = NULL）                  │
│    └─> 次回ログイン時 → /register に遷移                         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 登録状態の判定ロジック

```typescript
// app/actions/auth.ts
'use server';

import { db } from '@/server/db';
import { users } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import type {
  CheckUserRegistrationInput,
  CheckUserRegistrationResponse,
} from '@/lib/types/api';

export async function checkUserRegistration(
  input: CheckUserRegistrationInput
): Promise<CheckUserRegistrationResponse> {
  try {
    const user = await db.query.users.findFirst({
      where: eq(users.id, input.authUserId),
    });

    // user_id が NULL でなければ登録完了（NULLは未登録/登録中断状態）
    const isRegistered = user?.userId != null;

    return {
      success: true,
      data: {
        isRegistered,
        userId: user?.userId ?? null,
        redirectTo: isRegistered ? `/u/${user!.userId}` : '/register',
      },
    };
  } catch {
    return { success: false, error: '予期せぬエラーが発生しました' };
  }
}
```

### アクセス制御

Next.js 16 では `middleware.ts` は `proxy.ts` にリネームされ、ルーティング（リダイレクト・リライト・ヘッダー）専用になりました。
認証・認可は **Layouts** または **Server Components** で行います。

```typescript
// app/(protected)/layout.tsx
import { redirect } from 'next/navigation';
import { getAuthUser } from '@/lib/supabase/server';
import { checkUserRegistration } from '@/app/actions/auth';

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authUser = await getAuthUser();

  if (!authUser) {
    redirect('/');
  }

  const result = await checkUserRegistration({ authUserId: authUser.id });
  if (result.success && !result.data.isRegistered) {
    redirect('/register');
  }

  return <>{children}</>;
}
```

```typescript
// app/(auth)/register/page.tsx
import { redirect } from 'next/navigation';
import { getAuthUser } from '@/lib/supabase/server';
import { checkUserRegistration } from '@/app/actions/auth';

export default async function RegisterPage() {
  const authUser = await getAuthUser();

  // 未認証 → ランディングページへ
  if (!authUser) {
    redirect('/');
  }

  // 登録済み → ユーザーページへ
  const result = await checkUserRegistration({ authUserId: authUser.id });
  if (result.success && result.data.isRegistered) {
    redirect(`/u/${result.data.userId}`);
  }

  return <RegisterForm />;
}
```

```typescript
// app/(public)/page.tsx (ランディングページ)
import { redirect } from 'next/navigation';
import { getAuthUser } from '@/lib/supabase/server';
import { checkUserRegistration } from '@/app/actions/auth';

export default async function LandingPage() {
  const authUser = await getAuthUser();

  // ログイン済み → ユーザーページへ
  if (authUser) {
    const result = await checkUserRegistration({ authUserId: authUser.id });
    if (result.success && result.data.isRegistered) {
      redirect(`/u/${result.data.userId}`);
    } else {
      redirect('/register');
    }
  }

  return <LandingContent />;
}
```

**Note**: `proxy.ts` はルーティング専用のため、認証チェックには使用しません。

## Error Handling

Server Action は例外をスローせず、Result 型を返す。

### Result 型

```typescript
// lib/types/result.ts
export type Result<T> =
  | { success: true; data: T }
  | { success: false; error: string };
```

### エラーハンドリング方針

- **ユーザーが直せるエラー**: 具体的なエラーメッセージを `error` に設定
- **ユーザーが直せないエラー**: 「予期せぬエラーが発生しました」を `error` に設定

### エラーメッセージ一覧

| カテゴリ | エラー状況 | エラーメッセージ |
|----------|-----------|-----------------|
| **認証** | 未ログイン状態での操作 | `ログインが必要です` |
| **認証** | セッション期限切れ | `セッションが切れました。再度ログインしてください` |
| **ユーザー登録** | ユーザーID重複 | `このユーザーIDは既に使用されています` |
| **ユーザー登録** | ユーザーID形式不正 | `ユーザーIDは3〜20文字の英数字とアンダースコアのみ使用できます` |
| **ユーザー登録** | 表示名空 | `表示名を入力してください` |
| **ユーザー登録** | 表示名長すぎ | `表示名は20文字以内で入力してください` |
| **ハンド** | ハンド不存在 | `ハンドが見つかりません` |
| **ハンド** | 編集権限なし | `このハンドを編集する権限がありません` |
| **ハンド** | 削除権限なし | `このハンドを削除する権限がありません` |
| **ハンド** | 本文長すぎ | `本文は50,000文字以内で入力してください` |
| **コメント** | コメント空 | `コメントを入力してください` |
| **コメント** | コメント長すぎ | `コメントは10,000文字以内で入力してください` |
| **コメント** | コメント不存在 | `コメントが見つかりません` |
| **コメント** | 編集権限なし | `このコメントを編集する権限がありません` |
| **コメント** | 削除権限なし | `このコメントを削除する権限がありません` |
| **フォロー** | 自分をフォロー | `自分自身をフォローすることはできません` |
| **フォロー** | 対象ユーザー不存在 | `ユーザーが見つかりません` |
| **共通** | サーバーエラー | `予期せぬエラーが発生しました` |
| **共通** | ネットワークエラー | `通信に失敗しました。接続を確認してください` |

### バリデーションエラー表示

フォームのバリデーションエラーはフィールド直下に赤字で表示する。

```typescript
// 例: ユーザーID入力フィールド
<input type="text" {...register('userId')} />
{errors.userId && (
  <p className="text-red-500 text-sm mt-1">{errors.userId.message}</p>
)}
```

```typescript
// lib/actions/hands.ts
'use server';

import type { Result } from '@/lib/types/result';

export async function createHand(): Promise<Result<{ id: string }>> {
  const user = await getAuthUser();
  if (!user) {
    return { success: false, error: 'ログインが必要です' };
  }

  try {
    const [hand] = await db
      .insert(hands)
      .values({ authorId: user.id })
      .returning({ id: hands.id });

    updateTag(`user-hands-${user.userId}`);

    return { success: true, data: { id: hand.id } };
  } catch (e) {
    return { success: false, error: '予期せぬエラーが発生しました' };
  }
}
```

```typescript
// components/create-hand-button.tsx
'use client';

import { createHand } from '@/app/actions/hands';
import { toast } from 'sonner';

export function CreateHandButton() {
  const handleClick = async () => {
    const result = await createHand();

    if (result.success) {
      router.push(`/u/${userId}/hands/${result.data.id}/edit`);
    } else {
      toast.error(result.error);
    }
  };

  return <button onClick={handleClick}>作成</button>;
}
```

---

## Screen Design

各画面の構成要素と動作定義。

### 共通レイアウト

```
┌─────────────────────────────────────────────────────┐
│ Header                                              │
├─────────────────────────────────────────────────────┤
│                                                     │
│ Main Content                                        │
│                                                     │
├─────────────────────────────────────────────────────┤
│ Footer                                              │
└─────────────────────────────────────────────────────┘
```

#### Header（共通）

| 要素 | 種類 | 表示条件 | 動作 |
|------|------|----------|------|
| サイトロゴ | Link | 常時 | クリック → `/` に遷移 |
| Googleでログイン | Button | 未ログイン時 | クリック → Google OAuth フロー開始 |
| ユーザーアイコン | Button | ログイン時 | クリック → ドロップダウンメニュー表示 |

**ドロップダウンメニュー（ログイン時）**:
| 項目 | 動作 |
|------|------|
| マイページ | `/u/{userId}` に遷移 |
| 設定 | `/settings` に遷移 |
| ログアウト | `logout()` 実行 → `/` に遷移 |

#### Footer（共通）

| 要素 | 種類 | 動作 |
|------|------|------|
| 利用規約 | Link | `/terms` に遷移 |
| プライバシーポリシー | Link | `/privacy` に遷移 |
| About | Link | `/about` に遷移 |
| © 2025 | Text | - |

---

### 1. ランディングページ `/`

**アクセス条件**: 未ログインユーザーのみ（ログイン済み → `/u/{userId}` へリダイレクト）

```
┌─────────────────────────────────────────────────────┐
│ [Header]                                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │          サイトタイトル                       │   │
│  │          キャッチコピー                       │   │
│  │                                             │   │
│  │      [Googleでログインして始める]             │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  機能説明セクション                          │   │
│  │  - ハンド履歴を記録                         │   │
│  │  - 振り返りを共有                           │   │
│  │  - フォローでつながる                        │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
├─────────────────────────────────────────────────────┤
│ [Footer]                                            │
└─────────────────────────────────────────────────────┘
```

| 要素 | 種類 | 動作 |
|------|------|------|
| サイトタイトル | Text | - |
| キャッチコピー | Text | - |
| Googleでログインして始める | Button (Primary) | クリック → Google OAuth フロー開始 |
| 機能説明 | Text | - |

---

### 2. 新規登録 `/register`

**アクセス条件**: Google認証済み かつ user_id = NULL（未登録）のみ

```
┌─────────────────────────────────────────────────────┐
│ [Header]                                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  アカウント登録                              │   │
│  │                                             │   │
│  │  ユーザーID                                 │   │
│  │  [________________] ✓ 使用可能              │   │
│  │  ※3〜20文字の英数字とアンダースコア          │   │
│  │                                             │   │
│  │  表示名                                     │   │
│  │  [________________]                         │   │
│  │  ※1〜20文字                                 │   │
│  │                                             │   │
│  │  ☐ 利用規約に同意する                       │   │
│  │  ☐ プライバシーポリシーに同意する            │   │
│  │                                             │   │
│  │          [登録する]                         │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
├─────────────────────────────────────────────────────┤
│ [Footer]                                            │
└─────────────────────────────────────────────────────┘
```

| 要素 | 種類 | 動作 |
|------|------|------|
| ユーザーID入力 | Input (text) | 入力時 → `checkUserId()` でリアルタイム重複チェック（debounce 300ms） |
| 使用可能/使用不可表示 | Text | ユーザーID入力結果に応じて表示 |
| 表示名入力 | Input (text) | - |
| 利用規約に同意 | Checkbox | チェック → 登録ボタン有効化判定 |
| 利用規約リンク | Link | `/terms` を新しいタブで開く |
| プライバシーポリシーに同意 | Checkbox | チェック → 登録ボタン有効化判定 |
| プライバシーポリシーリンク | Link | `/privacy` を新しいタブで開く |
| 登録する | Button (Primary) | 両方のチェックボックスがONの場合のみ有効。クリック → `registerUser()` 実行 → 成功時 `/u/{userId}` に遷移 |

**バリデーション**:
- ユーザーID: 必須、3-20文字、`/^[a-zA-Z0-9_]+$/`
- 表示名: 必須、1-20文字
- チェックボックス: 両方必須

---

### 3. OAuth コールバック `/auth/callback`

**アクセス条件**: Google OAuth からのリダイレクト時

```
┌─────────────────────────────────────────────────────┐
│                                                     │
│              ログイン中...                          │
│              [スピナー]                             │
│                                                     │
└─────────────────────────────────────────────────────┘
```

| 要素 | 種類 | 動作 |
|------|------|------|
| ローディング表示 | Spinner + Text | 表示中に `checkUserRegistration()` 実行 |

**自動遷移**:
- 登録済み → `/u/{userId}`
- 未登録 → `/register`

---

### 4. ユーザーページ `/u/[userId]`

**アクセス条件**: 誰でも（非公開ハンドは本人のみ表示）

```
┌─────────────────────────────────────────────────────┐
│ [Header]                                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  [アイコン] ユーザー名 (@userId)              │   │
│  │            [フォローする] ← 他ユーザー時のみ  │   │
│  │            [作成] ← 本人時のみ               │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  ハンド一覧                                  │   │
│  │  ┌─────────────────────────────────────┐   │   │
│  │  │ [🔒] SB/BB ヒーロー:Pos Hand 日時    │   │   │
│  │  │      ポット: XX BB                  │   │   │
│  │  └─────────────────────────────────────┘   │   │
│  │  ┌─────────────────────────────────────┐   │   │
│  │  │ SB/BB ヒーロー:Pos Hand 日時         │   │   │
│  │  │      ポット: XX BB                  │   │   │
│  │  └─────────────────────────────────────┘   │   │
│  │  ...                                       │   │
│  │                                             │   │
│  │  [< 前へ] ページ 1/5 [次へ >]              │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  (空の場合) まだ投稿がありません              │   │
│  │  [最初の投稿を作成] ← 本人時のみ             │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
├─────────────────────────────────────────────────────┤
│ [Footer]                                            │
└─────────────────────────────────────────────────────┘
```

| 要素 | 種類 | 表示条件 | 動作 |
|------|------|----------|------|
| ユーザーアイコン | Image | 常時 | - |
| ユーザー名 | Text | 常時 | - |
| @userId | Text | 常時 | - |
| フォローする | Button | 他ユーザー + 未フォロー時 | クリック → `followUser()` → ボタンが「フォロー中」に変化 |
| フォロー中 | Button (Secondary) | 他ユーザー + フォロー時 | クリック → `unfollowUser()` → ボタンが「フォローする」に変化 |
| 作成 | Button (Primary) | 本人時 | クリック → `createHand()` → `/u/{userId}/hands/{handId}/edit` に遷移 |
| ハンドカード | Card (Link) | ハンドがある場合 | クリック → `/u/{userId}/hands/{handId}` に遷移 |
| 🔒アイコン | Icon | 非公開ハンド（本人のみ表示） | - |
| 前へ | Button | page > 1 | クリック → 前のページを取得 |
| 次へ | Button | hasMore = true | クリック → 次のページを取得 |
| 空状態メッセージ | Text | ハンドが0件の場合 | - |
| 最初の投稿を作成 | Button | 本人 + ハンドが0件 | クリック → `createHand()` → 編集画面に遷移 |

---

### 5. ハンド詳細 `/u/[userId]/hands/[handId]`

**アクセス条件**: 公開ハンドは誰でも、非公開ハンドは本人のみ（他は404）

```
┌─────────────────────────────────────────────────────┐
│ [Header]                                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  パンくずリスト: @userId > ハンド詳細         │   │
│  │                              [編集] ← 本人   │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  ゲーム設定                                  │   │
│  │  SB/BB: 1/2 | アンティ: 0.2 | 6人           │   │
│  │  単位: BB                                   │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  プレイヤー情報                              │   │
│  │  ┌────┬────┬────┬────┬────┬────┐           │   │
│  │  │UTG │ HJ │ CO │BTN │ SB │ BB │           │   │
│  │  │100 │100 │100 │100 │100 │100 │           │   │
│  │  │    │    │    │[Ac][Kh]│    │           │   │
│  │  └────┴────┴────┴────┴────┴────┘           │   │
│  │  ※ヒーロー位置にハンド表示                   │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  Preflop (Pot: 3.2BB)                       │   │
│  │  UTG: Fold                                  │   │
│  │  HJ: Raise 6BB                              │   │
│  │  CO: Call 6BB                               │   │
│  │  BTN: Fold                                  │   │
│  │  SB: Fold                                   │   │
│  │  BB: Fold                                   │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  Flop: [Ks][Qh][7d] (Pot: 13.2BB)           │   │
│  │  HJ: Bet 8BB                                │   │
│  │  CO: Call 8BB                               │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  本文エリア                                  │   │
│  │  (TipTap で入力された HTML をレンダリング)    │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  コメント (3)                                │   │
│  │  ┌─────────────────────────────────────┐   │   │
│  │  │ @user1 2025/01/01                   │   │   │
│  │  │ コメント本文...                      │   │   │
│  │  │              [編集][削除] ← 投稿者   │   │   │
│  │  └─────────────────────────────────────┘   │   │
│  │  ...                                       │   │
│  │                                             │   │
│  │  [コメント入力エリア]                        │   │
│  │  [____________________________]             │   │
│  │                          [投稿]             │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
├─────────────────────────────────────────────────────┤
│ [Footer]                                            │
└─────────────────────────────────────────────────────┘
```

| 要素 | 種類 | 表示条件 | 動作 |
|------|------|----------|------|
| パンくず @userId | Link | 常時 | クリック → `/u/{userId}` に遷移 |
| 編集ボタン | Button | 本人時 | クリック → `/u/{userId}/hands/{handId}/edit` に遷移 |
| ゲーム設定 | Text | 常時 | - |
| プレイヤー情報テーブル | Table | 常時 | - |
| カード表示 | Card Component | ヒーロー位置 | - |
| ストリート情報 | Card | ストリートごと | - |
| ボードカード | Card Component | Flop以降 | - |
| アクション一覧 | List | ストリートごと | - |
| 本文 | HTML | 本文がある場合 | - |
| コメント一覧 | List | コメントがある場合 | - |
| コメント編集ボタン | Button | コメント投稿者 | クリック → インライン編集モードに切り替え |
| コメント削除ボタン | Button | コメント投稿者 | クリック → 確認ダイアログ → `deleteComment()` |
| コメント入力 | Textarea | ログイン時 + 公開ハンド | - |
| コメント投稿ボタン | Button | ログイン時 + 公開ハンド | クリック → `createComment()` → コメント一覧に追加 |

---

### 6. ハンド編集 `/u/[userId]/hands/[handId]/edit`

**アクセス条件**: 本人のみ

```
┌─────────────────────────────────────────────────────┐
│ [Header]                                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  パンくず: @userId > ハンド詳細 > 編集        │   │
│  │                           [削除] (右端)      │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  ゲーム設定                                  │   │
│  │  SB [___] BB [___] アンティ [___]           │   │
│  │  単位 (●BB ○chips)                         │   │
│  │  プレイヤー数 [▼ 6人]                       │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  プレイヤー設定                              │   │
│  │  ┌────┬────┬────┬────┬────┬────┐           │   │
│  │  │UTG │ HJ │ CO │BTN │ SB │ BB │           │   │
│  │  │[__]│[__]│[__]│[__]│[__]│[__]│ スタック │   │
│  │  │    │    │    │[選択]│    │    │ ハンド  │   │
│  │  └────┴────┴────┴────┴────┴────┘           │   │
│  │  ヒーロー: [▼ BTN]                          │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  カード選択 (ヒーローハンド)                  │   │
│  │  ┌──┬──┬──┬──┬──┬──┬──┬──┬──┬──┬──┬──┬──┐ │   │
│  │  │A♠│K♠│Q♠│J♠│T♠│9♠│8♠│7♠│6♠│5♠│4♠│3♠│2♠│ │   │
│  │  ├──┼──┼──┼──┼──┼──┼──┼──┼──┼──┼──┼──┼──┤ │   │
│  │  │A♥│K♥│...                              │ │   │
│  │  └──┴──┴──┴──┴──┴──┴──┴──┴──┴──┴──┴──┴──┘ │   │
│  │  選択中: [Ac] [Kh]                         │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  Preflop                        [ストリート+]│   │
│  │  ポット: 3.2BB                              │   │
│  │  ┌────────────────────────────────────┐    │   │
│  │  │ UTG [▼Fold] [___]BB              │    │   │
│  │  │ HJ  [▼Raise] [6__]BB             │    │   │
│  │  │ CO  [▼Call] [6__]BB              │    │   │
│  │  │                    [アクション+]   │    │   │
│  │  └────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  Flop                                       │   │
│  │  ボード: [選択][選択][選択]                  │   │
│  │  ポット: 13.2BB                             │   │
│  │  ...                                        │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  本文 (WYSIWYG)                             │   │
│  │  [ツールバー: 見出し|太字|リスト|引用|...]     │   │
│  │  ┌────────────────────────────────────┐    │   │
│  │  │                                    │    │   │
│  │  │ エディタエリア                       │    │   │
│  │  │                                    │    │   │
│  │  └────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  公開設定: (●自分のみ ○全体公開)             │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
├─────────────────────────────────────────────────────┤
│ [Footer]                                            │
└─────────────────────────────────────────────────────┘
```

| 要素 | 種類 | 動作 |
|------|------|------|
| パンくず @userId | Link | クリック → `/u/{userId}` に遷移 |
| パンくず ハンド詳細 | Link | クリック → `/u/{userId}/hands/{handId}` に遷移 |
| 削除ボタン | Button (Danger) | クリック → 確認ダイアログ表示 |
| 削除確認ダイアログ | Dialog | 「削除」→ `deleteHand()` → `/u/{userId}` に遷移、「キャンセル」→ 閉じる |
| SB/BB/アンティ入力 | Input (number) | 変更時 → ポット自動計算、blur時 → `updateHand()` |
| 単位選択 | Radio | 変更時 → `updateHand()` |
| プレイヤー数 | Select | 変更時 → ポジション表示更新 + `updateHand()` |
| 各ポジションスタック | Input (number) | blur時 → `updateHand()` |
| ヒーローポジション | Select | 変更時 → カード選択エリア表示位置更新 + `updateHand()` |
| カードグリッド | Button Grid (52枚) | クリック → カード選択/解除、使用済みカードはグレーアウト + disabled |
| 選択中カード表示 | Card Component | - |
| ストリート追加 | Button | クリック → 次のストリート（Flop/Turn/River）を追加 |
| アクション追加 | Button | クリック → 新しいアクション行を追加 |
| ポジション選択 | Select | 変更時 → `updateHand()` |
| アクション選択 | Select | Fold/Check/Call/Bet/Raise/All-in から選択、変更時 → ポット再計算 + `updateHand()` |
| アクション金額 | Input (number) | Fold/Check 以外で表示、blur時 → ポット再計算 + `updateHand()` |
| ボードカード選択 | Button | クリック → カード選択ポップオーバー表示 |
| WYSIWYG エディタ | TipTap | blur時 → `updateHand()` で本文保存 |
| ツールバー | Button Group | 見出し/太字/リスト/番号付きリスト/引用/区切り線/リンク/動画埋め込み |
| 公開設定 | Radio | 変更時 → `updateHand()` |

**自動保存**:
- すべての入力フィールドは blur 時に自動保存
- 保存中はフィールド横にスピナー表示
- 保存完了時にトースト「保存しました」

---

### 7. 設定 `/settings`

**アクセス条件**: ログイン必須

```
┌─────────────────────────────────────────────────────┐
│ [Header]                                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  設定                                        │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  プロフィール                                │   │
│  │                                             │   │
│  │  ユーザーID                                 │   │
│  │  @userId (変更不可)                         │   │
│  │                                             │   │
│  │  表示名                                     │   │
│  │  [________________] [保存]                  │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  アカウント                                  │   │
│  │                                             │   │
│  │  [フォロー中一覧]                            │   │
│  │  [ログアウト]                                │   │
│  │  [アカウントを削除...]                       │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
├─────────────────────────────────────────────────────┤
│ [Footer]                                            │
└─────────────────────────────────────────────────────┘
```

| 要素 | 種類 | 動作 |
|------|------|------|
| ユーザーID表示 | Text (disabled) | - |
| 表示名入力 | Input (text) | - |
| 表示名保存 | Button | クリック → `updateDisplayName()` → 成功時トースト「保存しました」 |
| フォロー中一覧 | Link/Button | クリック → `/settings/following-users` に遷移 |
| ログアウト | Button | クリック → `logout()` → `/` に遷移 |
| アカウントを削除 | Button (Danger) | クリック → `/settings/delete-user` に遷移 |

---

### 8. フォロー中一覧 `/settings/following-users`

**アクセス条件**: ログイン必須

```
┌─────────────────────────────────────────────────────┐
│ [Header]                                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  ← 戻る  フォロー中                          │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  ┌─────────────────────────────────────┐   │   │
│  │  │ [アイコン] 表示名 @userId [フォロー解除]│   │   │
│  │  └─────────────────────────────────────┘   │   │
│  │  ┌─────────────────────────────────────┐   │   │
│  │  │ [アイコン] 表示名 @userId [フォロー解除]│   │   │
│  │  └─────────────────────────────────────┘   │   │
│  │  ...                                       │   │
│  │                                             │   │
│  │  [< 前へ] ページ 1/3 [次へ >]              │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  (空の場合)                                 │   │
│  │  フォローしているユーザーはいません          │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
├─────────────────────────────────────────────────────┤
│ [Footer]                                            │
└─────────────────────────────────────────────────────┘
```

| 要素 | 種類 | 動作 |
|------|------|------|
| 戻るボタン | Link | クリック → `/settings` に遷移 |
| ユーザーアイコン | Image | - |
| 表示名 | Text | - |
| @userId | Link | クリック → `/u/{userId}` に遷移 |
| フォロー解除 | Button | クリック → `unfollowUser()` → リストから即座に削除（楽観的更新） |
| 前へ/次へ | Button | ページネーション |
| 空状態 | Text | フォローが0件の場合に表示 |

---

### 9. アカウント削除確認 `/settings/delete-user`

**アクセス条件**: ログイン必須

```
┌─────────────────────────────────────────────────────┐
│ [Header]                                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  ← 戻る  アカウント削除                      │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  ⚠️ アカウントを削除しますか？               │   │
│  │                                             │   │
│  │  この操作は取り消せません。                   │   │
│  │  以下のデータがすべて削除されます：           │   │
│  │                                             │   │
│  │  - 投稿したハンドレビュー                    │   │
│  │  - 投稿したコメント                         │   │
│  │  - フォロー関係                             │   │
│  │                                             │   │
│  │  [キャンセル]        [削除する]              │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
├─────────────────────────────────────────────────────┤
│ [Footer]                                            │
└─────────────────────────────────────────────────────┘
```

| 要素 | 種類 | 動作 |
|------|------|------|
| 戻るボタン | Link | クリック → `/settings` に遷移 |
| 警告メッセージ | Text | - |
| キャンセル | Button | クリック → `/settings` に遷移 |
| 削除する | Button (Danger) | クリック → `deleteAccount()` → 成功時 `/` に遷移 + トースト「アカウントを削除しました」 |

---

### 10. 静的ページ

#### `/about` - サイト説明

```
┌─────────────────────────────────────────────────────┐
│ [Header]                                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│  About                                              │
│                                                     │
│  サイトの説明文...                                   │
│                                                     │
├─────────────────────────────────────────────────────┤
│ [Footer]                                            │
└─────────────────────────────────────────────────────┘
```

#### `/terms` - 利用規約

```
┌─────────────────────────────────────────────────────┐
│ [Header]                                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│  利用規約                                           │
│                                                     │
│  利用規約の本文...                                   │
│                                                     │
├─────────────────────────────────────────────────────┤
│ [Footer]                                            │
└─────────────────────────────────────────────────────┘
```

#### `/privacy` - プライバシーポリシー

```
┌─────────────────────────────────────────────────────┐
│ [Header]                                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│  プライバシーポリシー                                │
│                                                     │
│  プライバシーポリシーの本文...                        │
│                                                     │
├─────────────────────────────────────────────────────┤
│ [Footer]                                            │
└─────────────────────────────────────────────────────┘
```

---

## UI Components Summary

### 再利用コンポーネント

| コンポーネント | 用途 | Props |
|---------------|------|-------|
| `Header` | 共通ヘッダー | - |
| `Footer` | 共通フッター | - |
| `CardDisplay` | カード表示（Ac, Kh など） | `card: string` |
| `CardPicker` | 52枚カードグリッド | `selected: string[], disabled: string[], onSelect` |
| `PositionSelector` | ポジション選択 | `playerCount, value, onChange` |
| `ActionInput` | アクション入力行 | `position, action, amount, onChange, onRemove` |
| `StreetEditor` | ストリート編集 | `street, actions, onUpdate` |
| `StreetViewer` | ストリート表示（閲覧用） | `street, actions` |
| `HandCard` | ハンド一覧のカード | `hand: HandSummary` |
| `HandViewer` | ハンド詳細表示 | `hand: HandDetail` |
| `TipTapEditor` | WYSIWYG エディタ | `content, onChange, onBlur` |
| `BodyViewer` | 本文表示（サニタイズ済み） | `html: string` |
| `CommentList` | コメント一覧 | `comments, onEdit, onDelete` |
| `CommentForm` | コメント入力 | `onSubmit` |
| `FollowButton` | フォロー/解除ボタン | `userId, isFollowing` |
| `Pagination` | ページネーション | `page, total, limit, onChange` |
| `EmptyState` | 空状態表示 | `message, action?` |
| `ConfirmDialog` | 確認ダイアログ | `title, message, onConfirm, onCancel` |
| `Toast` | 通知トースト | sonner 使用 |
