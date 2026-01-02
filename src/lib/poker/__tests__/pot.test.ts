import { describe, expect, it } from "vitest";
import {
  COMMON_BET_SIZES,
  calculateBetFromPercentage,
  calculateBetSizePercentage,
  calculateInitialPot,
  calculatePotAfterActions,
  calculatePotOdds,
  calculateSPR,
  calculateTotalPot,
  formatPot,
} from "../pot";

describe("pot", () => {
  describe("calculateInitialPot", () => {
    it("SB + BB を計算する", () => {
      const pot = calculateInitialPot({
        smallBlind: 1,
        bigBlind: 2,
        playerCount: 6,
      });
      expect(pot).toBe(3);
    });

    it("SB + BB + (ante * playerCount) を計算する", () => {
      const pot = calculateInitialPot({
        smallBlind: 1,
        bigBlind: 2,
        ante: 0.5,
        playerCount: 6,
      });
      expect(pot).toBe(6); // 1 + 2 + (0.5 * 6) = 6
    });

    it("anteがnullの場合はSB + BBのみ", () => {
      const pot = calculateInitialPot({
        smallBlind: 5,
        bigBlind: 10,
        ante: null,
        playerCount: 9,
      });
      expect(pot).toBe(15);
    });

    it("anteが0の場合はSB + BBのみ", () => {
      const pot = calculateInitialPot({
        smallBlind: 5,
        bigBlind: 10,
        ante: 0,
        playerCount: 9,
      });
      expect(pot).toBe(15);
    });
  });

  describe("calculatePotAfterActions", () => {
    it("fold/checkはポットに追加しない", () => {
      const pot = calculatePotAfterActions(100, [
        { action: "fold" },
        { action: "check" },
      ]);
      expect(pot).toBe(100);
    });

    it("call/bet/raise/allinはポットに追加する", () => {
      const pot = calculatePotAfterActions(100, [
        { action: "bet", amount: 50 },
        { action: "call", amount: 50 },
      ]);
      expect(pot).toBe(200);
    });

    it("アクション順に計算する", () => {
      const pot = calculatePotAfterActions(10, [
        { action: "bet", amount: 10 },
        { action: "raise", amount: 30 },
        { action: "call", amount: 30 },
      ]);
      expect(pot).toBe(80); // 10 + 10 + 30 + 30
    });
  });

  describe("calculateTotalPot", () => {
    it("初期ポットとアクションを合わせて計算する", () => {
      const pot = calculateTotalPot(
        { smallBlind: 1, bigBlind: 2, playerCount: 6 },
        [
          { action: "bet", amount: 6 },
          { action: "call", amount: 6 },
        ],
      );
      expect(pot).toBe(15); // 3 + 6 + 6
    });
  });

  describe("calculatePotOdds", () => {
    it("ポットオッズを計算する", () => {
      // 100のポットに対して50コール = 50 / 150 = 33.33%
      const odds = calculatePotOdds(100, 50);
      expect(odds).toBeCloseTo(33.33, 1);
    });

    it("コール額0の場合は0%を返す", () => {
      expect(calculatePotOdds(100, 0)).toBe(0);
    });

    it("コール額が負の場合は0%を返す", () => {
      expect(calculatePotOdds(100, -10)).toBe(0);
    });
  });

  describe("calculateSPR", () => {
    it("SPRを計算する", () => {
      expect(calculateSPR(100, 50)).toBe(2);
      expect(calculateSPR(200, 100)).toBe(2);
    });

    it("ポットが0の場合はInfinityを返す", () => {
      expect(calculateSPR(100, 0)).toBe(Number.POSITIVE_INFINITY);
    });
  });

  describe("formatPot", () => {
    it("整数はそのまま表示する", () => {
      expect(formatPot(100)).toBe("100");
    });

    it("小数は2桁まで表示する", () => {
      expect(formatPot(100.5)).toBe("100.5");
      expect(formatPot(100.25)).toBe("100.25");
    });

    it("単位を追加できる", () => {
      expect(formatPot(100, "BB")).toBe("100 BB");
      expect(formatPot(50.5, "$")).toBe("50.5 $");
    });
  });

  describe("calculateBetSizePercentage", () => {
    it("ポットに対するベットサイズ%を計算する", () => {
      expect(calculateBetSizePercentage(50, 100)).toBe(50);
      expect(calculateBetSizePercentage(100, 100)).toBe(100);
      expect(calculateBetSizePercentage(150, 100)).toBe(150);
    });

    it("ポットが0の場合は0%を返す", () => {
      expect(calculateBetSizePercentage(50, 0)).toBe(0);
    });
  });

  describe("calculateBetFromPercentage", () => {
    it("ポット%からベット額を計算する", () => {
      expect(calculateBetFromPercentage(100, 0.5)).toBe(50);
      expect(calculateBetFromPercentage(100, 1.0)).toBe(100);
      expect(calculateBetFromPercentage(100, 0.33)).toBeCloseTo(33, 0);
    });
  });

  describe("COMMON_BET_SIZES", () => {
    it("一般的なベットサイズを定義している", () => {
      expect(COMMON_BET_SIZES.halfPot).toBe(0.5);
      expect(COMMON_BET_SIZES.fullPot).toBe(1.0);
      expect(COMMON_BET_SIZES.overbet).toBe(1.5);
    });
  });
});
