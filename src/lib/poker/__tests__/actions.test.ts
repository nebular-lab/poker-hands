import { describe, expect, it } from "vitest";
import {
  ALL_ACTIONS,
  actionRequiresAmount,
  formatAction,
  formatAmount,
  getStreetSortOrder,
  isValidActionAmount,
  isValidActionType,
  isValidStreetType,
  parseActionString,
} from "../actions";

describe("actions", () => {
  describe("ALL_ACTIONS", () => {
    it("すべてのアクションタイプを含む", () => {
      expect(ALL_ACTIONS).toEqual([
        "fold",
        "check",
        "call",
        "bet",
        "raise",
        "allin",
      ]);
    });
  });

  describe("actionRequiresAmount", () => {
    it("fold/checkは金額不要", () => {
      expect(actionRequiresAmount("fold")).toBe(false);
      expect(actionRequiresAmount("check")).toBe(false);
    });

    it("call/bet/raise/allinは金額必要", () => {
      expect(actionRequiresAmount("call")).toBe(true);
      expect(actionRequiresAmount("bet")).toBe(true);
      expect(actionRequiresAmount("raise")).toBe(true);
      expect(actionRequiresAmount("allin")).toBe(true);
    });
  });

  describe("isValidActionType", () => {
    it("有効なアクションはtrueを返す", () => {
      for (const action of ALL_ACTIONS) {
        expect(isValidActionType(action)).toBe(true);
      }
    });

    it("無効なアクションはfalseを返す", () => {
      expect(isValidActionType("invalid")).toBe(false);
      expect(isValidActionType("")).toBe(false);
      expect(isValidActionType("FOLD")).toBe(false); // 大文字
    });
  });

  describe("isValidActionAmount", () => {
    it("fold/checkはnull/undefinedの金額が有効", () => {
      expect(isValidActionAmount("fold", null)).toBe(true);
      expect(isValidActionAmount("check", undefined)).toBe(true);
    });

    it("fold/checkは金額があると無効", () => {
      expect(isValidActionAmount("fold", 100)).toBe(false);
      expect(isValidActionAmount("check", 50)).toBe(false);
    });

    it("call/bet/raise/allinは正の金額が必要", () => {
      expect(isValidActionAmount("call", 50)).toBe(true);
      expect(isValidActionAmount("bet", 100)).toBe(true);
      expect(isValidActionAmount("raise", 200)).toBe(true);
      expect(isValidActionAmount("allin", 1000)).toBe(true);
    });

    it("call/bet/raise/allinはnull/0の金額が無効", () => {
      expect(isValidActionAmount("call", null)).toBe(false);
      expect(isValidActionAmount("bet", 0)).toBe(false);
      expect(isValidActionAmount("raise", undefined)).toBe(false);
    });
  });

  describe("isValidStreetType", () => {
    it("有効なストリートはtrueを返す", () => {
      expect(isValidStreetType("preflop")).toBe(true);
      expect(isValidStreetType("flop")).toBe(true);
      expect(isValidStreetType("turn")).toBe(true);
      expect(isValidStreetType("river")).toBe(true);
    });

    it("無効なストリートはfalseを返す", () => {
      expect(isValidStreetType("invalid")).toBe(false);
      expect(isValidStreetType("")).toBe(false);
    });
  });

  describe("getStreetSortOrder", () => {
    it("正しい順序インデックスを返す", () => {
      expect(getStreetSortOrder("preflop")).toBe(0);
      expect(getStreetSortOrder("flop")).toBe(1);
      expect(getStreetSortOrder("turn")).toBe(2);
      expect(getStreetSortOrder("river")).toBe(3);
    });

    it("無効なストリートは-1を返す", () => {
      expect(getStreetSortOrder("invalid")).toBe(-1);
    });
  });

  describe("formatAction", () => {
    it("fold/checkはそのまま表示", () => {
      expect(formatAction("fold")).toBe("Fold");
      expect(formatAction("check")).toBe("Check");
    });

    it("金額付きアクションは金額を表示", () => {
      expect(formatAction("bet", 50)).toBe("Bet 50");
      expect(formatAction("raise", 100)).toBe("Raise 100");
      expect(formatAction("call", 25.5)).toBe("Call 25.5");
    });

    it("単位を追加できる", () => {
      expect(formatAction("bet", 50, "BB")).toBe("Bet 50 BB");
      expect(formatAction("allin", 1000, "$")).toBe("All-in 1000 $");
    });
  });

  describe("formatAmount", () => {
    it("整数はそのまま表示", () => {
      expect(formatAmount(100)).toBe("100");
      expect(formatAmount(0)).toBe("0");
    });

    it("小数は末尾の0を除去", () => {
      expect(formatAmount(50.5)).toBe("50.5");
      expect(formatAmount(25.25)).toBe("25.25");
      expect(formatAmount(100.0)).toBe("100");
    });
  });

  describe("parseActionString", () => {
    it("金額なしアクションをパース", () => {
      expect(parseActionString("fold")).toEqual({
        action: "fold",
        amount: null,
      });
      expect(parseActionString("check")).toEqual({
        action: "check",
        amount: null,
      });
    });

    it("金額付きアクションをパース", () => {
      expect(parseActionString("bet 50")).toEqual({
        action: "bet",
        amount: 50,
      });
      expect(parseActionString("raise 100")).toEqual({
        action: "raise",
        amount: 100,
      });
      expect(parseActionString("call 25.5")).toEqual({
        action: "call",
        amount: 25.5,
      });
    });

    it("大文字小文字を区別しない", () => {
      expect(parseActionString("FOLD")).toEqual({
        action: "fold",
        amount: null,
      });
      expect(parseActionString("BET 50")).toEqual({
        action: "bet",
        amount: 50,
      });
    });

    it("無効な入力はnullを返す", () => {
      expect(parseActionString("")).toBeNull();
      expect(parseActionString("invalid")).toBeNull();
      expect(parseActionString("bet")).toBeNull(); // 金額必要
      expect(parseActionString("fold 50")).toBeNull(); // 金額不要
      expect(parseActionString("bet -50")).toBeNull(); // 負の金額
    });
  });
});
