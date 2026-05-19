import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { adminProcedure } from "./_core/trpc";
import { getDb } from "./db";
import { desc, sql } from "drizzle-orm";
import {
  users as usersTable,
  debateSessions as debateSessionsTable,
  feedback as feedbackTable,
} from "../drizzle/schema";
import {
  createDebateSession,
  getDebateSession,
  getUserDebateSessions,
  updateDebateSessionStatus,
  addMessage,
  getSessionMessages,
  addFeedback,
  getSessionFeedback,
  createSessionScore,
  getSessionScore,
  getUserDebateHistory,
  updateDebateHistory,
} from "./db";
import { invokeGroqLLM } from "./groq";
import { voiceRouter } from "./routers/voice";
import {
  generateSystemPrompt,
  generateAnalysisPrompt,
  generatePoiPrompt,
  formatMessagesForLLM,
  extractJSON,
  shouldTriggerPoi,
} from "./ai";

// ============ ADMIN PROCEDURES ============

export const adminRouter = router({
  getAllUsers: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(usersTable).orderBy(desc(usersTable.createdAt));
  }),

  getAllSessions: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db
      .select()
      .from(debateSessionsTable)
      .orderBy(desc(debateSessionsTable.createdAt))
      .limit(200);
  }),

  getPlatformStats: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { totalUsers: 0, totalSessions: 0, totalFeedback: 0 };
    const [[uCount], [sCount], [fCount]] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(usersTable),
      db.select({ count: sql<number>`count(*)` }).from(debateSessionsTable),
      db.select({ count: sql<number>`count(*)` }).from(feedbackTable),
    ]);
    return {
      totalUsers: Number(uCount?.count ?? 0),
      totalSessions: Number(sCount?.count ?? 0),
      totalFeedback: Number(fCount?.count ?? 0),
    };
  }),
});


export const appRouter = router({
  system: systemRouter,
  admin: adminRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ============ VOICE & TRANSCRIPTION ============

  voice: voiceRouter,

  // ============ DEBATE PROCEDURES ============

  debate: router({
    /**
     * Create a new debate session
     */
    createSession: protectedProcedure
      .input(
        z.object({
          committee: z.string().min(1),
          country: z.string().min(1),
          topic: z.string().min(1),
          aiDelegate: z.string().min(1),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const session = await createDebateSession(
          ctx.user.id,
          input.committee,
          input.country,
          input.topic,
          input.aiDelegate
        );
        return session;
      }),

    /**
     * Get a specific debate session
     */
    getSession: protectedProcedure
      .input(z.object({ sessionId: z.number() }))
      .query(async ({ input, ctx }) => {
        const session = await getDebateSession(input.sessionId);
        if (!session || session.userId !== ctx.user.id) {
          throw new Error("Session not found or unauthorized");
        }
        return session;
      }),

    /**
     * Get user's debate sessions
     */
    getSessions: protectedProcedure
      .input(z.object({ limit: z.number().default(10) }))
      .query(async ({ input, ctx }) => {
        return getUserDebateSessions(ctx.user.id, input.limit);
      }),

    /**
     * Send a message in debate and get AI response
     */
    sendMessage: protectedProcedure
      .input(
        z.object({
          sessionId: z.number(),
          content: z.string().min(1),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const session = await getDebateSession(input.sessionId);
        if (!session || session.userId !== ctx.user.id) {
          throw new Error("Session not found or unauthorized");
        }

        // Store user message only — AI response is generated + stored by the SSE stream endpoint
        await addMessage(input.sessionId, "user", input.content, "speech");

        // Check if POI should be triggered
        const { shouldPoi, poiType } = shouldTriggerPoi(input.content);

        if (shouldPoi && poiType) {
          // Generate POI immediately (fast, non-streaming)
          const poiPrompt = generatePoiPrompt(input.content, {
            committee: session.committee,
            country: session.country,
            topic: session.topic,
            aiDelegate: session.aiDelegate,
            userCountry: session.country,
          }, poiType);

          const poiResponse = await invokeGroqLLM([
            { role: "system", content: poiPrompt },
          ] as any);

          const poiContent = typeof poiResponse.choices[0]?.message?.content === 'string'
            ? poiResponse.choices[0].message.content
            : "";

          if (poiContent) {
            await addMessage(
              input.sessionId,
              "ai",
              poiContent,
              "poi",
              true,
              poiType
            );
          }

          return {
            aiResponse: null,
            poiInterruption: {
              type: poiType,
              content: poiContent,
            },
          };
        }

        return {
          aiResponse: null,
          poiInterruption: null,
        };
      }),

    /**
     * Analyze a user's speech and provide feedback
     */
    analyzeSpeech: protectedProcedure
      .input(
        z.object({
          sessionId: z.number(),
          speechContent: z.string().min(1),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const session = await getDebateSession(input.sessionId);
        if (!session || session.userId !== ctx.user.id) {
          throw new Error("Session not found or unauthorized");
        }

        // Get the last user message
        const messages = await getSessionMessages(input.sessionId);
        const userMessages = messages.filter((m) => m.sender === "user");
        const lastUserMessage = userMessages[userMessages.length - 1];

        if (!lastUserMessage) {
          throw new Error("No user message found to analyze");
        }

        // Generate analysis
        const analysisPrompt = generateAnalysisPrompt(input.speechContent, {
          committee: session.committee,
          country: session.country,
          topic: session.topic,
          aiDelegate: session.aiDelegate,
          userCountry: session.country,
        });

        const response = await invokeGroqLLM([
          { role: "system", content: analysisPrompt },
        ] as any);

        const analysisText = typeof response.choices[0]?.message?.content === 'string'
          ? response.choices[0].message.content
          : "{}";
        
        let analysis: any = {};
        try {
          analysis = JSON.parse(analysisText);
        } catch (e) {
          // If JSON parsing fails, create a default analysis
          analysis = {
            diplomacy: 7.0,
            logic: 7.0,
            persuasion: 7.0,
            structure: 7.0,
            aggression: 5.0,
            evidence: 7.0,
            strengths: [],
            weaknesses: [],
            improvements: [],
            analysis: analysisText,
          };
        }
        
        // Ensure all required fields exist
        const safeAnalysis = {
          diplomacy: analysis.diplomacy ?? 7.0,
          logic: analysis.logic ?? 7.0,
          persuasion: analysis.persuasion ?? 7.0,
          structure: analysis.structure ?? 7.0,
          aggression: analysis.aggression ?? 5.0,
          evidence: analysis.evidence ?? 7.0,
          strengths: analysis.strengths ?? [],
          weaknesses: analysis.weaknesses ?? [],
          improvements: analysis.improvements ?? [],
          analysis: analysis.analysis ?? analysisText,
        };

        // Store feedback
        const feedback = await addFeedback(
          input.sessionId,
          lastUserMessage.id,
          {
            diplomacy: safeAnalysis.diplomacy,
            logic: safeAnalysis.logic,
            persuasion: safeAnalysis.persuasion,
            structure: safeAnalysis.structure,
            aggression: safeAnalysis.aggression,
            evidence: safeAnalysis.evidence,
          },
          {
            strengths: safeAnalysis.strengths,
            weaknesses: safeAnalysis.weaknesses,
            improvements: safeAnalysis.improvements,
            analysis: safeAnalysis.analysis,
          }
        );

        return feedback;
      }),

    /**
     * End a debate session
     */
    endSession: protectedProcedure
      .input(z.object({ sessionId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const session = await getDebateSession(input.sessionId);
        if (!session || session.userId !== ctx.user.id) {
          throw new Error("Session not found or unauthorized");
        }

        // Update session status
        await updateDebateSessionStatus(input.sessionId, "completed");

        // Get all feedback for this session
        const feedbackList = await getSessionFeedback(input.sessionId);

        // Create session score if there's feedback
        if (feedbackList.length > 0) {
          await createSessionScore(input.sessionId, ctx.user.id, feedbackList);
        }

        // Update user debate history
        await updateDebateHistory(ctx.user.id);

        return { success: true };
      }),

    /**
     * Get session feedback and scores
     */
    getSessionFeedback: protectedProcedure
      .input(z.object({ sessionId: z.number() }))
      .query(async ({ input, ctx }) => {
        const session = await getDebateSession(input.sessionId);
        if (!session || session.userId !== ctx.user.id) {
          throw new Error("Session not found or unauthorized");
        }

        const feedback = await getSessionFeedback(input.sessionId);
        const score = await getSessionScore(input.sessionId);

        return { feedback, score };
      }),

    /**
     * Get messages for a debate session
     */
    getMessages: protectedProcedure
      .input(z.object({ sessionId: z.number() }))
      .query(async ({ input, ctx }) => {
        const session = await getDebateSession(input.sessionId);
        if (!session || session.userId !== ctx.user.id) {
          throw new Error("Session not found or unauthorized");
        }
        return getSessionMessages(input.sessionId);
      }),

    /**
     * Get per-session scores for progress chart
     */
    getProgressHistory: protectedProcedure.query(async ({ ctx }) => {
      const sessions = await getUserDebateSessions(ctx.user.id, 50);
      const result: Array<{ date: string; score: number; committee: string }> = [];
      for (const session of sessions) {
        const score = await getSessionScore(session.id);
        if (score) {
          result.push({
            date: session.createdAt.toISOString().split("T")[0],
            score: parseFloat(score.sessionScore.toString()),
            committee: session.committee,
          });
        }
      }
      return result.sort((a, b) => a.date.localeCompare(b.date));
    }),

    /**
     * Get user's debate history and statistics
     */
    getUserStats: protectedProcedure.query(async ({ ctx }) => {
      const history = await getUserDebateHistory(ctx.user.id);
      const allSessions = await getUserDebateSessions(ctx.user.id, 1000);

      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      const debatesThisWeek = allSessions.filter(
        (s) => new Date(s.createdAt) >= oneWeekAgo
      ).length;

      return {
        totalSessions: history?.totalSessions ?? 0,
        totalSpeeches: history?.totalSpeeches ?? 0,
        totalPois: history?.totalPois ?? 0,
        averageSessionScore: history?.averageSessionScore ?? 0,
        bestSessionScore: history?.bestSessionScore ?? 0,
        debatesThisWeek,
      };
    }),
  }),
});

export type AppRouter = typeof appRouter;
