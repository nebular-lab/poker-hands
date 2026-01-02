"use client";

import { LogIn } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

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

        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>はじめる</CardTitle>
            <CardDescription>
              Googleアカウントでログインして、ハンドレビューを始めましょう
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full"
              size="lg"
            >
              <LogIn className="size-4" />
              Googleでログイン
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
