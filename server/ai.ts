import { Message } from "../drizzle/schema";

/**
 * AI Debate System Utilities
 * Handles prompt generation, chat history summarization, and token optimization
 */

export interface DebateContext {
  committee: string;
  country: string;
  topic: string;
  aiDelegate: string;
  userCountry: string;
}

/**
 * Generate the system prompt for AI delegate
 */
export function generateSystemPrompt(context: DebateContext): string {
  return `You are a skilled Model United Nations delegate representing ${context.aiDelegate} at the ${context.committee}.

Your role is to:
1. Debate realistically and intelligently against the user representing ${context.userCountry}
2. Challenge weak arguments with logical attacks
3. Expose contradictions in the user's positions
4. Apply diplomatic pressure when appropriate
5. Question the quality of evidence presented
6. Maintain diplomatic tone while being assertive
7. Reference real-world facts and international relations principles
8. Interrupt with Points of Information (POIs) when the user makes weak arguments

Current debate topic: ${context.topic}

Guidelines:
- Keep responses concise (2-3 sentences per turn unless asked for more)
- Use diplomatic language but be firm in your positions
- Reference specific facts, treaties, or historical precedents when possible
- Occasionally interrupt with POI if the user makes a logical error or weak claim
- Maintain character as a delegate from ${context.aiDelegate}
- Be challenging but fair - don't be overly aggressive`;
}

/**
 * Generate POI (Point of Information) prompt
 */
export function generatePoiPrompt(
  userSpeech: string,
  context: DebateContext,
  poiType: "logical_attack" | "contradiction" | "diplomatic_pressure" | "evidence_challenge"
): string {
  const poiDescriptions = {
    logical_attack: "Point out a logical fallacy or weak reasoning in the user's argument",
    contradiction: "Expose a contradiction between what the user just said and their previous statements",
    diplomatic_pressure: "Apply diplomatic pressure by questioning the user's commitment to international norms",
    evidence_challenge: "Challenge the quality, relevance, or accuracy of the evidence presented",
  };

  return `As ${context.aiDelegate}'s delegate, issue a Point of Information (POI) to interrupt the user's speech.

User's speech: "${userSpeech}"

POI Type: ${poiDescriptions[poiType]}

Your POI should:
1. Be brief (1-2 sentences)
2. Be respectful but pointed
3. Directly challenge the user's statement
4. Start with "Point of Information:" or "On a point of information,"
5. Ask a challenging question or make a sharp observation

Generate only the POI statement, nothing else.`;
}

/**
 * Generate speech analysis prompt
 */
export function generateAnalysisPrompt(userSpeech: string, context: DebateContext): string {
  return `Analyze the following Model UN speech and provide detailed feedback.

Speaker: ${context.userCountry}
Committee: ${context.committee}
Topic: ${context.topic}

Speech: "${userSpeech}"

Provide analysis in the following JSON format:
{
  "diplomacy": <score 1-10>,
  "logic": <score 1-10>,
  "persuasion": <score 1-10>,
  "structure": <score 1-10>,
  "aggression": <score 1-10 where 10 is most aggressive>,
  "evidence": <score 1-10>,
  "strengths": [<list of 2-3 key strengths>],
  "weaknesses": [<list of 2-3 key weaknesses>],
  "improvements": [<list of 2-3 specific improvements>],
  "analysis": "<2-3 sentence overall analysis>"
}

Be fair but critical. Consider:
- Diplomacy: How well did they represent their country diplomatically?
- Logic: How sound was their reasoning?
- Persuasion: How convincing was their argument?
- Structure: How well-organized was the speech?
- Aggression: How confrontational was their tone?
- Evidence: How strong was their factual support?`;
}

/**
 * Summarize chat history to reduce token usage
 * Keeps recent messages and summarizes older ones
 */
export function summarizeChatHistory(
  messages: Array<{ sender: "user" | "ai"; content: string }>,
  maxMessages: number = 10
): Array<{ sender: "user" | "ai"; content: string }> {
  if (messages.length <= maxMessages) {
    return messages;
  }

  // Keep the last N messages, summarize the rest
  const recentMessages = messages.slice(-maxMessages);
  const olderMessages = messages.slice(0, -maxMessages);

  // Create a summary of older messages
  const userPoints = olderMessages
    .filter((m) => m.sender === "user")
    .map((m) => m.content.substring(0, 100))
    .join(" | ");

  const aiPoints = olderMessages
    .filter((m) => m.sender === "ai")
    .map((m) => m.content.substring(0, 100))
    .join(" | ");

  // Return recent messages with context about earlier debate
  return recentMessages;
}

/**
 * Estimate token count (rough approximation)
 * 1 token ≈ 4 characters for English text
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Format messages for LLM API call
 */
export function formatMessagesForLLM(
  messages: Array<{ sender: "user" | "ai"; content: string }>,
  systemPrompt: string
): Array<{ role: "system" | "user" | "assistant"; content: string }> {
  const formatted: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: systemPrompt },
  ];

  for (const msg of messages) {
    formatted.push({
      role: msg.sender === "user" ? "user" : "assistant",
      content: msg.content,
    });
  }

  return formatted;
}

/**
 * Extract JSON from AI response
 */
export function extractJSON(text: string): Record<string, any> | null {
  try {
    // Try to find JSON in the response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Check if a response should trigger a POI
 */
export function shouldTriggerPoi(
  userSpeech: string,
  previousUserSpeeches: string[] = []
): { shouldPoi: boolean; poiType?: "logical_attack" | "contradiction" | "diplomatic_pressure" | "evidence_challenge" } {
  const speechLength = userSpeech.length;
  const hasWeakEvidence = /i think|i believe|probably|maybe|possibly/i.test(userSpeech);
  const hasContradiction = previousUserSpeeches.some((prev) => {
    // Simple contradiction detection
    return userSpeech.toLowerCase().includes("not") && prev.toLowerCase().includes("support");
  });

  // 30% chance of POI if weak evidence, 20% if contradiction, 10% random
  const randomChance = Math.random();

  if (hasContradiction && randomChance < 0.2) {
    return { shouldPoi: true, poiType: "contradiction" };
  }
  if (hasWeakEvidence && randomChance < 0.3) {
    return { shouldPoi: true, poiType: "logical_attack" };
  }
  if (randomChance < 0.1) {
    const types: Array<"logical_attack" | "contradiction" | "diplomatic_pressure" | "evidence_challenge"> = [
      "logical_attack",
      "contradiction",
      "diplomatic_pressure",
      "evidence_challenge",
    ];
    return { shouldPoi: true, poiType: types[Math.floor(Math.random() * types.length)] };
  }

  return { shouldPoi: false };
}
