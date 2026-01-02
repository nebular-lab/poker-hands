import { describe, expect, it } from "vitest";
import {
  getActionOrderIndex,
  getPositionName,
  getPositionNamesForPlayerCount,
  getPositionNumber,
  getPostFlopActionOrder,
  getPostFlopActionOrderIndex,
  getValidPositions,
  isBlindPosition,
  isValidPlayerCount,
  isValidPosition,
} from "../positions";

describe("positions", () => {
  describe("getPositionName", () => {
    it("正しいポジション名を返す", () => {
      expect(getPositionName(0)).toBe("BTN");
      expect(getPositionName(1)).toBe("CO");
      expect(getPositionName(2)).toBe("HJ");
      expect(getPositionName(3)).toBe("LJ");
      expect(getPositionName(4)).toBe("MP");
      expect(getPositionName(5)).toBe("UTG+2");
      expect(getPositionName(6)).toBe("UTG+1");
      expect(getPositionName(7)).toBe("UTG");
      expect(getPositionName(8)).toBe("BB");
      expect(getPositionName(9)).toBe("SB");
    });

    it("無効なポジション番号はnullを返す", () => {
      expect(getPositionName(-1)).toBeNull();
      expect(getPositionName(10)).toBeNull();
      expect(getPositionName(0.5)).toBeNull();
    });
  });

  describe("getValidPositions", () => {
    it("2人：SB, BBのみ（BTNなし）", () => {
      expect(getValidPositions(2)).toEqual([9, 8]);
    });

    it("3人：BTN, SB, BB", () => {
      expect(getValidPositions(3)).toEqual([0, 9, 8]);
    });

    it("6人（6max）：UTG, HJ, CO, BTN, SB, BB", () => {
      expect(getValidPositions(6)).toEqual([7, 2, 1, 0, 9, 8]);
    });

    it("9人（9max）：UTG, UTG+1, MP, LJ, HJ, CO, BTN, SB, BB", () => {
      expect(getValidPositions(9)).toEqual([7, 6, 4, 3, 2, 1, 0, 9, 8]);
    });

    it("10人（フルリング）：すべてのポジション", () => {
      expect(getValidPositions(10)).toEqual([7, 6, 5, 4, 3, 2, 1, 0, 9, 8]);
    });

    it("無効なプレイヤー数は空配列を返す", () => {
      expect(getValidPositions(1)).toEqual([]);
      expect(getValidPositions(11)).toEqual([]);
      expect(getValidPositions(0)).toEqual([]);
    });
  });

  describe("isValidPosition", () => {
    it("6人ゲームでUTG(7)は有効", () => {
      expect(isValidPosition(7, 6)).toBe(true);
    });

    it("5人ゲームでUTG(7)は無効", () => {
      expect(isValidPosition(7, 5)).toBe(false);
    });

    it("全プレイヤー数でBB(8)は有効", () => {
      for (let count = 2; count <= 10; count++) {
        expect(isValidPosition(8, count)).toBe(true);
      }
    });

    it("全プレイヤー数でSB(9)は有効", () => {
      for (let count = 2; count <= 10; count++) {
        expect(isValidPosition(9, count)).toBe(true);
      }
    });

    it("2人ゲームでBTN(0)は無効", () => {
      expect(isValidPosition(0, 2)).toBe(false);
    });

    it("10人ゲームでUTG+2(5)は有効", () => {
      expect(isValidPosition(5, 10)).toBe(true);
    });

    it("9人ゲームでUTG+2(5)は無効", () => {
      expect(isValidPosition(5, 9)).toBe(false);
    });
  });

  describe("isValidPlayerCount", () => {
    it("2-10は有効", () => {
      for (let count = 2; count <= 10; count++) {
        expect(isValidPlayerCount(count)).toBe(true);
      }
    });

    it("2未満は無効", () => {
      expect(isValidPlayerCount(1)).toBe(false);
      expect(isValidPlayerCount(0)).toBe(false);
      expect(isValidPlayerCount(-1)).toBe(false);
    });

    it("10超は無効", () => {
      expect(isValidPlayerCount(11)).toBe(false);
    });

    it("小数は無効", () => {
      expect(isValidPlayerCount(5.5)).toBe(false);
    });
  });

  describe("getPositionNumber", () => {
    it("ポジション名からポジション番号を取得する", () => {
      expect(getPositionNumber("BTN")).toBe(0);
      expect(getPositionNumber("CO")).toBe(1);
      expect(getPositionNumber("UTG+1")).toBe(6);
      expect(getPositionNumber("UTG+2")).toBe(5);
      expect(getPositionNumber("BB")).toBe(8);
      expect(getPositionNumber("SB")).toBe(9);
    });

    it("大文字小文字を区別しない", () => {
      expect(getPositionNumber("btn")).toBe(0);
      expect(getPositionNumber("Btn")).toBe(0);
    });

    it("無効なポジション名はnullを返す", () => {
      expect(getPositionNumber("INVALID")).toBeNull();
      expect(getPositionNumber("")).toBeNull();
    });
  });

  describe("getActionOrderIndex", () => {
    it("6人ゲームでUTG(7)は最初にアクション（インデックス0）", () => {
      expect(getActionOrderIndex(7, 6)).toBe(0);
    });

    it("6人ゲームでBB(8)は最後にアクション（インデックス5）", () => {
      expect(getActionOrderIndex(8, 6)).toBe(5);
    });

    it("無効なポジションは-1を返す", () => {
      expect(getActionOrderIndex(7, 5)).toBe(-1); // UTGは5人ゲームでは無効
    });
  });

  describe("getPostFlopActionOrder", () => {
    it("ポストフロップではSBが最初にアクション", () => {
      const order = getPostFlopActionOrder(6);
      expect(order[0]).toBe(9); // SB
      expect(order[1]).toBe(8); // BB
    });

    it("無効なプレイヤー数は空配列を返す", () => {
      expect(getPostFlopActionOrder(1)).toEqual([]);
    });
  });

  describe("getPostFlopActionOrderIndex", () => {
    it("SBはポストフロップで最初（インデックス0）", () => {
      expect(getPostFlopActionOrderIndex(9, 6)).toBe(0);
    });

    it("BBはポストフロップで2番目（インデックス1）", () => {
      expect(getPostFlopActionOrderIndex(8, 6)).toBe(1);
    });
  });

  describe("isBlindPosition", () => {
    it("BB(8)とSB(9)はブラインドポジション", () => {
      expect(isBlindPosition(8)).toBe(true);
      expect(isBlindPosition(9)).toBe(true);
    });

    it("その他はブラインドポジションではない", () => {
      for (let pos = 0; pos <= 7; pos++) {
        expect(isBlindPosition(pos)).toBe(false);
      }
    });
  });

  describe("getPositionNamesForPlayerCount", () => {
    it("6人ゲームのポジション名を取得する", () => {
      const names = getPositionNamesForPlayerCount(6);
      expect(names).toEqual(["UTG", "HJ", "CO", "BTN", "SB", "BB"]);
    });

    it("2人ゲームのポジション名を取得する", () => {
      const names = getPositionNamesForPlayerCount(2);
      expect(names).toEqual(["SB", "BB"]);
    });
  });
});
