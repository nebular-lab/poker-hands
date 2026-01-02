import Link from "next/link";
import { LoginDialog } from "@/components/auth/LoginDialog";
import { buttonVariants } from "@/components/ui/button";

interface SimpleHeaderProps {
  user: {
    userId: string | null;
  } | null;
}

export function SimpleHeader({ user }: SimpleHeaderProps) {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link
          href="/home"
          className="flex items-center gap-2 text-lg font-semibold"
        >
          Hand Review Note
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {user?.userId ? (
            <Link
              href={`/u/${user.userId}`}
              className={buttonVariants({ variant: "default" })}
            >
              自分のページへ
            </Link>
          ) : (
            <LoginDialog />
          )}
        </nav>
      </div>
    </header>
  );
}
