import { protectedProcedure, router } from "../_core/trpc";
import { z } from "zod";
import { transcribeAudioWithRetry } from "../whisper";
import { invokeGroqLLM, GroqMessage } from "../groq";
import { generatePoiPrompt } from "../ai";
import { getDebateSession, addMessage } from "../db";

export const voiceRouter = router({
  /**
   * Transcribe audio from user speech
   */
  transcribeAudio: protectedProcedure
    .input(
      z.object({
        audioBase64: z.string(),
        sessionId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const session = await getDebateSession(input.sessionId);
      if (!session || session.userId !== ctx.user.id) {
        throw new Error("Session not found or unauthorized");
      }

      try {
        // Convert base64 to blob
        const binaryString = Buffer.from(input.audioBase64, "base64");
        const audioBlob = new Blob([binaryString], { type: "audio/webm" });

        // Transcribe using Whisper
        const result = await transcribeAudioWithRetry(audioBlob);

        // Store the user's speech message
        await addMessage(input.sessionId, "user", result.text, "speech");

        return {
          text: result.text,
          language: result.language,
          duration: result.duration,
        };
      } catch (error) {
        console.error("[Voice] Transcription error:", error);
        throw new Error("Failed to transcribe audio");
      }
    }),

  /**
   * Generate POI interruption during speech
   */
  generatePoiInterruption: protectedProcedure
    .input(
      z.object({
        sessionId: z.number(),
        currentTranscript: z.string(),
        poiType: z.enum(["logical_attack", "contradiction", "diplomatic_pressure", "evidence_challenge"]),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const session = await getDebateSession(input.sessionId);
      if (!session || session.userId !== ctx.user.id) {
        throw new Error("Session not found or unauthorized");
      }

      try {
        // Generate POI prompt
        const poiPrompt = generatePoiPrompt(
          input.currentTranscript,
          {
            committee: session.committee,
            country: session.country,
            topic: session.topic,
            aiDelegate: session.aiDelegate,
            userCountry: session.country,
          },
          input.poiType
        );

        // Add context about current speech
        const contextMessage = `The delegate is currently saying: "${input.currentTranscript}"`;

        // Generate POI response
        const response = await invokeGroqLLM([
          { role: "system", content: poiPrompt },
          { role: "user", content: contextMessage },
        ]);

        const poiContent =
          typeof response.choices[0]?.message?.content === "string"
            ? response.choices[0].message.content
            : "Point of information!";

        // Store POI message
        await addMessage(input.sessionId, "ai", poiContent, "poi");

        return {
          poiContent,
          poiType: input.poiType,
        };
      } catch (error) {
        console.error("[Voice] POI generation error:", error);
        throw new Error("Failed to generate POI interruption");
      }
    }),
});
