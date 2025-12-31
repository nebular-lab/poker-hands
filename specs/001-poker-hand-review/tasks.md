# Implementation Tasks: ポーカーハンドレビュー共有サイト

**Feature Branch**: `001-poker-hand-review`
**Generated**: 2026-01-01
**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

## Prerequisites

- [ ] Node.js 20+ installed
- [ ] pnpm installed
- [ ] Supabase project created
- [ ] Google OAuth credentials configured in Supabase

## Phase 0: Project Setup

### 0.1 Initialize Next.js 16 Project
- [ ] **0.1.1** Run `pnpm create next-app@latest` with TypeScript, App Router, Tailwind CSS v4
- [ ] **0.1.2** Configure TypeScript strict mode
- [ ] **0.1.3** Configure Biome for linting and formatting
- [ ] **0.1.4** Setup shadcn/ui with Tailwind CSS v4
- [ ] **0.1.5** Install Lucide React for icons

**Files**: `package.json`, `tsconfig.json`, `biome.json`, `src/styles.css`

### 0.2 Configure Supabase
- [ ] **0.2.1** Install `@supabase/supabase-js` and `@supabase/ssr`
- [ ] **0.2.2** Create Supabase client for browser (`src/lib/supabase/client.ts`)
- [ ] **0.2.3** Create Supabase client for server (`src/lib/supabase/server.ts`)
- [ ] **0.2.4** Configure environment variables (`.env.local.example`)

**Files**: `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `.env.local.example`

### 0.3 Setup Drizzle ORM
- [ ] **0.3.1** Install `drizzle-orm`, `drizzle-kit`, `postgres`
- [ ] **0.3.2** Create Drizzle config (`drizzle.config.ts`)
- [ ] **0.3.3** Create DB connection (`src/server/db/index.ts`)
- [ ] **0.3.4** Define schema (`src/server/db/schema.ts`) - users, follows, hands, players, streets, street_actions, comments
- [ ] **0.3.5** Generate initial migration
- [ ] **0.3.6** Add auth.users triggers (handle_new_user, handle_delete_user) to migration

**Files**: `drizzle.config.ts`, `src/server/db/index.ts`, `src/server/db/schema.ts`, `supabase/migrations/*.sql`

### 0.4 Setup Testing
- [ ] **0.4.1** Install Vitest and Testing Library
- [ ] **0.4.2** Configure Vitest (`vitest.config.ts`)
- [ ] **0.4.3** Create test setup file

**Files**: `vitest.config.ts`, `tests/setup.ts`

---

## Phase 1: User Story 2 - ユーザー登録・認証 (P1)

### 1.1 Common Types and Utilities
- [ ] **1.1.1** Create Result type (`src/lib/types/result.ts`)
- [ ] **1.1.2** Create auth helper (`src/server/lib/auth.ts`) - requireAuth, requireOwner, AuthError
- [ ] **1.1.3** Create poker types (`src/types/database.ts`) - Position, PositionName, etc.

**Files**: `src/lib/types/result.ts`, `src/server/lib/auth.ts`, `src/types/database.ts`

### 1.2 Layout and Header
- [ ] **1.2.1** Create root layout (`src/app/layout.tsx`) with providers
- [ ] **1.2.2** Create header component (`src/components/layout/Header.tsx`) with Google login button
- [ ] **1.2.3** Create footer component (`src/components/layout/Footer.tsx`)

**Files**: `src/app/layout.tsx`, `src/components/layout/Header.tsx`, `src/components/layout/Footer.tsx`

### 1.3 Auth Server Actions
- [ ] **1.3.1** Create `getCurrentUser` action
- [ ] **1.3.2** Create `checkUserRegistration` action
- [ ] **1.3.3** Create `logout` action

**Files**: `src/app/actions/auth.ts`

**Tests**:
- [ ] `checkUserRegistration` returns `isRegistered: false` for new auth user
- [ ] `checkUserRegistration` returns `isRegistered: true` for registered user

### 1.4 User Server Actions
- [ ] **1.4.1** Create `registerUser` action with userId, displayName, termsAgreed, privacyAgreed
- [ ] **1.4.2** Create `checkUserId` action for real-time uniqueness check
- [ ] **1.4.3** Create `getUser` action

**Files**: `src/app/actions/users.ts`

**Tests**:
- [ ] `registerUser` creates user in public.users
- [ ] `registerUser` rejects duplicate userId
- [ ] `checkUserId` returns available: true for unused userId

### 1.5 Auth Pages
- [ ] **1.5.1** Create landing page (`src/app/(public)/page.tsx`) with redirect logic
- [ ] **1.5.2** Create OAuth callback page (`src/app/auth/callback/page.tsx`)
- [ ] **1.5.3** Create register page (`src/app/(auth)/register/page.tsx`)
- [ ] **1.5.4** Create RegisterForm component with userId input, displayName input, checkbox for terms/privacy

**Files**: `src/app/(public)/page.tsx`, `src/app/auth/callback/page.tsx`, `src/app/(auth)/register/page.tsx`, `src/components/auth/RegisterForm.tsx`

### 1.6 Protected Layout
- [ ] **1.6.1** Create protected layout (`src/app/(protected)/layout.tsx`) with auth check

**Files**: `src/app/(protected)/layout.tsx`

### 1.7 Static Pages
- [ ] **1.7.1** Create about page (`src/app/(public)/about/page.tsx`)
- [ ] **1.7.2** Create terms page (`src/app/(public)/terms/page.tsx`)
- [ ] **1.7.3** Create privacy page (`src/app/(public)/privacy/page.tsx`)

**Files**: `src/app/(public)/about/page.tsx`, `src/app/(public)/terms/page.tsx`, `src/app/(public)/privacy/page.tsx`

**Acceptance Tests (User Story 2)**:
- [ ] AC-2.1: Google login button redirects to Google account selection
- [ ] AC-2.2: New user redirected to /register after OAuth
- [ ] AC-2.3: Registered user redirected to /u/{userId}
- [ ] AC-2.4: Duplicate userId shows error
- [ ] AC-2.5: Registration requires terms and privacy checkboxes

---

## Phase 2: User Story 1 - ハンドレビュー投稿・閲覧 (P1)

### 2.1 Poker Utilities
- [ ] **2.1.1** Create card utilities (`src/lib/poker/cards.ts`) - card parsing, validation
- [ ] **2.1.2** Create position utilities (`src/lib/poker/positions.ts`) - POSITION_NAMES, VALID_POSITIONS, getPositionName, isValidPosition
- [ ] **2.1.3** Create action types (`src/lib/poker/actions.ts`)
- [ ] **2.1.4** Create pot calculation (`src/lib/poker/pot.ts`)

**Files**: `src/lib/poker/cards.ts`, `src/lib/poker/positions.ts`, `src/lib/poker/actions.ts`, `src/lib/poker/pot.ts`

**Tests**:
- [ ] Card parsing correctly handles all 52 cards
- [ ] Position validation based on player count
- [ ] Pot calculation: SB + BB + (ante * playerCount)

### 2.2 Hand Server Actions
- [ ] **2.2.1** Create `createHand` action (creates empty hand)
- [ ] **2.2.2** Create `updateHand` action with validation
- [ ] **2.2.3** Create `deleteHand` action
- [ ] **2.2.4** Create `getUserHands` action with pagination
- [ ] **2.2.5** Create `getHandDetail` action

**Files**: `src/app/actions/hands.ts`

**Tests**:
- [ ] `createHand` creates hand with private visibility
- [ ] `updateHand` validates owner permission
- [ ] `getUserHands` returns paginated results
- [ ] `getUserHands` hides private hands from other users

### 2.3 User Page
- [ ] **2.3.1** Create user page (`src/app/(public)/u/[userId]/page.tsx`)
- [ ] **2.3.2** Create HandList component with pagination
- [ ] **2.3.3** Create HandCard component (summary view)
- [ ] **2.3.4** Create "Create" button for owner

**Files**: `src/app/(public)/u/[userId]/page.tsx`, `src/components/hand/HandList.tsx`, `src/components/hand/HandCard.tsx`

### 2.4 Hand Detail Page
- [ ] **2.4.1** Create hand detail page (`src/app/(public)/u/[userId]/hands/[handId]/page.tsx`)
- [ ] **2.4.2** Create HandViewer component
- [ ] **2.4.3** Create CardDisplay component
- [ ] **2.4.4** Create StreetViewer component
- [ ] **2.4.5** Create ActionViewer component

**Files**: `src/app/(public)/u/[userId]/hands/[handId]/page.tsx`, `src/components/hand/HandViewer.tsx`, `src/components/hand/CardDisplay.tsx`, `src/components/hand/StreetViewer.tsx`, `src/components/hand/ActionViewer.tsx`

### 2.5 Hand Edit Page
- [ ] **2.5.1** Create hand edit page (`src/app/(protected)/u/[userId]/hands/[handId]/edit/page.tsx`)
- [ ] **2.5.2** Create GameSettingsForm component (SB/BB/ante/unit/playerCount)
- [ ] **2.5.3** Create CardPicker component (52-card grid)
- [ ] **2.5.4** Create PositionSelector component
- [ ] **2.5.5** Create PlayerEditor component (hand + initial stack per position)
- [ ] **2.5.6** Create StreetEditor component
- [ ] **2.5.7** Create ActionInput component
- [ ] **2.5.8** Create VisibilityToggle component
- [ ] **2.5.9** Create DeleteButton with confirmation dialog

**Files**: `src/app/(protected)/u/[userId]/hands/[handId]/edit/page.tsx`, `src/components/hand/GameSettingsForm.tsx`, `src/components/hand/CardPicker.tsx`, `src/components/hand/PositionSelector.tsx`, `src/components/hand/PlayerEditor.tsx`, `src/components/hand/StreetEditor.tsx`, `src/components/hand/ActionInput.tsx`, `src/components/hand/VisibilityToggle.tsx`, `src/components/hand/DeleteButton.tsx`

### 2.6 User Settings (LocalStorage)
- [ ] **2.6.1** Create useUserSettings hook (`src/hooks/use-user-settings.ts`)
- [ ] **2.6.2** Integrate with GameSettingsForm for default values

**Files**: `src/hooks/use-user-settings.ts`, `src/lib/storage/settings.ts`

**Acceptance Tests (User Story 1)**:
- [ ] AC-1.1: Create button creates empty hand and redirects to edit
- [ ] AC-1.2: Game settings update pot calculation
- [ ] AC-1.3: Hero position and hand can be selected
- [ ] AC-1.4: Street actions update pot size
- [ ] AC-1.5: Public visibility allows anyone to view
- [ ] AC-1.6: Delete button removes hand and redirects

---

## Phase 3: User Story 5 - 本文エディタ (P2)

### 3.1 TipTap Editor
- [ ] **3.1.1** Install TipTap packages (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-link`, `@tiptap/extension-youtube`)
- [ ] **3.1.2** Create TipTap Editor component (`src/components/editor/TipTapEditor.tsx`)
- [ ] **3.1.3** Create toolbar with formatting buttons
- [ ] **3.1.4** Create custom card notation extension
- [ ] **3.1.5** Integrate with hand edit page (blur to save)

**Files**: `src/components/editor/TipTapEditor.tsx`, `src/components/editor/EditorToolbar.tsx`, `src/components/editor/CardNotationExtension.tsx`

### 3.2 Body Viewer
- [ ] **3.2.1** Create BodyViewer component for hand detail page
- [ ] **3.2.2** Integrate DOMPurify for XSS protection

**Files**: `src/components/editor/BodyViewer.tsx`

**Acceptance Tests (User Story 5)**:
- [ ] AC-5.1: WYSIWYG editor shows real-time preview
- [ ] AC-5.2: Formatting (heading, list, bold, quote) works
- [ ] AC-5.3: Card notation (Ac, Kh) converts to visual cards
- [ ] AC-5.4: Link and video embedding works

---

## Phase 4: User Story 4 - コメント機能 (P2)

### 4.1 Comment Server Actions
- [ ] **4.1.1** Create `createComment` action
- [ ] **4.1.2** Create `getComments` action
- [ ] **4.1.3** Create `updateComment` action
- [ ] **4.1.4** Create `deleteComment` action

**Files**: `src/app/actions/comments.ts`

**Tests**:
- [ ] `createComment` requires login
- [ ] `createComment` only works on public hands
- [ ] `updateComment` validates owner permission
- [ ] `deleteComment` removes comment completely

### 4.2 Comment Components
- [ ] **4.2.1** Create CommentList component (oldest first)
- [ ] **4.2.2** Create CommentItem component with edit/delete for owner
- [ ] **4.2.3** Create CommentForm component
- [ ] **4.2.4** Integrate with hand detail page

**Files**: `src/components/comment/CommentList.tsx`, `src/components/comment/CommentItem.tsx`, `src/components/comment/CommentForm.tsx`

**Acceptance Tests (User Story 4)**:
- [ ] AC-4.1: Comment submission adds to list
- [ ] AC-4.2: Edit button allows content update
- [ ] AC-4.3: Delete button removes comment

---

## Phase 5: User Story 3 - フォロー機能 (P2)

### 5.1 Follow Server Actions
- [ ] **5.1.1** Create `followUser` action
- [ ] **5.1.2** Create `unfollowUser` action
- [ ] **5.1.3** Create `getFollowing` action with pagination

**Files**: `src/app/actions/follows.ts`

**Tests**:
- [ ] `followUser` prevents self-follow
- [ ] `followUser` creates follow relationship
- [ ] `unfollowUser` removes follow relationship
- [ ] `getFollowing` returns paginated list

### 5.2 Follow Components
- [ ] **5.2.1** Create FollowButton component (optimistic update)
- [ ] **5.2.2** Integrate with user page

**Files**: `src/components/follow/FollowButton.tsx`

### 5.3 Following List Page
- [ ] **5.3.1** Create following users page (`src/app/(protected)/settings/following-users/page.tsx`)
- [ ] **5.3.2** Create FollowingList component with unfollow button

**Files**: `src/app/(protected)/settings/following-users/page.tsx`, `src/components/follow/FollowingList.tsx`

**Acceptance Tests (User Story 3)**:
- [ ] AC-3.1: Follow button follows user
- [ ] AC-3.2: Following list shows followed users
- [ ] AC-3.3: Unfollow removes from list

---

## Phase 6: User Story 6 - アカウント設定・削除 (P3)

### 6.1 Settings Server Actions
- [ ] **6.1.1** Create `updateDisplayName` action
- [ ] **6.1.2** Create `deleteAccount` action

**Files**: `src/app/actions/users.ts` (add to existing)

**Tests**:
- [ ] `updateDisplayName` validates length (1-20 chars)
- [ ] `deleteAccount` removes all user data

### 6.2 Settings Pages
- [ ] **6.2.1** Create settings page (`src/app/(protected)/settings/page.tsx`)
- [ ] **6.2.2** Create DisplayNameForm component
- [ ] **6.2.3** Create LogoutButton component
- [ ] **6.2.4** Create delete account page (`src/app/(protected)/settings/delete-user/page.tsx`)
- [ ] **6.2.5** Create DeleteAccountButton component

**Files**: `src/app/(protected)/settings/page.tsx`, `src/components/settings/DisplayNameForm.tsx`, `src/components/settings/LogoutButton.tsx`, `src/app/(protected)/settings/delete-user/page.tsx`, `src/components/settings/DeleteAccountButton.tsx`

**Acceptance Tests (User Story 6)**:
- [ ] AC-6.1: Display name update reflects everywhere
- [ ] AC-6.2: Logout redirects to landing page
- [ ] AC-6.3: Account deletion removes all data

---

## Phase 7: Polish and Integration

### 7.1 UI States
- [ ] **7.1.1** Create skeleton loading components
- [ ] **7.1.2** Create empty state components
- [ ] **7.1.3** Create toast notification system (using sonner)
- [ ] **7.1.4** Create error boundary components

**Files**: `src/components/ui/Skeleton.tsx`, `src/components/ui/EmptyState.tsx`, `src/components/ui/Toast.tsx`

### 7.2 Pagination Component
- [ ] **7.2.1** Create Pagination component
- [ ] **7.2.2** Integrate with HandList and FollowingList

**Files**: `src/components/ui/Pagination.tsx`

### 7.3 Final Integration Tests
- [ ] **7.3.1** End-to-end test: User registration flow
- [ ] **7.3.2** End-to-end test: Hand creation and viewing
- [ ] **7.3.3** End-to-end test: Comment interaction
- [ ] **7.3.4** End-to-end test: Follow/unfollow

---

## Deployment Checklist

- [ ] Configure Vercel project
- [ ] Set environment variables in Vercel
- [ ] Run database migrations on Supabase
- [ ] Configure Google OAuth redirect URIs for production
- [ ] Verify all acceptance tests pass
- [ ] Test on mobile devices
