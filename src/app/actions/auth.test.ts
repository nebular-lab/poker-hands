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
    it("returns null when not authenticated", async () => {
      setMockAuthUser(null);

      const result = await getCurrentUser();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBeNull();
      }
    });

    it("returns auth user with null userId when authenticated but not registered", async () => {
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

    it("returns registered user with userId when fully registered", async () => {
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

    it("returns user with null userId when registration incomplete", async () => {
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
    it("returns isAuthenticated: false when not authenticated", async () => {
      setMockAuthUser(null);

      const result = await checkUserRegistration();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.isAuthenticated).toBe(false);
        expect(result.data.isRegistered).toBe(false);
        expect(result.data.userId).toBeNull();
      }
    });

    it("returns isRegistered: false for new auth user (not in public.users)", async () => {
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

    it("returns isRegistered: false when user record exists but userId is null", async () => {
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

    it("returns isRegistered: true for registered user with userId", async () => {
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
