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
    it("returns null when not authenticated", async () => {
      setMockAuthUser(null);

      const result = await getAuthenticatedUser();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBeNull();
      }
    });

    it("returns auth user with null userId when authenticated but not registered", async () => {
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

    it("returns registered user with userId when fully registered", async () => {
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

    it("returns user with null userId when registration incomplete", async () => {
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
    it("returns error when not authenticated", async () => {
      setMockAuthUser(null);

      const result = await requireAuth();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("UNAUTHORIZED");
        expect(result.error.message).toBe("ログインが必要です");
      }
    });

    it("returns authenticated user when logged in", async () => {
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
    it("returns error when not authenticated", async () => {
      setMockAuthUser(null);

      const result = await requireRegistration();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("UNAUTHORIZED");
      }
    });

    it("returns error when authenticated but not registered", async () => {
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

    it("returns error when registration is incomplete (userId is null)", async () => {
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

    it("returns registered user when fully registered", async () => {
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
    it("returns error when not authenticated", async () => {
      setMockAuthUser(null);

      const result = await requireOwner(generateTestUUID());

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("UNAUTHORIZED");
      }
    });

    it("returns error when authenticated but not registered", async () => {
      const authId = generateTestUUID();
      const mockAuthUser = createMockAuthUser({ id: authId });
      setMockAuthUser(mockAuthUser);

      const result = await requireOwner(authId);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("FORBIDDEN");
      }
    });

    it("returns error when user is not the resource owner", async () => {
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

    it("returns user when user is the resource owner", async () => {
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
