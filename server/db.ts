import { eq, and, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, 
  users, 
  debateSessions, 
  messages, 
  feedback, 
  scores,
  debateHistory,
  type DebateSession,
  type Message,
  type Feedback,
  type Score,
  type DebateHistory
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============ DEBATE SESSION QUERIES ============

export async function createDebateSession(
  userId: number,
  committee: string,
  country: string,
  topic: string,
  aiDelegate: string
): Promise<DebateSession> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(debateSessions).values({
    userId,
    committee,
    country,
    topic,
    aiDelegate,
    status: "active",
  });

  const sessionId = result[0].insertId as number;
  const sessions = await db.select().from(debateSessions).where(eq(debateSessions.id, sessionId));
  return sessions[0];
}

export async function getDebateSession(sessionId: number): Promise<DebateSession | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(debateSessions).where(eq(debateSessions.id, sessionId));
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserDebateSessions(userId: number, limitCount: number = 10): Promise<DebateSession[]> {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(debateSessions)
    .where(eq(debateSessions.userId, userId))
    .orderBy(desc(debateSessions.createdAt))
    .limit(limitCount);
}

export async function updateDebateSessionStatus(
  sessionId: number,
  status: "active" | "completed" | "abandoned"
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db
    .update(debateSessions)
    .set({ status, endedAt: new Date() })
    .where(eq(debateSessions.id, sessionId));
}

// ============ MESSAGE QUERIES ============

export async function addMessage(
  sessionId: number,
  sender: "user" | "ai",
  content: string,
  messageType: "speech" | "poi" | "response" | "analysis" = "speech",
  isPoiInterruption: boolean = false,
  poiType?: "logical_attack" | "contradiction" | "diplomatic_pressure" | "evidence_challenge"
): Promise<Message> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(messages).values({
    sessionId,
    sender,
    content,
    messageType,
    isPoiInterruption,
    poiType,
  });

  const messageId = result[0].insertId as number;
  const msgs = await db.select().from(messages).where(eq(messages.id, messageId));
  return msgs[0];
}

export async function getSessionMessages(sessionId: number): Promise<Message[]> {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(messages)
    .where(eq(messages.sessionId, sessionId))
    .orderBy(messages.createdAt);
}

// ============ FEEDBACK QUERIES ============

export async function addFeedback(
  sessionId: number,
  messageId: number,
  scores: {
    diplomacy: number;
    logic: number;
    persuasion: number;
    structure: number;
    aggression: number;
    evidence: number;
  },
  analysis: {
    strengths: string[];
    weaknesses: string[];
    improvements: string[];
    analysis: string;
  }
): Promise<Feedback> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const overallScore = (
    scores.diplomacy +
    scores.logic +
    scores.persuasion +
    scores.structure +
    (10 - scores.aggression) +
    scores.evidence
  ) / 6;

  const result = await db.insert(feedback).values({
    sessionId: sessionId,
    messageId: messageId,
    diplomacyScore: scores.diplomacy as any,
    logicScore: scores.logic as any,
    persuasionScore: scores.persuasion as any,
    structureScore: scores.structure as any,
    aggressionLevel: scores.aggression as any,
    evidenceQuality: scores.evidence as any,
    overallScore: overallScore as any,
    strengths: JSON.stringify(analysis.strengths),
    weaknesses: JSON.stringify(analysis.weaknesses),
    improvements: JSON.stringify(analysis.improvements),
    analysis: analysis.analysis,
  });

  const feedbackId = (result[0] as any).insertId as number;
  const feedbacks = await db.select().from(feedback).where(eq(feedback.id, feedbackId));
  return feedbacks[0];
}

export async function getSessionFeedback(sessionId: number): Promise<Feedback[]> {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(feedback)
    .where(eq(feedback.sessionId, sessionId))
    .orderBy(feedback.createdAt);
}

// ============ SCORE QUERIES ============

export async function createSessionScore(
  sessionId: number,
  userId: number,
  feedbackList: Feedback[]
): Promise<Score> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  if (feedbackList.length === 0) {
    throw new Error("No feedback to calculate scores");
  }

  const count = feedbackList.length;
  const avgDiplomacy = feedbackList.reduce((sum, f) => sum + parseFloat(f.diplomacyScore.toString()), 0) / count;
  const avgLogic = feedbackList.reduce((sum, f) => sum + parseFloat(f.logicScore.toString()), 0) / count;
  const avgPersuasion = feedbackList.reduce((sum, f) => sum + parseFloat(f.persuasionScore.toString()), 0) / count;
  const avgStructure = feedbackList.reduce((sum, f) => sum + parseFloat(f.structureScore.toString()), 0) / count;
  const avgAggression = feedbackList.reduce((sum, f) => sum + parseFloat(f.aggressionLevel.toString()), 0) / count;
  const avgEvidence = feedbackList.reduce((sum, f) => sum + parseFloat(f.evidenceQuality.toString()), 0) / count;
  const sessionScore = feedbackList.reduce((sum, f) => sum + parseFloat(f.overallScore.toString()), 0) / count;

  const result = await db.insert(scores).values({
    sessionId: sessionId,
    userId: userId,
    averageDiplomacy: avgDiplomacy as any,
    averageLogic: avgLogic as any,
    averagePersuasion: avgPersuasion as any,
    averageStructure: avgStructure as any,
    averageAggression: avgAggression as any,
    averageEvidence: avgEvidence as any,
    sessionScore: sessionScore as any,
    speechCount: feedbackList.length,
    poiCount: 0,
  });

  const scoreId = (result[0] as any).insertId as number;
  const scoreList = await db.select().from(scores).where(eq(scores.id, scoreId));
  return scoreList[0];
}

export async function getSessionScore(sessionId: number): Promise<Score | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(scores).where(eq(scores.sessionId, sessionId));
  return result.length > 0 ? result[0] : undefined;
}

// ============ DEBATE HISTORY QUERIES ============

export async function getUserDebateHistory(userId: number): Promise<DebateHistory | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(debateHistory).where(eq(debateHistory.userId, userId));
  return result.length > 0 ? result[0] : undefined;
}

export async function updateDebateHistory(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const sessions = await getUserDebateSessions(userId, 1000);
  const completedSessions = sessions.filter(s => s.status === "completed");

  let totalSpeeches = 0;
  let totalPois = 0;
  let bestScore = 0;
  let totalScoreSum = 0;

  for (const session of completedSessions) {
    const sessionScore = await getSessionScore(session.id);
    if (sessionScore) {
      totalSpeeches += sessionScore.speechCount;
      totalPois += sessionScore.poiCount;
      bestScore = Math.max(bestScore, parseFloat(sessionScore.sessionScore.toString()));
      totalScoreSum += parseFloat(sessionScore.sessionScore.toString());
    }
  }

  const averageScore = completedSessions.length > 0 ? totalScoreSum / completedSessions.length : 0;

  // Get favorite committee and country
  const committeeCounts: Record<string, number> = {};
  const countryCounts: Record<string, number> = {};

  for (const session of completedSessions) {
    committeeCounts[session.committee] = (committeeCounts[session.committee] || 0) + 1;
    countryCounts[session.country] = (countryCounts[session.country] || 0) + 1;
  }

  const favoriteCommittee = Object.entries(committeeCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const favoriteCountry = Object.entries(countryCounts).sort((a, b) => b[1] - a[1])[0]?.[0];

  const existing = await getUserDebateHistory(userId);

  if (existing) {
    await db
      .update(debateHistory)
      .set({
        totalSessions: completedSessions.length,
        totalSpeeches: totalSpeeches,
        totalPois: totalPois,
        averageSessionScore: averageScore as any,
        bestSessionScore: bestScore as any,
        favoriteCommittee: favoriteCommittee || null,
        favoriteCountry: favoriteCountry || null,
      })
      .where(eq(debateHistory.userId, userId));
  } else {
    await db.insert(debateHistory).values({
      userId: userId,
      totalSessions: completedSessions.length,
      totalSpeeches: totalSpeeches,
      totalPois: totalPois,
      averageSessionScore: averageScore as any,
      bestSessionScore: bestScore as any,
      favoriteCommittee: favoriteCommittee || null,
      favoriteCountry: favoriteCountry || null,
    });
  }
}
