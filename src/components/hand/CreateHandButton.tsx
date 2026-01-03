"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createHand } from "@/app/actions/hands";
import { Button } from "@/components/ui/button";

interface CreateHandButtonProps {
  userId: string;
}

/**
 * CreateHandButton - 新規ハンド作成ボタン
 * クリックすると新しいハンドを作成し、編集ページにリダイレクト
 */
export function CreateHandButton({ userId }: CreateHandButtonProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleCreate = async () => {
    setIsLoading(true);
    try {
      const result = await createHand();
      if (result.success) {
        router.push(`/u/${userId}/hands/${result.data.id}/edit`);
      } else {
        console.error("Failed to create hand:", result.error);
        // TODO: エラートーストを表示
      }
    } catch (error) {
      console.error("Failed to create hand:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="icon-lg"
      className="cursor-pointer rounded-full"
      onClick={handleCreate}
      disabled={isLoading}
    >
      <Plus className="h-5 w-5" />
    </Button>
  );
}
