import { 
  int, 
  mysqlEnum, 
  mysqlTable, 
  text, 
  timestamp, 
  varchar,
  decimal,
  json,
  boolean
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extended with additional fields for debate platform.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Debate sessions table - tracks each debate practice session
 */
export const debateSessions = mysqlTable("debate_sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  committee: varchar("committee", { length: 100 }).notNull(), // e.g., "UNSC", "WHO", "Climate Summit"
  country: varchar("country", { length: 100 }).notNull(), // e.g., "United States", "China"
  topic: text("topic").notNull(),
  aiDelegate: varchar("ai_delegate", { length: 100 }).notNull(), // AI opponent country
  status: mysqlEnum("status", ["active", "completed", "abandoned"]).default("active").notNull(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  endedAt: timestamp("ended_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type DebateSession = typeof debateSessions.$inferSelect;
export type InsertDebateSession = typeof debateSessions.$inferInsert;

/**
 * Chat messages table - stores all debate conversation messages
 */
export const messages = mysqlTable("messages", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: int("session_id").notNull(),
  sender: mysqlEnum("sender", ["user", "ai"]).notNull(),
  content: text("content").notNull(),
  messageType: mysqlEnum("message_type", ["speech", "poi", "response", "analysis"]).default("speech").notNull(),
  isPoiInterruption: boolean("is_poi_interruption").default(false).notNull(),
  poiType: mysqlEnum("poi_type", ["logical_attack", "contradiction", "diplomatic_pressure", "evidence_challenge"]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Message = typeof messages.$inferSelect;
export type InsertMessage = typeof messages.$inferInsert;

/**
 * Speech feedback table - stores AI analysis of user speeches
 */
export const feedback = mysqlTable("feedback", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: int("session_id").notNull(),
  messageId: int("message_id").notNull(),
  diplomacyScore: decimal("diplomacy_score", { precision: 3, scale: 1 }).notNull(),
  logicScore: decimal("logic_score", { precision: 3, scale: 1 }).notNull(),
  persuasionScore: decimal("persuasion_score", { precision: 3, scale: 1 }).notNull(),
  structureScore: decimal("structure_score", { precision: 3, scale: 1 }).notNull(),
  aggressionLevel: decimal("aggression_level", { precision: 3, scale: 1 }).notNull(),
  evidenceQuality: decimal("evidence_quality", { precision: 3, scale: 1 }).notNull(),
  overallScore: decimal("overall_score", { precision: 3, scale: 1 }).notNull(),
  strengths: text("strengths"), // JSON array of strengths
  weaknesses: text("weaknesses"), // JSON array of weaknesses
  improvements: text("improvements"), // JSON array of improvement suggestions
  analysis: text("analysis"), // Detailed analysis text
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Feedback = typeof feedback.$inferSelect;
export type InsertFeedback = typeof feedback.$inferInsert;

/**
 * Session scores table - aggregated performance metrics per session
 */
export const scores = mysqlTable("scores", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: int("session_id").notNull(),
  userId: int("user_id").notNull(),
  averageDiplomacy: decimal("average_diplomacy", { precision: 3, scale: 1 }).notNull(),
  averageLogic: decimal("average_logic", { precision: 3, scale: 1 }).notNull(),
  averagePersuasion: decimal("average_persuasion", { precision: 3, scale: 1 }).notNull(),
  averageStructure: decimal("average_structure", { precision: 3, scale: 1 }).notNull(),
  averageAggression: decimal("average_aggression", { precision: 3, scale: 1 }).notNull(),
  averageEvidence: decimal("average_evidence", { precision: 3, scale: 1 }).notNull(),
  sessionScore: decimal("session_score", { precision: 3, scale: 1 }).notNull(),
  speechCount: int("speech_count").default(0).notNull(),
  poiCount: int("poi_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type Score = typeof scores.$inferSelect;
export type InsertScore = typeof scores.$inferInsert;

/**
 * Debate history table - tracks user statistics over time
 */
export const debateHistory = mysqlTable("debate_history", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  totalSessions: int("total_sessions").default(0).notNull(),
  totalSpeeches: int("total_speeches").default(0).notNull(),
  totalPois: int("total_pois").default(0).notNull(),
  averageSessionScore: decimal("average_session_score", { precision: 3, scale: 1 }).default("0.0").notNull(),
  bestSessionScore: decimal("best_session_score", { precision: 3, scale: 1 }).default("0.0").notNull(),
  favoriteCommittee: varchar("favorite_committee", { length: 100 }),
  favoriteCountry: varchar("favorite_country", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type DebateHistory = typeof debateHistory.$inferSelect;
export type InsertDebateHistory = typeof debateHistory.$inferInsert;
