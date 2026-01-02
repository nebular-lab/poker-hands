"use client";

import { LogIn } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";

export function LoginDialog() {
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
    <Dialog>
      <DialogTrigger render={<Button />}>はじめる</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hand Review Noteをはじめる</DialogTitle>
          <DialogDescription>
            Googleアカウントでログインして、ハンドレビューを始めましょう
          </DialogDescription>
        </DialogHeader>
        <Button
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="w-full"
          size="lg"
        >
          <LogIn className="size-4" />
          Googleでログイン
        </Button>
      </DialogContent>
    </Dialog>
  );
}
