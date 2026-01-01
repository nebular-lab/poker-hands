import { describe, expect, it } from "vitest";
import { createTestUser } from "@/test/db";
import {
  createMockAuthUser,
  generateTestUUID,
  setMockAuthUser,
} from "@/test/mocks/supabase";
import { checkUserId, getUser, registerUser } from "./users";

describe("users actions", () => {
  describe("registerUser", () => {
    it("未認証の場合はエラーを返す", async () => {
      setMockAuthUser(null);

      const result = await registerUser({
        userId: "testuser",
        displayName: "Test User",
        termsAgreed: true,
        privacyAgreed: true,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("UNAUTHORIZED");
      }
    });

    it("認証済みの場合はpublic.usersにユーザーを作成する", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await registerUser({
        userId: "newuser",
        displayName: "New User",
        termsAgreed: true,
        privacyAgreed: true,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.userId).toBe("newuser");
        expect(result.data.displayName).toBe("New User");
      }
    });

    it("既存のユーザーレコードを更新する", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      // Create incomplete user record (simulating OAuth trigger)
      await createTestUser({
        id: authId,
        userId: null,
        displayName: "OAuth User",
      });

      const result = await registerUser({
        userId: "completeduser",
        displayName: "Completed User",
        termsAgreed: true,
        privacyAgreed: true,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.userId).toBe("completeduser");
        expect(result.data.displayName).toBe("Completed User");
      }
    });

    it("重複したuserIdの場合はエラーを返す", async () => {
      const authId1 = generateTestUUID();
      const authId2 = generateTestUUID();

      // Create first user
      await createTestUser({
        id: authId1,
        userId: "existinguser",
        displayName: "Existing User",
      });

      // Try to register with same userId
      const mockAuthUser = createMockAuthUser({ id: authId2 });
      setMockAuthUser(mockAuthUser);

      const result = await registerUser({
        userId: "existinguser",
        displayName: "Another User",
        termsAgreed: true,
        privacyAgreed: true,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("CONFLICT");
        expect(result.error.message).toBe(
          "このユーザーIDは既に使用されています",
        );
      }
    });

    it("userIdが短すぎる場合はエラーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await registerUser({
        userId: "ab",
        displayName: "Test User",
        termsAgreed: true,
        privacyAgreed: true,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("VALIDATION_ERROR");
      }
    });

    it("userIdが数字で始まる場合はエラーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await registerUser({
        userId: "123user",
        displayName: "Test User",
        termsAgreed: true,
        privacyAgreed: true,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("VALIDATION_ERROR");
      }
    });

    it("利用規約に同意していない場合はエラーを返す", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await registerUser({
        userId: "testuser",
        displayName: "Test User",
        termsAgreed: false as unknown as true,
        privacyAgreed: true,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("VALIDATION_ERROR");
      }
    });
  });

  describe("checkUserId", () => {
    it("未使用のuserIdの場合はavailable: trueを返す", async () => {
      const result = await checkUserId("availableuser");

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.available).toBe(true);
        expect(result.data.message).toBeUndefined();
      }
    });

    it("使用中のuserIdの場合はavailable: falseを返す", async () => {
      const authId = generateTestUUID();
      await createTestUser({
        id: authId,
        userId: "takenuser",
        displayName: "Taken User",
      });

      const result = await checkUserId("takenuser");

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.available).toBe(false);
        expect(result.data.message).toBe(
          "このユーザーIDは既に使用されています",
        );
      }
    });

    it("無効な形式のuserIdの場合はavailable: falseを返す", async () => {
      const result = await checkUserId("ab"); // too short

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.available).toBe(false);
        expect(result.data.message).toBeDefined();
      }
    });
  });

  describe("getUser", () => {
    it("存在するユーザーの場合はユーザー情報を返す", async () => {
      const authId = generateTestUUID();
      await createTestUser({
        id: authId,
        userId: "existinguser",
        displayName: "Existing User",
      });

      const result = await getUser("existinguser");

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toBeNull();
        expect(result.data?.userId).toBe("existinguser");
        expect(result.data?.displayName).toBe("Existing User");
      }
    });

    it("存在しないユーザーの場合はnullを返す", async () => {
      const result = await getUser("nonexistentuser");

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBeNull();
      }
    });
  });
});
