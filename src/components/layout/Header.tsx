"use client";

import { LogIn, LogOut, Settings, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

interface HeaderProps {
  user: {
    authId: string;
    userId: string | null;
    displayName: string;
  } | null;
}

export function Header({ user }: HeaderProps) {
  const router = useRouter();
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

  const handleLogout = async () => {
    setIsLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const linkStyles =
    "inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 h-9 text-sm font-medium transition-all hover:bg-muted hover:text-foreground";

  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-semibold"
        >
          <span className="hidden sm:inline">PokerHandReview</span>
          <span className="sm:hidden">PHR</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {user ? (
            <>
              {user.userId && (
                <Link href={`/u/${user.userId}`} className={linkStyles}>
                  <User className="size-4" />
                  <span className="hidden sm:inline">{user.displayName}</span>
                </Link>
              )}
              <Link href="/settings" className={linkStyles}>
                <Settings className="size-4" />
                <span className="hidden sm:inline">Settings</span>
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                disabled={isLoading}
              >
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </>
          ) : (
            <Button onClick={handleGoogleLogin} disabled={isLoading}>
              <LogIn className="size-4" />
              <span className="hidden sm:inline">Googleでログイン</span>
              <span className="sm:hidden">Login</span>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
