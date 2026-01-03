"use client";

import { format } from "date-fns";
import { Eye, EyeOff, MoreVertical, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteHand, type HandSummary } from "@/app/actions/hands";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getPositionName } from "@/lib/poker/positions";
import { CardDisplay } from "./CardDisplay";

interface HandCardProps {
  hand: HandSummary;
  showAuthor?: boolean;
  isOwner?: boolean;
}

/**
 * HandCard - ハンド概要を表示するカードコンポーネント
 */
export function HandCard({
  hand,
  showAuthor = false,
  isOwner = false,
}: HandCardProps) {
  const router = useRouter();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const heroPositionName =
    hand.heroPosition !== null ? getPositionName(hand.heroPosition) : null;

  const potTypeTag = getPotTypeTag(hand.hasFlopOrLater, hand.preflopRaiseCount);

  const handleEdit = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    router.push(`/u/${hand.author.userId}/hands/${hand.id}/edit`);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const result = await deleteHand(hand.id);
      if (result.success) {
        setIsDeleteDialogOpen(false);
        router.refresh();
      } else {
        console.error("Failed to delete hand:", result.error);
      }
    } catch (error) {
      console.error("Failed to delete hand:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Link href={`/u/${hand.author.userId}/hands/${hand.id}`}>
        <Card
          size="sm"
          className="relative h-40 transition-colors hover:bg-muted/50"
        >
          {/* ドロップダウンメニュー */}
          {isOwner && (
            <div className="absolute right-2 top-2 z-10">
              <DropdownMenu>
                <DropdownMenuTrigger
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 cursor-pointer"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleEdit}>
                    <Pencil className="h-4 w-4" />
                    編集する
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={handleDeleteClick}
                  >
                    <Trash2 className="h-4 w-4" />
                    削除する
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}

          <CardHeader className="flex-1">
            <div className="space-y-2 pr-8">
              {/* 公開/非公開 */}
              {hand.visibility === "private" ? (
                <Badge variant="outline" className="gap-1 text-xs">
                  <EyeOff className="h-3 w-3" />
                  非公開
                </Badge>
              ) : (
                <Badge variant="outline" className="gap-1 text-xs">
                  <Eye className="h-3 w-3" />
                  公開
                </Badge>
              )}

              {/* ベットポット + ポジション */}
              <div className="flex min-h-5 items-center gap-1.5">
                {potTypeTag && (
                  <Badge variant="default" className="text-xs">
                    {potTypeTag}
                  </Badge>
                )}
                {heroPositionName && (
                  <Badge variant="secondary" className="text-xs">
                    {heroPositionName}
                  </Badge>
                )}
              </div>

              {/* カード情報 */}
              <div className="min-h-7">
                {(hand.heroHand || hand.board) && (
                  <CardDescription className="flex flex-wrap items-center gap-2">
                    {hand.heroHand && (
                      <CardDisplay cards={hand.heroHand} size="sm" />
                    )}
                    {hand.board && <CardDisplay cards={hand.board} size="sm" />}
                  </CardDescription>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="mt-auto">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              {showAuthor && <span>@{hand.author.userId}</span>}
              <span className={showAuthor ? "" : "ml-auto"}>
                {formatDate(hand.createdAt)}
              </span>
            </div>
          </CardContent>
        </Card>
      </Link>

      {/* 削除確認ダイアログ */}
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ハンドを削除しますか？</AlertDialogTitle>
            <AlertDialogDescription>
              この操作は取り消せません。ハンドに関連するすべてのデータが削除されます。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              キャンセル
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "削除中..." : "削除する"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/**
 * ポットタイプのタグを生成
 */
function getPotTypeTag(
  hasFlopOrLater: boolean,
  preflopRaiseCount: number,
): string | null {
  if (!hasFlopOrLater) {
    return preflopRaiseCount > 0 ? "Preflop" : null;
  }

  if (preflopRaiseCount === 0) {
    return "Limp";
  }

  return `${preflopRaiseCount + 1}BP`;
}

/**
 * 日付をyyyy/MM/dd形式でフォーマット
 */
function formatDate(date: Date): string {
  return format(date, "yyyy/MM/dd");
}
