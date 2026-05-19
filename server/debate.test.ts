import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext; clearedCookies: any[] } {
  const clearedCookies: any[] = [];

  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: (name: string, options: Record<string, unknown>) => {
        clearedCookies.push({ name, options });
      },
    } as TrpcContext["res"],
  };

  return { ctx, clearedCookies };
}

describe("Debate Router", () => {
  describe("createSession", () => {
    it("should create a new debate session", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.debate.createSession({
        committee: "UNSC",
        country: "United States",
        topic: "Nuclear Disarmament",
        aiDelegate: "AI Opponent",
      });

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.committee).toBe("UNSC");
      expect(result.country).toBe("United States");
      expect(result.topic).toBe("Nuclear Disarmament");
      expect(result.status).toBe("active");
    });

    it("should require authentication", async () => {
      const ctx: TrpcContext = {
        user: null,
        req: { protocol: "https", headers: {} } as TrpcContext["req"],
        res: {} as TrpcContext["res"],
      };

      const caller = appRouter.createCaller(ctx);

      try {
        await caller.debate.createSession({
          committee: "UNSC",
          country: "United States",
          topic: "Nuclear Disarmament",
          aiDelegate: "AI Opponent",
        });
        expect.fail("Should have thrown an error");
      } catch (error: any) {
        expect(error.code).toBe("UNAUTHORIZED");
      }
    });
  });

  describe("getSession", () => {
    it("should retrieve a debate session", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const created = await caller.debate.createSession({
        committee: "WHO",
        country: "China",
        topic: "Pandemic Preparedness",
        aiDelegate: "AI Opponent",
      });

      const result = await caller.debate.getSession({
        sessionId: created.id,
      });

      expect(result).toBeDefined();
      expect(result.id).toBe(created.id);
      expect(result.committee).toBe("WHO");
      expect(result.country).toBe("China");
    });
  });

  describe("getSessions", () => {
    it("should retrieve user's debate sessions", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      await caller.debate.createSession({
        committee: "UNSC",
        country: "Russia",
        topic: "Cybersecurity",
        aiDelegate: "AI Opponent",
      });

      await caller.debate.createSession({
        committee: "Climate",
        country: "Germany",
        topic: "Climate Change",
        aiDelegate: "AI Opponent",
      });

      const result = await caller.debate.getSessions({
        limit: 10,
      });

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThanOrEqual(2);
    });

    it("should respect limit parameter", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.debate.getSessions({
        limit: 5,
      });

      expect(result.length).toBeLessThanOrEqual(5);
    });
  });

  describe("endSession", () => {
    it("should end a debate session", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const session = await caller.debate.createSession({
        committee: "UNSC",
        country: "France",
        topic: "Trade Agreements",
        aiDelegate: "AI Opponent",
      });

      const result = await caller.debate.endSession({
        sessionId: session.id,
      });

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
    }, 15000);
  });

  describe("getSessionFeedback", () => {
    it("should retrieve feedback for a session", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const session = await caller.debate.createSession({
        committee: "UNSC",
        country: "Japan",
        topic: "Space Exploration",
        aiDelegate: "AI Opponent",
      });

      const result = await caller.debate.getSessionFeedback({
        sessionId: session.id,
      });

      expect(result).toBeDefined();
    });
  });

  describe("getUserStats", () => {
    it("should retrieve user statistics", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.debate.getUserStats();

      expect(result).toBeDefined();
      expect(result.totalSessions).toBeDefined();
      expect(result.totalSpeeches).toBeDefined();
      expect(result.totalPois).toBeDefined();
    });
  });
});
