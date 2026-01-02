"use client";

import { Loader2, LogIn } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

const UserMenu = dynamic(
  () => import("@/components/layout/UserMenu").then((mod) => mod.UserMenu),
  {
    ssr: false,
    loading: () => (
      <Button variant="outline" size="icon" disabled>
        <Loader2 className="size-4 animate-spin" />
      </Button>
    ),
  },
);

interface HeaderProps {
  user: {
    authId: string;
    userId: string | null;
    displayName: string;
  } | null;
}

export function Header({ user }: HeaderProps) {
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
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link
          href={user?.userId ? `/u/${user.userId}` : "/home"}
          className="flex items-center gap-2 text-lg font-semibold"
        >
          Hand Review Note
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {user && <UserMenu user={user} />}
          {!user && (
            <Button onClick={handleGoogleLogin} disabled={isLoading}>
              <LogIn className="size-4" />
              Googleでログイン
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
