import { ENV } from "./_core/env";

export interface GroqMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface GroqResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

// List of Groq models to try in order of preference
const GROQ_MODELS = [
  "llama-3.1-405b-reasoning",
  "llama-3.1-70b-versatile",
  "llama-3.1-8b-instant",
  "mixtral-8x7b-32768",
  "gemma2-9b-it",
];

let cachedModel: string | null = null;

/**
 * Get the first available model from Groq API
 */
async function getAvailableModel(): Promise<string> {
  if (cachedModel) {
    return cachedModel;
  }

  if (!ENV.groqApiKey) {
    throw new Error("GROQ_API_KEY environment variable is not set");
  }

  try {
    const response = await fetch("https://api.groq.com/openai/v1/models", {
      headers: {
        "Authorization": `Bearer ${ENV.groqApiKey}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      const models = data.data || [];
      const modelIds = models.map((m: any) => m.id);

      // Find first available model from our preferred list
      for (const model of GROQ_MODELS) {
        if (modelIds.includes(model)) {
          cachedModel = model;
          console.log(`[Groq] Using model: ${model}`);
          return model as string;
        }
      }

      // Fallback to first available model
      if (modelIds.length > 0) {
        cachedModel = modelIds[0];
        console.log(`[Groq] Using available model: ${cachedModel}`);
        return cachedModel as string;
      }
    }
  } catch (error) {
    console.warn("[Groq] Could not fetch available models:", error);
  }

  // Final fallback
  cachedModel = "mixtral-8x7b-32768";
  return cachedModel as string;
}

/**
 * Invoke Groq LLM for debate AI responses
 * Replaces the Manus invokeLLM with Groq API
 */
export async function invokeGroqLLM(messages: GroqMessage[]): Promise<GroqResponse> {
  if (!ENV.groqApiKey) {
    throw new Error("GROQ_API_KEY environment variable is not set");
  }

  const model = await getAvailableModel();

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${ENV.groqApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: model,
        messages: messages,
        temperature: 0.7,
        max_tokens: 1024,
        top_p: 1,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("[Groq] API Error:", error);
      throw new Error(`Groq API error: ${response.status} ${JSON.stringify(error)}`);
    }

    const data = await response.json();
    return data as GroqResponse;
  } catch (error) {
    console.error("[Groq] Request failed:", error);
    throw error;
  }
}

/**
 * Stream Groq LLM response for real-time debate
 */
export async function* streamGroqLLM(messages: GroqMessage[]): AsyncGenerator<string> {
  if (!ENV.groqApiKey) {
    throw new Error("GROQ_API_KEY environment variable is not set");
  }

  const model = await getAvailableModel();

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${ENV.groqApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: model,
        messages: messages,
        temperature: 0.7,
        max_tokens: 1024,
        top_p: 1,
        stream: true,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Groq API error: ${response.status}`);
    }

    if (!response.body) {
      throw new Error("No response body from Groq");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6);
          if (data === "[DONE]") continue;

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices[0]?.delta?.content;
            if (content) {
              yield content;
            }
          } catch (e) {
            // Skip invalid JSON lines
          }
        }
      }
    }
  } catch (error) {
    console.error("[Groq] Streaming failed:", error);
    throw error;
  }
}
