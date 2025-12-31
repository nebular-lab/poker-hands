# Research: ポーカーハンドレビュー共有サイト

**Date**: 2025-12-31
**Feature Branch**: `001-poker-hand-review`

## 1. Authentication: Supabase Auth

### Decision
**Supabase Auth** を使用してGoogle OAuth認証を実装する

### Rationale
- Supabase Auth は Google OAuth を含む複数プロバイダーをサポート
- セッション管理が組み込みで提供され、自前実装が不要
- JWT ベースで Cloudflare Workers からも利用可能
- Row Level Security (RLS) との統合でセキュアなデータアクセス
- 無料枠で十分な認証リクエスト数

### Alternatives Considered
| Alternative | Rejected Because |
|-------------|------------------|
| arctic + KV | セッション管理の自前実装が必要 |
| next-auth | Next.js 専用、TanStack Start 非対応 |
| Auth.js | Edge Runtime 対応が不完全 |
| 自前実装 | セキュリティリスク、開発工数 |

### Implementation Notes
- `@supabase/supabase-js` でクライアント作成
- `@supabase/ssr` でサーバーサイドセッション管理
- セッションは Supabase が自動管理（30日有効、自動リフレッシュ）
- Google OAuth は Supabase Dashboard で設定

---

## 2. Database: Supabase (PostgreSQL) + Drizzle ORM

### Decision
**Supabase** (PostgreSQL) をデータベースとして使用し、**Drizzle ORM** でスキーマ管理する

### Rationale
- Supabase は PostgreSQL ベースでフル機能のRDBMS
- Drizzle ORM は TypeScript-first で型安全、PostgreSQL 対応
- Supabase Auth との統合でユーザー管理が簡素化
- Row Level Security (RLS) でデータアクセス制御
- 無料枠で 500MB ストレージ、十分な初期段階の規模

### Alternatives Considered
| Alternative | Rejected Because |
|-------------|------------------|
| Cloudflare D1 | SQLite 制約、Supabase Auth との統合が困難 |
| PlanetScale | 無料プラン廃止 |
| Neon | Supabase の方が Auth 統合が優れる |
| Prisma | Edge Runtime 対応が限定的 |

### Implementation Notes
- Drizzle スキーマは `src/server/db/schema.ts` に定義
- `drizzle-orm/postgres-js` + `postgres` ドライバを使用
- マイグレーションは Drizzle Kit で管理
- Supabase の `auth.users` テーブルと連携

---

## 3. Session Management: Supabase Auth (Built-in)

### Decision
**Supabase Auth** の組み込みセッション管理を使用する

### Rationale
- セッション管理が完全に Supabase に委譲され、自前実装不要
- JWT + リフレッシュトークンによる安全なセッション
- サーバーサイドでも `@supabase/ssr` で簡単にセッション検証
- 自動リフレッシュで30日以上のセッション維持が可能

### Implementation Notes
- クライアント: `supabase.auth.getSession()` でセッション取得
- サーバー: `createServerClient` でリクエストごとにセッション検証
- Cookie ベースのセッション管理（HttpOnly, Secure）
- セッション有効期限は Supabase Dashboard で設定可能

---

## 4. WYSIWYG Editor

### Decision
**Tiptap** をWYSIWYGエディタとして使用する

### Rationale
- ProseMirror ベースで高い拡張性
- React 公式サポート
- 必要な機能（見出し、リスト、引用、太字、リンク）が標準で対応
- カスタムノード（カード記法変換）の実装が容易
- ヘッドレスUIで Tailwind CSS との親和性が高い

### Alternatives Considered
| Alternative | Rejected Because |
|-------------|------------------|
| Slate.js | 学習コストが高い、低レベルすぎる |
| Lexical (Meta) | エコシステムが発展途上 |
| react-quill | カスタマイズ性が低い |
| CKEditor | バンドルサイズが大きい |

### Implementation Notes
- `@tiptap/react`, `@tiptap/starter-kit` を使用
- カード記法（`Ac`, `Kh` など）はカスタム Tiptap Extension で実装
- 動画埋め込みは `@tiptap/extension-youtube` で対応

---

## 5. Card Notation Parsing

### Decision
カード記法のパース・表示ロジックを **自前実装** する

### Rationale
- ポーカーカード記法（`Ac`, `Kh`, `2d`, `Ts` など）は単純な正規表現で解析可能
- 既存ライブラリは過剰機能（ハンド評価など）が多い
- 表示はSVGまたはCSS/絵文字で軽量に実装可能
- エディタ内での即時変換にはカスタム実装が最適

### Implementation Notes
- 記法パターン: `/([2-9TJQKA])([cdhs])/gi`
- カード表示: スート別の色（♠♣黒、♥♦赤）+ ランク
- Tiptap カスタムノードで本文内の自動変換
- `src/lib/poker/cards.ts` に共通ロジックを配置

---

## 6. Pot Calculation Logic

### Decision
ポットサイズ計算ロジックを **自前実装** する

### Rationale
- 計算式が仕様で明確に定義されている
- 外部ライブラリ不要な単純な算術計算
- フロントエンド（リアルタイム表示）とバックエンド（検証）で共有可能

### Implementation Notes
計算式:
```
初期ポット = SB + BB + (アンティ × プレイヤー数)
```

- `src/lib/poker/pot.ts` に実装
- テストケースは仕様書の例を使用

---

## 7. Image/Video Embedding

### Decision
動画埋め込みは **YouTube のみ** をサポート、リンク埋め込みは **OGP プレビュー** を表示

### Rationale
- YouTube は Tiptap Extension で標準サポート
- OGP 取得は Server Function で実装可能
- 画像アップロードは MVP スコープ外（将来対応）

### Alternatives Considered
| Alternative | Rejected Because |
|-------------|------------------|
| 画像アップロード | Cloudflare R2 の設定が複雑、MVPでは過剰 |
| Vimeo/その他動画 | 利用頻度が低い、将来対応で十分 |

### Implementation Notes
- `@tiptap/extension-youtube` で iframe 埋め込み
- リンク埋め込み: Server Function で OGP メタデータ取得
- R2 画像アップロードは Phase 2 以降で検討

---

## 8. UI Component Strategy

### Decision
**Tailwind CSS v4** で直接スタイリング、コンポーネントライブラリは使用しない

### Rationale
- Tailwind CSS v4 はプロジェクトに既に設定済み
- 「しずかなインターネット」のようなシンプルで落ち着いたUIには高いカスタマイズ性が必要
- コンポーネントライブラリのオーバーヘッド回避
- 必要なコンポーネントは自前で作成（学習機会）

### Alternatives Considered
| Alternative | Rejected Because |
|-------------|------------------|
| shadcn/ui | Radix UI 依存、バンドルサイズ増加 |
| Headless UI | 必要なコンポーネントが限定的 |
| daisyUI | デザインの自由度が低下 |

### Implementation Notes
- `src/components/ui/` に基本コンポーネント（Button, Input, Card など）を配置
- デザイントークン（色、余白、フォント）は Tailwind 設定で管理
- Lucide React をアイコンに使用（既存依存）

---

## 9. Pagination Strategy

### Decision
**オフセットベースのページネーション** を採用

### Rationale
- 「50件ずつ表示」の要件にはオフセット方式が最もシンプル
- カーソルベースは無限スクロールに適するが、ページ送り UIには不向き
- 初期段階のデータ量ではオフセットのパフォーマンス問題は発生しない

### Implementation Notes
- SQL: `LIMIT 50 OFFSET (page - 1) * 50`
- URL: `/me?page=2`, `/u/{userId}?page=3`
- ページ番号表示: 1, 2, ... N 形式

---

## 10. Error Handling Strategy

### Decision
**Result 型パターン** でエラーハンドリングを統一する

### Rationale
- TypeScript の型システムでエラーケースを網羅
- 例外による制御フローの混乱を回避
- Server Functions の戻り値を統一フォーマットに

### Implementation Notes
```typescript
type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E };
```

- API レスポンス: `{ success: true, data: T }` または `{ success: false, error: { code, message } }`
- エラーコード: `USER_NOT_FOUND`, `INVALID_INPUT`, `UNAUTHORIZED` など
