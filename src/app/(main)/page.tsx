import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAuthenticatedUser } from "@/server/lib/auth";

export default async function Home() {
  const result = await getAuthenticatedUser();
  const user = result.success ? result.data : null;

  // 登録済みユーザーはユーザーページへ（ホームページ特有の振る舞い）
  if (user?.userId) {
    redirect(`/u/${user.userId}`);
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-4 sm:p-8">
      <div className="flex max-w-2xl flex-col items-center gap-8 text-center">
        <div className="space-y-4">
          <Badge variant="secondary" className="mb-2">
            No-Limit Hold&apos;em
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            hand review note
          </h1>
          <p className="text-lg text-muted-foreground sm:text-xl">
            NLHEのハンドレビューを投稿・共有できるサイト
          </p>
        </div>

        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>はじめる</CardTitle>
            <CardDescription>
              Googleアカウントでログインして、ハンドレビューを始めましょう
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              右上のボタンからGoogleでログインしてください
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
