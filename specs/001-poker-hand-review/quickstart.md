# Quickstart: ポーカーハンドレビュー共有サイト

## Prerequisites

- Node.js 20+
- pnpm 9+
- Supabase アカウント
- Cloudflare アカウント（デプロイ用）

## Setup

### 1. 依存関係のインストール

```bash
pnpm install
```

### 2. 追加パッケージのインストール

```bash
# Supabase
pnpm add @supabase/supabase-js @supabase/ssr

# Editor
pnpm add @tiptap/react @tiptap/starter-kit @tiptap/extension-link @tiptap/extension-youtube
```

### 3. Supabase プロジェクトの作成

1. [Supabase Dashboard](https://supabase.com/dashboard) にアクセス
2. 「New Project」をクリック
3. プロジェクト名、データベースパスワードを設定
4. リージョンを選択（例: Northeast Asia (Tokyo)）

### 4. Google OAuth の設定（Supabase）

1. Supabase Dashboard → Authentication → Providers
2. Google を有効化
3. [Google Cloud Console](https://console.cloud.google.com/) で OAuth 2.0 クライアント ID を作成:
   - 承認済みリダイレクト URI: `https://<project-ref>.supabase.co/auth/v1/callback`
4. Client ID と Client Secret を Supabase に設定

### 5. 環境変数の設定

```bash
# ローカル開発（.dev.vars）
cat <<EOF > .dev.vars
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
EOF

# 本番環境（Cloudflare Secrets）
wrangler secret put SUPABASE_URL
wrangler secret put SUPABASE_ANON_KEY
wrangler secret put SUPABASE_SERVICE_ROLE_KEY
```

**Note**:
- Supabase URL と Keys は Supabase Dashboard → Settings → API から取得
- `service_role` キーはサーバーでのみ使用（DBアクセス用）
- `anon` キーは認証フロー用
- `VITE_` プレフィックスは使用しない（クライアントに公開しない）

### 6. wrangler.jsonc の確認

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "poker-hands",
  "compatibility_date": "2025-09-02",
  "compatibility_flags": ["nodejs_compat"],
  "main": "@tanstack/react-start/server-entry"
}
```

**Note**: D1/KV は使用しません。データベースは Supabase (PostgreSQL) を使用します。

### 7. データベースマイグレーション

Supabase Dashboard → SQL Editor でマイグレーション SQL を実行:

```bash
# マイグレーションファイルの場所
specs/001-poker-hand-review/data-model.md の「Migration Strategy」セクションを参照
```

または Supabase CLI を使用:

```bash
# Supabase CLI インストール
pnpm add -D supabase

# ローカル開発環境の初期化
pnpm supabase init

# マイグレーション作成
pnpm supabase migration new init

# ローカルにマイグレーション適用
pnpm supabase db reset

# リモートにマイグレーション適用
pnpm supabase db push
```

## Development

```bash
# 開発サーバー起動
pnpm dev

# ブラウザで http://localhost:3000 を開く
```

## Testing

```bash
# 全テスト実行
pnpm test

# 特定のテストファイル
pnpm test src/lib/poker/pot.test.ts

# ウォッチモード
pnpm test -- --watch
```

## Build & Deploy

```bash
# ビルド
pnpm build

# デプロイ
pnpm deploy
# または
wrangler deploy
```

## Project Structure

```
src/
├── components/          # UIコンポーネント
│   ├── ui/              # 基本UI（Button, Input, Card...）
│   ├── hand/            # ハンド入力・表示
│   ├── editor/          # WYSIWYGエディタ
│   └── layout/          # レイアウト
├── routes/              # ページルート
├── server/              # サーバーサイド
│   ├── supabase/        # Supabase クライアント設定
│   ├── auth/            # 認証ヘルパー
│   └── api/             # Server Functions
├── lib/                 # 共通ロジック
│   └── poker/           # ポーカー計算
└── styles.css           # Tailwind CSS

tests/
├── unit/                # 単体テスト
└── integration/         # 統合テスト
```

## Key Files to Create First

1. **`src/server/db/index.ts`** - Drizzle クライアント初期化
2. **`src/server/db/schema.ts`** - Drizzle スキーマ定義
3. **`src/server/supabase/auth.ts`** - 認証ヘルパー（getAuthUser）
4. **`src/server/lib/auth.ts`** - 認可ヘルパー（requireAuth, requireOwner等）
5. **`src/lib/poker/cards.ts`** - カード記法パース
6. **`src/lib/poker/positions.ts`** - ポジション定義
7. **`src/lib/poker/pot.ts`** - ポット計算ロジック

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `SUPABASE_URL` | Supabase プロジェクト URL | Yes |
| `SUPABASE_ANON_KEY` | Supabase Anon Key（認証用） | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Service Role Key（DB用） | Yes |

**Note**: すべてサーバー専用。`VITE_` プレフィックスは使用しない。

## Useful Commands

```bash
# Lint
pnpm lint

# Format
pnpm format

# Type check
pnpm tsc --noEmit

# Supabase ローカル開発
pnpm supabase start
pnpm supabase stop

# Supabase マイグレーション
pnpm supabase migration list
pnpm supabase db diff
```
