"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import type { PaginatedHands } from "@/app/actions/hands";
import { Button } from "@/components/ui/button";
import { HandCard } from "./HandCard";

interface HandListProps {
  data: PaginatedHands;
  currentPage: number;
  showAuthor?: boolean;
  isOwner?: boolean;
}

/**
 * HandList - ページネーション付きのハンドリストコンポーネント
 */
export function HandList({
  data,
  currentPage,
  showAuthor = false,
  isOwner = false,
}: HandListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (page === 1) {
      params.delete("page");
    } else {
      params.set("page", page.toString());
    }
    const queryString = params.toString();
    router.push(queryString ? `?${queryString}` : "");
  };

  if (data.hands.length === 0) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        まだ投稿がありません
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.hands.map((hand) => (
          <HandCard
            key={hand.id}
            hand={hand}
            showAuthor={showAuthor}
            isOwner={isOwner}
          />
        ))}
      </div>

      {/* ページネーション */}
      {(currentPage > 1 || data.hasMore) && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage <= 1}
          >
            <ChevronLeft className="h-4 w-4" />
            前へ
          </Button>
          <span className="px-4 text-sm text-muted-foreground">
            ページ {currentPage}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={!data.hasMore}
          >
            次へ
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
