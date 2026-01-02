import { redirect } from "next/navigation";
import { LoginDialog } from "@/components/auth/LoginDialog";
import { Badge } from "@/components/ui/badge";
import { getAuthenticatedUser } from "@/server/lib/auth";

export default async function HomePage() {
  const userResult = await getAuthenticatedUser();
  const user = userResult.success ? userResult.data : null;

  // 認証済み＋未登録 → 登録ページへ
  if (user && !user.userId) {
    redirect("/register");
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-4 sm:p-8">
      <div className="flex max-w-2xl flex-col items-center gap-8 text-center">
        <div className="space-y-4">
          <Badge variant="secondary" className="mb-2">
            No-Limit Hold&apos;em
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Hand Review Note
          </h1>
          <p className="text-lg text-muted-foreground sm:text-xl">
            NLHEのハンドレビューを投稿・共有できるサイト
          </p>
        </div>

        {!user && <LoginDialog />}
      </div>
    </div>
  );
}
