import { describe, expect, it } from "vitest";
import { createTestHand, createTestUser } from "@/test/db";
import {
  createMockAuthUser,
  generateTestUUID,
  setMockAuthUser,
} from "@/test/mocks/supabase";
import {
  createHand,
  deleteHand,
  getHandDetail,
  getUserHands,
  updateHand,
} from "./hands";

describe("hands actions", () => {
  describe("createHand", () => {
    it("未認証の場合はエラーを返す", async () => {
      setMockAuthUser(null);

      const result = await createHand();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("UNAUTHORIZED");
      }
    });

    it("未登録の場合はエラーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await createHand();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("FORBIDDEN");
      }
    });

    it("登録済みユーザーはprivate visibilityでハンドを作成できる", async () => {
      const authId = generateTestUUID();
      await createTestUser({
        id: authId,
        userId: "handcreator",
        displayName: "Hand Creator",
      });
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await createHand();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBeDefined();
      }
    });
  });

  describe("updateHand", () => {
    it("存在しないハンドの場合はエラーを返す", async () => {
      const authId = generateTestUUID();
      await createTestUser({
        id: authId,
        userId: "updater",
        displayName: "Updater",
      });
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await updateHand(generateTestUUID(), {
        visibility: "public",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("NOT_FOUND");
      }
    });

    it("オーナー以外はハンドを更新できない", async () => {
      // Create owner and hand
      const ownerId = generateTestUUID();
      await createTestUser({
        id: ownerId,
        userId: "owner",
        displayName: "Owner",
      });
      const hand = await createTestHand({
        authorId: ownerId,
        visibility: "private",
      });

      // Try to update as different user
      const otherUserId = generateTestUUID();
      await createTestUser({
        id: otherUserId,
        userId: "other",
        displayName: "Other",
      });
      const mockAuthUser = createMockAuthUser({ id: otherUserId });
      setMockAuthUser(mockAuthUser);

      const result = await updateHand(hand.id, { visibility: "public" });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("FORBIDDEN");
      }
    });

    it("オーナーはハンドを更新できる", async () => {
      const authId = generateTestUUID();
      await createTestUser({
        id: authId,
        userId: "updateowner",
        displayName: "Update Owner",
      });
      const hand = await createTestHand({
        authorId: authId,
        visibility: "private",
      });

      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await updateHand(hand.id, {
        visibility: "public",
        smallBlind: 1,
        bigBlind: 2,
        playerCount: 6,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.visibility).toBe("public");
        expect(result.data.smallBlind).toBe(1);
        expect(result.data.bigBlind).toBe(2);
        expect(result.data.playerCount).toBe(6);
      }
    });

    it("プレイヤー情報を更新できる", async () => {
      const authId = generateTestUUID();
      await createTestUser({
        id: authId,
        userId: "playerupdater",
        displayName: "Player Updater",
      });
      const hand = await createTestHand({
        authorId: authId,
        visibility: "private",
      });

      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await updateHand(hand.id, {
        players: [
          { position: 0, hand: "AcKs", initialStack: 100 },
          { position: 8, hand: null, initialStack: 100 },
        ],
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.players).toHaveLength(2);
        expect(result.data.players[0].position).toBe(0);
        expect(result.data.players[0].hand).toBe("AcKs");
      }
    });

    it("ストリート情報を更新できる", async () => {
      const authId = generateTestUUID();
      await createTestUser({
        id: authId,
        userId: "streetupdater",
        displayName: "Street Updater",
      });
      const hand = await createTestHand({
        authorId: authId,
        visibility: "private",
      });

      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await updateHand(hand.id, {
        streets: [
          {
            type: "preflop",
            board: null,
            actions: [
              { position: 7, action: "raise", amount: 6 },
              { position: 0, action: "call", amount: 6 },
            ],
          },
          {
            type: "flop",
            board: "AcKdQh",
            actions: [{ position: 7, action: "bet", amount: 10 }],
          },
        ],
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.streets).toHaveLength(2);
        expect(result.data.streets[0].type).toBe("preflop");
        expect(result.data.streets[0].actions).toHaveLength(2);
        expect(result.data.streets[1].type).toBe("flop");
        expect(result.data.streets[1].board).toBe("AcKdQh");
      }
    });
  });

  describe("deleteHand", () => {
    it("存在しないハンドの場合はエラーを返す", async () => {
      const authId = generateTestUUID();
      await createTestUser({
        id: authId,
        userId: "deleter",
        displayName: "Deleter",
      });
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await deleteHand(generateTestUUID());

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("NOT_FOUND");
      }
    });

    it("オーナー以外はハンドを削除できない", async () => {
      const ownerId = generateTestUUID();
      await createTestUser({
        id: ownerId,
        userId: "deleteowner",
        displayName: "Delete Owner",
      });
      const hand = await createTestHand({
        authorId: ownerId,
        visibility: "public",
      });

      const otherUserId = generateTestUUID();
      await createTestUser({
        id: otherUserId,
        userId: "deleteother",
        displayName: "Delete Other",
      });
      const mockAuthUser = createMockAuthUser({ id: otherUserId });
      setMockAuthUser(mockAuthUser);

      const result = await deleteHand(hand.id);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("FORBIDDEN");
      }
    });

    it("オーナーはハンドを削除できる", async () => {
      const authId = generateTestUUID();
      await createTestUser({
        id: authId,
        userId: "deleteuser",
        displayName: "Delete User",
      });
      const hand = await createTestHand({
        authorId: authId,
        visibility: "private",
      });

      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await deleteHand(hand.id);

      expect(result.success).toBe(true);

      // Verify deletion
      const getResult = await getHandDetail(hand.id);
      expect(getResult.success).toBe(false);
      if (!getResult.success) {
        expect(getResult.error.code).toBe("NOT_FOUND");
      }
    });
  });

  describe("getUserHands", () => {
    it("存在しないユーザーの場合はエラーを返す", async () => {
      const result = await getUserHands("nonexistentuser");

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("NOT_FOUND");
      }
    });

    it("オーナーは全てのハンド（private含む）を閲覧できる", async () => {
      const authId = generateTestUUID();
      await createTestUser({
        id: authId,
        userId: "handlistowner",
        displayName: "Hand List Owner",
      });
      await createTestHand({ authorId: authId, visibility: "private" });
      await createTestHand({ authorId: authId, visibility: "public" });

      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await getUserHands("handlistowner");

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.hands).toHaveLength(2);
        expect(result.data.total).toBe(2);
      }
    });

    it("他のユーザーはpublicハンドのみ閲覧できる", async () => {
      const ownerId = generateTestUUID();
      await createTestUser({
        id: ownerId,
        userId: "publichandowner",
        displayName: "Public Hand Owner",
      });
      await createTestHand({ authorId: ownerId, visibility: "private" });
      await createTestHand({ authorId: ownerId, visibility: "public" });

      const otherUserId = generateTestUUID();
      await createTestUser({
        id: otherUserId,
        userId: "publicviewer",
        displayName: "Public Viewer",
      });
      const mockAuthUser = createMockAuthUser({ id: otherUserId });
      setMockAuthUser(mockAuthUser);

      const result = await getUserHands("publichandowner");

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.hands).toHaveLength(1);
        expect(result.data.hands[0].visibility).toBe("public");
        expect(result.data.total).toBe(1);
      }
    });

    it("未認証ユーザーはpublicハンドのみ閲覧できる", async () => {
      const ownerId = generateTestUUID();
      await createTestUser({
        id: ownerId,
        userId: "publichandowner2",
        displayName: "Public Hand Owner 2",
      });
      await createTestHand({ authorId: ownerId, visibility: "private" });
      await createTestHand({ authorId: ownerId, visibility: "public" });

      setMockAuthUser(null);

      const result = await getUserHands("publichandowner2");

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.hands).toHaveLength(1);
        expect(result.data.hands[0].visibility).toBe("public");
      }
    });

    it("ページネーションが正しく動作する", async () => {
      const authId = generateTestUUID();
      await createTestUser({
        id: authId,
        userId: "paginationowner",
        displayName: "Pagination Owner",
      });
      // Create 5 hands
      for (let i = 0; i < 5; i++) {
        await createTestHand({ authorId: authId, visibility: "public" });
      }

      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await getUserHands("paginationowner", {
        page: 1,
        pageSize: 2,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.hands).toHaveLength(2);
        expect(result.data.hasMore).toBe(true);
        expect(result.data.total).toBe(5);
      }
    });
  });

  describe("getHandDetail", () => {
    it("存在しないハンドの場合はエラーを返す", async () => {
      const result = await getHandDetail(generateTestUUID());

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("NOT_FOUND");
      }
    });

    it("publicハンドは誰でも閲覧できる", async () => {
      const ownerId = generateTestUUID();
      await createTestUser({
        id: ownerId,
        userId: "publicdetailowner",
        displayName: "Public Detail Owner",
      });
      const hand = await createTestHand({
        authorId: ownerId,
        visibility: "public",
      });

      setMockAuthUser(null);

      const result = await getHandDetail(hand.id);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe(hand.id);
        expect(result.data.visibility).toBe("public");
      }
    });

    it("privateハンドはオーナーのみ閲覧できる", async () => {
      const ownerId = generateTestUUID();
      await createTestUser({
        id: ownerId,
        userId: "privatedetailowner",
        displayName: "Private Detail Owner",
      });
      const hand = await createTestHand({
        authorId: ownerId,
        visibility: "private",
      });

      // Other user tries to view
      const otherUserId = generateTestUUID();
      await createTestUser({
        id: otherUserId,
        userId: "privateviewer",
        displayName: "Private Viewer",
      });
      const mockAuthUser = createMockAuthUser({ id: otherUserId });
      setMockAuthUser(mockAuthUser);

      const result = await getHandDetail(hand.id);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("FORBIDDEN");
      }
    });

    it("オーナーはprivateハンドを閲覧できる", async () => {
      const authId = generateTestUUID();
      await createTestUser({
        id: authId,
        userId: "privatemyhand",
        displayName: "Private My Hand",
      });
      const hand = await createTestHand({
        authorId: authId,
        visibility: "private",
      });

      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await getHandDetail(hand.id);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe(hand.id);
        expect(result.data.visibility).toBe("private");
      }
    });
  });
});
