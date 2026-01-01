import { describe, expect, it } from "vitest";
import { createTestUser } from "@/test/db";
import {
  createMockAuthUser,
  generateTestUUID,
  setMockAuthUser,
} from "@/test/mocks/supabase";
import {
  getAuthenticatedUser,
  requireAuth,
  requireOwner,
  requireRegistration,
} from "./auth";

describe("auth", () => {
  describe("getAuthenticatedUser", () => {
    it("未認証の場合はnullを返す", async () => {
      setMockAuthUser(null);

      const result = await getAuthenticatedUser();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBeNull();
      }
    });

    it("認証済みだが未登録の場合はuserIdがnullのユーザーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await getAuthenticatedUser();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toBeNull();
        expect(result.data?.authId).toBe(authId);
        expect(result.data?.userId).toBeNull();
        expect(result.data?.displayName).toBe("Test User");
      }
    });

    it("登録済みの場合はuserIdを含むユーザーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      await createTestUser({
        id: authId,
        userId: "testuser",
        displayName: "Registered User",
      });

      const result = await getAuthenticatedUser();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toBeNull();
        expect(result.data?.authId).toBe(authId);
        expect(result.data?.userId).toBe("testuser");
        expect(result.data?.displayName).toBe("Registered User");
      }
    });

    it("登録が未完了の場合はuserIdがnullのユーザーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      await createTestUser({
        id: authId,
        userId: null,
        displayName: "Incomplete User",
      });

      const result = await getAuthenticatedUser();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toBeNull();
        expect(result.data?.authId).toBe(authId);
        expect(result.data?.userId).toBeNull();
        expect(result.data?.displayName).toBe("Incomplete User");
      }
    });
  });

  describe("requireAuth", () => {
    it("未認証の場合はエラーを返す", async () => {
      setMockAuthUser(null);

      const result = await requireAuth();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("UNAUTHORIZED");
        expect(result.error.message).toBe("ログインが必要です");
      }
    });

    it("ログイン済みの場合は認証ユーザーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await requireAuth();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.authId).toBe(authId);
      }
    });
  });

  describe("requireRegistration", () => {
    it("未認証の場合はエラーを返す", async () => {
      setMockAuthUser(null);

      const result = await requireRegistration();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("UNAUTHORIZED");
      }
    });

    it("認証済みだが未登録の場合はエラーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await requireRegistration();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("FORBIDDEN");
        expect(result.error.message).toBe("ユーザー登録が完了していません");
      }
    });

    it("登録が未完了（userIdがnull）の場合はエラーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      await createTestUser({
        id: authId,
        userId: null,
        displayName: "Incomplete",
      });

      const result = await requireRegistration();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("FORBIDDEN");
      }
    });

    it("登録済みの場合は登録ユーザーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      await createTestUser({
        id: authId,
        userId: "fullyregistered",
        displayName: "Fully Registered",
      });

      const result = await requireRegistration();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.authId).toBe(authId);
        expect(result.data.userId).toBe("fullyregistered");
        expect(result.data.displayName).toBe("Fully Registered");
      }
    });
  });

  describe("requireOwner", () => {
    it("未認証の場合はエラーを返す", async () => {
      setMockAuthUser(null);

      const result = await requireOwner(generateTestUUID());

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("UNAUTHORIZED");
      }
    });

    it("認証済みだが未登録の場合はエラーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await requireOwner(authId);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("FORBIDDEN");
      }
    });

    it("リソースの所有者でない場合はエラーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      await createTestUser({
        id: authId,
        userId: "notowner",
        displayName: "Not Owner",
      });

      const differentOwnerId = generateTestUUID();
      const result = await requireOwner(differentOwnerId);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("FORBIDDEN");
        expect(result.error.message).toBe("この操作を行う権限がありません");
      }
    });

    it("リソースの所有者の場合はユーザーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      await createTestUser({
        id: authId,
        userId: "owner",
        displayName: "Owner",
      });

      const result = await requireOwner(authId);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.authId).toBe(authId);
        expect(result.data.userId).toBe("owner");
      }
    });
  });
});
