import { cn } from "@/lib/utils";

interface CardDisplayProps {
  /** カード文字列 (例: "AsKh", "AhKdQc") */
  cards: string;
  /** カードのサイズ */
  size?: "sm" | "md";
  className?: string;
}

interface SingleCardProps {
  rank: string;
  suit: string;
  size: "sm" | "md";
}

/**
 * スートに応じた背景色を返す
 * - スペード(s) → グレー
 * - ダイヤ(d) → 青
 * - クラブ(c) → 緑
 * - ハート(h) → 赤
 */
function getSuitColor(suit: string): string {
  switch (suit) {
    case "s":
      return "bg-gray-600 text-white";
    case "d":
      return "bg-blue-500 text-white";
    case "c":
      return "bg-green-600 text-white";
    case "h":
      return "bg-red-500 text-white";
    default:
      return "bg-gray-400 text-white";
  }
}

/**
 * 単一のカードを表示
 */
function SingleCard({ rank, suit, size }: SingleCardProps) {
  const sizeClasses = size === "sm" ? "w-5 h-7 text-xs" : "w-6 h-8 text-sm";

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded font-bold",
        sizeClasses,
        getSuitColor(suit),
      )}
    >
      {rank}
    </span>
  );
}

/**
 * カードを解析して配列に変換
 * 例: "AsKh" → [{ rank: "A", suit: "s" }, { rank: "K", suit: "h" }]
 */
function parseCards(cards: string): { rank: string; suit: string }[] {
  const cardPattern = /([2-9TJQKA])([cdhs])/g;
  const matches = cards.matchAll(cardPattern);

  return Array.from(matches, (match) => ({
    rank: match[1],
    suit: match[2],
  }));
}

/**
 * CardDisplay - カードを表示するコンポーネント
 * カード文字列を解析し、スートに応じた色で表示
 */
export function CardDisplay({
  cards,
  size = "sm",
  className,
}: CardDisplayProps) {
  const parsedCards = parseCards(cards);

  if (parsedCards.length === 0) {
    return null;
  }

  return (
    <span className={cn("inline-flex gap-0.5", className)}>
      {parsedCards.map((card, index) => (
        <SingleCard
          key={`${card.rank}${card.suit}-${index}`}
          rank={card.rank}
          suit={card.suit}
          size={size}
        />
      ))}
    </span>
  );
}
