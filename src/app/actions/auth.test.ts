import { describe, expect, it } from "vitest";
import { createTestUser } from "@/test/db";
import {
  createMockAuthUser,
  generateTestUUID,
  setMockAuthUser,
} from "@/test/mocks/supabase";
import { checkUserRegistration, getCurrentUser } from "./auth";

describe("auth actions", () => {
  describe("getCurrentUser", () => {
    it("未認証の場合はnullを返す", async () => {
      setMockAuthUser(null);

      const result = await getCurrentUser();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBeNull();
      }
    });

    it("認証済みだが未登録の場合はuserIdがnullのユーザーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({
        id: authId,
        email: "test@example.com",
      });
      setMockAuthUser(mockAuthUser);

      const result = await getCurrentUser();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toBeNull();
        expect(result.data?.authId).toBe(authId);
        expect(result.data?.userId).toBeNull();
        expect(result.data?.displayName).toBe("Test User");
        expect(result.data?.email).toBe("test@example.com");
      }
    });

    it("登録済みの場合はuserIdを含むユーザーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({
        id: authId,
        email: "registered@example.com",
      });
      setMockAuthUser(mockAuthUser);

      await createTestUser({
        id: authId,
        userId: "testuser",
        displayName: "Registered User",
      });

      const result = await getCurrentUser();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toBeNull();
        expect(result.data?.authId).toBe(authId);
        expect(result.data?.userId).toBe("testuser");
        expect(result.data?.displayName).toBe("Registered User");
        expect(result.data?.email).toBe("registered@example.com");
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

      const result = await getCurrentUser();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toBeNull();
        expect(result.data?.authId).toBe(authId);
        expect(result.data?.userId).toBeNull();
        expect(result.data?.displayName).toBe("Incomplete User");
      }
    });
  });

  describe("checkUserRegistration", () => {
    it("未認証の場合はisAuthenticated: falseを返す", async () => {
      setMockAuthUser(null);

      const result = await checkUserRegistration();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.isAuthenticated).toBe(false);
        expect(result.data.isRegistered).toBe(false);
        expect(result.data.userId).toBeNull();
      }
    });

    it("新規認証ユーザー（public.usersに未登録）の場合はisRegistered: falseを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await checkUserRegistration();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.isAuthenticated).toBe(true);
        expect(result.data.isRegistered).toBe(false);
        expect(result.data.userId).toBeNull();
      }
    });

    it("ユーザーレコードが存在するがuserIdがnullの場合はisRegistered: falseを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      await createTestUser({
        id: authId,
        userId: null,
        displayName: "Incomplete",
      });

      const result = await checkUserRegistration();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.isAuthenticated).toBe(true);
        expect(result.data.isRegistered).toBe(false);
        expect(result.data.userId).toBeNull();
      }
    });

    it("登録済みユーザーの場合はisRegistered: trueを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      await createTestUser({
        id: authId,
        userId: "registereduser",
        displayName: "Registered User",
      });

      const result = await checkUserRegistration();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.isAuthenticated).toBe(true);
        expect(result.data.isRegistered).toBe(true);
        expect(result.data.userId).toBe("registereduser");
      }
    });
  });
});
