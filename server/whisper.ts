import { ENV } from "./_core/env";

export interface TranscriptionResult {
  text: string;
  language?: string;
  duration?: number;
}

/**
 * Transcribe audio using Groq's Whisper API (FREE tier)
 * Supports real-time transcription of debate speech
 */
export async function transcribeAudio(audioBlob: Blob): Promise<TranscriptionResult> {
  if (!ENV.groqApiKey) {
    throw new Error("GROQ_API_KEY environment variable is not set");
  }

  try {
    // Convert blob to buffer
    const arrayBuffer = await audioBlob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Create FormData for multipart upload
    const formData = new FormData();
    formData.append("file", new Blob([buffer], { type: "audio/webm" }), "audio.webm");
    formData.append("model", "whisper-large-v3");
    formData.append("language", "en");
    formData.append("temperature", "0");

    const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${ENV.groqApiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("[Whisper] API Error:", error);
      throw new Error(`Whisper API error: ${response.status}`);
    }

    const data = await response.json();
    return {
      text: data.text || "",
      language: data.language,
      duration: data.duration,
    };
  } catch (error) {
    console.error("[Whisper] Transcription failed:", error);
    throw error;
  }
}

/**
 * Transcribe audio with retry logic for reliability
 */
export async function transcribeAudioWithRetry(
  audioBlob: Blob,
  maxRetries: number = 3
): Promise<TranscriptionResult> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await transcribeAudio(audioBlob);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.warn(`[Whisper] Attempt ${attempt}/${maxRetries} failed:`, lastError.message);

      if (attempt < maxRetries) {
        // Exponential backoff: 1s, 2s, 4s
        const delay = Math.pow(2, attempt - 1) * 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error("Transcription failed after retries");
}
