"use client";

import { ClipboardList, LogIn, LogOut, Settings, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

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
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/");
      router.refresh();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-semibold"
        >
          Hand Review Note
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={(props) => (
                  <Button {...props} variant="outline" size="icon">
                    <User className="size-4" />
                  </Button>
                )}
              />
              <DropdownMenuContent align="end" className="min-w-48">
                <div className="px-2 py-1.5">
                  <p className="text-sm font-medium">{user.displayName}</p>
                  {user.userId && (
                    <p className="text-xs text-muted-foreground">
                      @{user.userId}
                    </p>
                  )}
                </div>
                <DropdownMenuSeparator />
                {user.userId && (
                  <DropdownMenuItem
                    render={({ className, ...props }) => (
                      <Link
                        {...props}
                        href={`/u/${user.userId}`}
                        className={cn(className, "whitespace-nowrap")}
                      >
                        <ClipboardList className="size-4" />
                        ハンドレビューの管理
                      </Link>
                    )}
                  />
                )}
                <DropdownMenuItem
                  render={(props) => (
                    <Link {...props} href="/settings">
                      <Settings className="size-4" />
                      設定
                    </Link>
                  )}
                />
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} disabled={isLoading}>
                  <LogOut className="size-4" />
                  ログアウト
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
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
