# Implementation Plan: ポーカーハンドレビュー共有サイト

**Branch**: `001-poker-hand-review` | **Date**: 2025-12-31 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-poker-hand-review/spec.md`

## Summary

ポーカーのNLHEハンドレビューを投稿・共有できるWebアプリケーション。Googleログイン認証、フォロー機能、コメント機能を備え、「しずかなインターネット」のような静かで落ち着いた体験を提供する。Next.js 16 (App Router) + Vercel + Supabase の構成で実装する。

## Technical Context

**Language/Version**: TypeScript 5.7, React 19.2
**Primary Dependencies**: Next.js 16 (App Router), Tailwind CSS v4, shadcn/ui, Zod v4, Lucide React, Supabase
**Storage**: Supabase (PostgreSQL) + Drizzle ORM
**Database Connection**: Supabase Connection Pooler (port 6543, Transaction mode)
**Auth**: Supabase Auth (Google OAuth、セッション管理含む)
**Security**: Server Actions（CSRF保護自動）、HTMLサニタイズ
**Testing**: Vitest, Testing Library
**Target Platform**: Vercel (Edge/Node.js)
**Project Type**: Web application (ISR/SSR/SSG hybrid)
**Performance Goals**: ページ読み込み3秒以内、投稿一覧1秒以内 (SC-004, SC-005)
**Constraints**: Vercel制約（Lambda時間、メモリ）、Supabase 無料枠制限、PostgreSQL コネクション数制限（pooler 必須）
**Scale/Scope**: 初期：同時接続数百人、9画面、36機能要件、50件/ページのページネーション

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution file is template (not customized). Proceeding with standard best practices:

| Gate | Status | Notes |
|------|--------|-------|
| Test-First | PASS | Vitest + Testing Library 設定済み |
| Type Safety | PASS | TypeScript strict mode 有効 |
| Code Quality | PASS | Biome (lint/format) 設定済み |
| Documentation | PASS | 仕様書・計画書を specs/ に配置 |

## Project Structure

### Documentation (this feature)

```text
specs/001-poker-hand-review/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
src/
├── app/                 # Next.js App Router
│   ├── layout.tsx       # ルートレイアウト
│   ├── (public)/        # 公開ページ（Route Group）
│   │   ├── about/page.tsx
│   │   ├── terms/page.tsx
│   │   ├── privacy/page.tsx
│   │   └── u/
│   │       └── [userId]/
│   │           ├── page.tsx           # ISR: ユーザーページ
│   │           └── hands/
│   │               ├── [handId]/page.tsx     # ISR: 詳細
│   │               └── [handId]/edit/page.tsx # SSR: 編集
│   ├── (auth)/          # 認証関連（Route Group）
│   │   ├── register/page.tsx  # SSR: 新規登録
│   │   └── auth/callback/page.tsx # CSR: OAuth コールバック
│   ├── (protected)/     # 要認証（Route Group）
│   │   ├── page.tsx     # SSR: ホーム（リダイレクト）
│   │   └── settings/
│   │       ├── page.tsx
│   │       ├── following-users/page.tsx
│   │       └── delete-user/page.tsx
│   └── actions/         # Server Actions
│       ├── auth.ts
│       ├── users.ts
│       ├── hands.ts
│       ├── follows.ts
│       └── comments.ts
├── components/          # 共通UIコンポーネント
│   ├── ui/              # ボタン、入力、カードなど基本UI
│   ├── hand/            # ハンド入力・表示コンポーネント
│   │   ├── CardPicker.tsx
│   │   ├── CardDisplay.tsx
│   │   ├── PositionSelector.tsx
│   │   ├── ActionInput.tsx
│   │   ├── StreetEditor.tsx
│   │   └── HandViewer.tsx
│   ├── editor/          # WYSIWYGエディタ
│   └── layout/          # ヘッダー、フッター、ナビ
├── server/              # サーバーサイドロジック
│   ├── db/              # Supabase (PostgreSQL)
│   │   ├── schema.ts    # Drizzle スキーマ
│   │   └── index.ts     # DB接続
│   └── lib/             # サーバーユーティリティ
│       └── auth.ts      # 認可ヘルパー
├── lib/                 # 共通ユーティリティ
│   ├── supabase/        # Supabase クライアント
│   │   ├── client.ts    # ブラウザ用
│   │   └── server.ts    # Server Components/Actions 用
│   ├── poker/           # ポーカー関連ロジック
│   │   ├── cards.ts     # カード定義・パース
│   │   ├── positions.ts # ポジション定義
│   │   └── actions.ts   # アクション種別
│   ├── storage/         # ローカルストレージ
│   │   └── settings.ts  # ユーザー設定（SB/BB/アンティ等）
│   ├── types/
│   │   └── result.ts    # Result<T> 共通型
│   └── utils/
└── styles.css           # Tailwind CSS

supabase/
└── migrations/          # Drizzle マイグレーション

tests/
├── unit/                # 単体テスト
│   └── lib/poker/       # ポーカーロジックのテスト
├── integration/         # 統合テスト
│   └── api/             # API テスト
└── e2e/                 # E2Eテスト（将来）
```

**Structure Decision**: Next.js 16 App Router の規約に従い、Route Groups でページを整理。Server Actions は `app/actions/` に集約。認証チェックは `(protected)/layout.tsx` で実施（`proxy.ts` は使用しない）。ポーカー固有のコンポーネント・ロジックを `components/hand/` と `lib/poker/` に分離。

## Complexity Tracking

> No constitution violations requiring justification.

## Security Considerations

| 対策 | 実装方針 |
|------|----------|
| 認証 | Supabase Auth (Google OAuth) |
| 認可 | Server Actions 内の認可ヘルパー（RLS 不使用） |
| CSRF | Server Actions のビルトイン保護 |
| XSS | WYSIWYG 出力を DOMPurify でサニタイズ |
| SQLi | Drizzle ORM のパラメータ化クエリ |
| 秘密情報 | Vercel 環境変数（クライアントに公開しない） |
| DBアクセス | サーバーのみ（service_role キー使用） |

## Supabase Auth Integration

### ユーザー連携

- `public.users.id` は `auth.users.id` を参照（UUID）
- `google_id` カラムは不要（`auth.identities` で管理）
- 新規ユーザー登録フロー:
  1. Google OAuth で Supabase Auth にサインイン
  2. `public.users` にレコードが存在するか確認
  3. 存在しない場合 → 登録画面で `user_id`, `display_name` を入力
  4. `public.users` に INSERT (`id = auth.uid()`)

### セッション管理

- Supabase Auth が JWT + refresh token を自動管理
- `@supabase/ssr` の `createServerClient` で Server Components/Actions 認証
- Cookie: `sb-<project-ref>-auth-token`
- セッション有効期間: 30日（アクティビティで自動延長）

### ログインフロー

- ログインページは不要。ヘッダーの「Googleでログイン」ボタンから直接 OAuth フロー開始
- `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })`
- Google アカウント選択後、`/auth/callback` にリダイレクト

### 登録状態の判定

| auth.users | public.users | 状態 | リダイレクト先 |
|------------|--------------|------|--------------|
| 存在しない | - | 未認証 | （ログインボタン表示） |
| 存在する | 存在しない | 認証済み・未登録 | `/register` |
| 存在する | userId/displayName なし | 認証済み・登録中断 | `/register` |
| 存在する | userId/displayName あり | 登録完了 | `/u/{userId}` |

### /register ページ

- **アクセス条件**: Google 認証済み（auth.users存在）かつ未登録（public.users不存在 or 情報未入力）
- **入力項目**:
  - `userId`: ユニークID（リアルタイム重複チェック）
  - `displayName`: 表示名
  - 利用規約に同意 checkbox（リンク: `/terms`）
  - プライバシーポリシーに同意 checkbox（リンク: `/privacy`）
- **登録済みユーザーがアクセス** → `/u/{userId}` にリダイレクト
- **未認証ユーザーがアクセス** → `/` にリダイレクト（ログインボタンを押してもらう）

### 中断ケースの処理

登録フォーム入力中にブラウザを閉じた場合:
- `auth.users`: 存在する（Google OAuth完了済み）
- `public.users`: 存在しない or 情報未入力
- 次回ログイン時 → `/auth/callback` → `/register` に遷移

詳細なフローは `contracts/routes.md` の「Auth Flow」セクションを参照。

## Environment Variables

| 変数名 | 用途 | 設定場所 |
|--------|------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase プロジェクトURL | Vercel 環境変数 (public) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 認証用キー（Auth のみ） | Vercel 環境変数 (public) |
| `SUPABASE_SERVICE_ROLE_KEY` | サーバー用キー（DB操作） | Vercel 環境変数 (secret) |
| `DATABASE_URL` | Pooler接続文字列 (port 6543) | Vercel 環境変数 (secret) |

**Note**: DBアクセスはサーバーのみ。クライアントは Server Actions 経由でのみデータにアクセス。

## UI States

### ローディング状態

- 各ページでスケルトンUIを表示
- API呼び出し中はボタン無効化 + スピナー表示

### 空状態

| 画面 | メッセージ | CTA |
|------|----------|-----|
| 自分のユーザーページ（投稿なし） | まだ投稿がありません | 最初の投稿を作成 |
| 他人のユーザーページ（公開投稿なし） | 公開されている投稿はありません | - |
| コメント（なし） | コメントはまだありません | - |
| フォロー中一覧（なし） | フォローしているユーザーはいません | - |

### エラー状態

- 通知コンポーネント（トースト）で統一表示
- フォーム検証エラーはフィールド直下に赤字表示
- ネットワークエラー時はリトライボタン表示

## Notifications

| アクション | フィードバック |
|-----------|---------------|
| 投稿保存成功 | トースト「保存しました」 |
| 投稿削除成功 | トースト「削除しました」+ リダイレクト |
| フォロー/解除 | ボタン状態即時更新（楽観的更新） |
| コメント投稿 | リストに追加（楽観的更新） |
| コメント削除 | リストから完全に削除 |
| 設定変更成功 | トースト「設定を保存しました」 |
| エラー発生 | トースト（赤）「エラーが発生しました」+ リトライ提案 |
