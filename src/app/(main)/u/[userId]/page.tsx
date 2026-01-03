import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/app/actions/auth";
import { getUserHands } from "@/app/actions/hands";
import { getUser } from "@/app/actions/users";
import { CreateHandButton } from "@/components/hand/CreateHandButton";
import { HandList } from "@/components/hand/HandList";
import { Skeleton } from "@/components/ui/skeleton";

interface UserPageProps {
  params: Promise<{
    userId: string;
  }>;
  searchParams: Promise<{
    page?: string;
  }>;
}

export default async function UserPage({
  params,
  searchParams,
}: UserPageProps) {
  const { userId } = await params;
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  // ユーザー情報を取得
  const userResult = await getUser(userId);
  if (!userResult.success || !userResult.data) {
    notFound();
  }
  const user = userResult.data;

  // 現在のログインユーザーを取得
  const currentUserResult = await getCurrentUser();
  const isOwner =
    currentUserResult.success && currentUserResult.data?.userId === userId;

  // ハンド一覧を取得
  const handsResult = await getUserHands(userId, { page, pageSize: 12 });
  if (!handsResult.success) {
    throw new Error(handsResult.error.message);
  }
  const handsData = handsResult.data;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* ユーザー情報ヘッダー */}
      <div className="mb-8 flex items-start justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{user.displayName}</h1>
          <p className="text-muted-foreground">@{user.userId}</p>
        </div>
        {isOwner && <CreateHandButton userId={userId} />}
      </div>

      {/* ハンド一覧 */}
      <div>
        <h2 className="mb-4 text-xl font-semibold">
          投稿一覧
          {handsData.total > 0 && (
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              ({handsData.total}件)
            </span>
          )}
        </h2>
        <Suspense fallback={<HandListSkeleton />}>
          <HandList data={handsData} currentPage={page} isOwner={isOwner} />
        </Suspense>
      </div>
    </div>
  );
}

const SKELETON_IDS = ["s1", "s2", "s3", "s4", "s5", "s6"] as const;

function HandListSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {SKELETON_IDS.map((id) => (
        <Skeleton key={id} className="h-32 rounded-xl" />
      ))}
    </div>
  );
}
