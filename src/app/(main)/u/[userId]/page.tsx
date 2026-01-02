import { notFound } from "next/navigation";
import { getUser } from "@/app/actions/users";

interface UserPageProps {
  params: Promise<{
    userId: string;
  }>;
}

export default async function UserPage({ params }: UserPageProps) {
  const { userId } = await params;
  const result = await getUser(userId);

  if (!result.success || !result.data) {
    notFound();
  }

  const user = result.data;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{user.displayName}</h1>
        <p className="text-muted-foreground">@{user.userId}</p>
        <p className="text-sm text-muted-foreground">
          登録日: {user.createdAt.toLocaleDateString("ja-JP")}
        </p>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-semibold">投稿一覧</h2>
        <p className="mt-4 text-muted-foreground">まだ投稿がありません</p>
      </div>
    </div>
  );
}
