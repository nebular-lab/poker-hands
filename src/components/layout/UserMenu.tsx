"use client";

import { ClipboardList, LogOut, Settings, User } from "lucide-react";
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

interface UserMenuProps {
  user: {
    authId: string;
    userId: string | null;
    displayName: string;
  };
}

export function UserMenu({ user }: UserMenuProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogout = async () => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/home");
      router.refresh();
    } finally {
      setIsLoading(false);
    }
  };

  return (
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
            <p className="text-xs text-muted-foreground">@{user.userId}</p>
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
  );
}
