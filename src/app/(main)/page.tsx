import { redirect } from "next/navigation";
import { checkUserRegistration } from "@/app/actions/auth";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function Home() {
  const result = await checkUserRegistration();

  if (result.success) {
    const { isAuthenticated, isRegistered, userId } = result.data;

    if (isAuthenticated && isRegistered && userId) {
      redirect(`/u/${userId}`);
    }

    if (isAuthenticated && !isRegistered) {
      redirect("/register");
    }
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
