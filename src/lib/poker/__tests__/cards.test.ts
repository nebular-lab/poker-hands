import { describe, expect, it } from "vitest";
import {
  ALL_CARDS,
  formatCard,
  formatHoleCards,
  getRankValue,
  isValidCard,
  isValidFlop,
  isValidHoleCards,
  isValidTurnOrRiver,
  parseBoard,
  parseCard,
  parseHoleCards,
} from "../cards";

describe("cards", () => {
  describe("ALL_CARDS", () => {
    it("すべての52枚のカードを含む", () => {
      expect(ALL_CARDS).toHaveLength(52);
    });

    it("重複がない", () => {
      const uniqueCards = new Set(ALL_CARDS);
      expect(uniqueCards.size).toBe(52);
    });

    it("すべてのランクとスートの組み合わせを含む", () => {
      const ranks = [
        "A",
        "K",
        "Q",
        "J",
        "T",
        "9",
        "8",
        "7",
        "6",
        "5",
        "4",
        "3",
        "2",
      ];
      const suits = ["s", "h", "d", "c"];

      for (const rank of ranks) {
        for (const suit of suits) {
          expect(ALL_CARDS).toContain(`${rank}${suit}`);
        }
      }
    });
  });

  describe("parseCard", () => {
    it("有効なカードをパースする", () => {
      expect(parseCard("As")).toEqual({ rank: "A", suit: "s" });
      expect(parseCard("Kh")).toEqual({ rank: "K", suit: "h" });
      expect(parseCard("Td")).toEqual({ rank: "T", suit: "d" });
      expect(parseCard("2c")).toEqual({ rank: "2", suit: "c" });
    });

    it("無効なカードはnullを返す", () => {
      expect(parseCard("")).toBeNull();
      expect(parseCard("A")).toBeNull();
      expect(parseCard("Ax")).toBeNull();
      expect(parseCard("1s")).toBeNull();
      expect(parseCard("AsKh")).toBeNull();
      expect(parseCard("as")).toBeNull(); // 小文字のランク
    });
  });

  describe("isValidCard", () => {
    it("有効なカードはtrueを返す", () => {
      expect(isValidCard("As")).toBe(true);
      expect(isValidCard("2c")).toBe(true);
      expect(isValidCard("Th")).toBe(true);
    });

    it("無効なカードはfalseを返す", () => {
      expect(isValidCard("")).toBe(false);
      expect(isValidCard("Ax")).toBe(false);
      expect(isValidCard("1s")).toBe(false);
    });
  });

  describe("parseHoleCards", () => {
    it("有効なホールカードをパースする", () => {
      const result = parseHoleCards("AcKs");
      expect(result).toEqual([
        { rank: "A", suit: "c" },
        { rank: "K", suit: "s" },
      ]);
    });

    it("ペアもパースできる", () => {
      const result = parseHoleCards("QhQd");
      expect(result).toEqual([
        { rank: "Q", suit: "h" },
        { rank: "Q", suit: "d" },
      ]);
    });

    it("同じカードの重複はnullを返す", () => {
      expect(parseHoleCards("AsAs")).toBeNull();
    });

    it("無効なホールカードはnullを返す", () => {
      expect(parseHoleCards("")).toBeNull();
      expect(parseHoleCards("Ac")).toBeNull();
      expect(parseHoleCards("AcKsQh")).toBeNull();
    });
  });

  describe("isValidHoleCards", () => {
    it("有効なホールカードはtrueを返す", () => {
      expect(isValidHoleCards("AcKs")).toBe(true);
      expect(isValidHoleCards("7h7d")).toBe(true);
    });

    it("無効なホールカードはfalseを返す", () => {
      expect(isValidHoleCards("AsAs")).toBe(false);
      expect(isValidHoleCards("Ac")).toBe(false);
    });
  });

  describe("parseBoard", () => {
    it("フロップ（3枚）をパースする", () => {
      const result = parseBoard("KsQh7d");
      expect(result).toEqual([
        { rank: "K", suit: "s" },
        { rank: "Q", suit: "h" },
        { rank: "7", suit: "d" },
      ]);
    });

    it("ターン（1枚）をパースする", () => {
      const result = parseBoard("4c");
      expect(result).toEqual([{ rank: "4", suit: "c" }]);
    });

    it("重複カードはnullを返す", () => {
      expect(parseBoard("KsKsQh")).toBeNull();
    });

    it("空文字列はnullを返す", () => {
      expect(parseBoard("")).toBeNull();
    });

    it("奇数文字数はnullを返す", () => {
      expect(parseBoard("KsQ")).toBeNull();
    });
  });

  describe("isValidFlop", () => {
    it("有効なフロップはtrueを返す", () => {
      expect(isValidFlop("KsQh7d")).toBe(true);
      expect(isValidFlop("AcAdAs")).toBe(true); // 3エースでもスートが異なれば有効
    });

    it("同じカードが重複するフロップはfalseを返す", () => {
      expect(isValidFlop("AcAcKs")).toBe(false); // 同じカード（Ac）が重複
    });

    it("3枚でないカードはfalseを返す", () => {
      expect(isValidFlop("Ks")).toBe(false);
      expect(isValidFlop("KsQh")).toBe(false);
      expect(isValidFlop("KsQh7d4c")).toBe(false);
    });
  });

  describe("isValidTurnOrRiver", () => {
    it("有効な1枚のカードはtrueを返す", () => {
      expect(isValidTurnOrRiver("4c")).toBe(true);
      expect(isValidTurnOrRiver("Jh")).toBe(true);
    });

    it("複数枚はfalseを返す", () => {
      expect(isValidTurnOrRiver("4c5d")).toBe(false);
    });
  });

  describe("getRankValue", () => {
    it("正しいランク値を返す", () => {
      expect(getRankValue("A")).toBe(14);
      expect(getRankValue("K")).toBe(13);
      expect(getRankValue("Q")).toBe(12);
      expect(getRankValue("J")).toBe(11);
      expect(getRankValue("T")).toBe(10);
      expect(getRankValue("9")).toBe(9);
      expect(getRankValue("2")).toBe(2);
    });
  });

  describe("formatCard", () => {
    it("カードをUnicodeスートシンボルでフォーマットする", () => {
      expect(formatCard("As")).toBe("A♠");
      expect(formatCard("Kh")).toBe("K♥");
      expect(formatCard("Qd")).toBe("Q♦");
      expect(formatCard("Jc")).toBe("J♣");
    });
  });

  describe("formatHoleCards", () => {
    it("ホールカードをフォーマットする", () => {
      expect(formatHoleCards("AcKs")).toBe("A♣K♠");
      expect(formatHoleCards("QhQd")).toBe("Q♥Q♦");
    });

    it("無効なホールカードはそのまま返す", () => {
      expect(formatHoleCards("invalid")).toBe("invalid");
    });
  });
});
