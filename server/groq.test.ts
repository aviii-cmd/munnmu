import { describe, expect, it } from "vitest";
import { invokeGroqLLM } from "./groq";

describe("Groq LLM Integration", () => {
  it("should validate Groq API key is set", () => {
    const groqKey = process.env.GROQ_API_KEY;
    expect(groqKey).toBeDefined();
    expect(groqKey?.length).toBeGreaterThan(0);
    expect(groqKey).toContain("gsk_");
  });

  it("should successfully call Groq API with a simple message", async () => {
    const result = await invokeGroqLLM([
      {
        role: "system",
        content: "You are a helpful assistant. Respond with exactly one word.",
      },
      {
        role: "user",
        content: "Say hello",
      },
    ]);

    expect(result).toBeDefined();
    expect(result.choices).toBeDefined();
    expect(result.choices.length).toBeGreaterThan(0);
    expect(result.choices[0]?.message?.content).toBeDefined();
    expect(typeof result.choices[0]?.message?.content).toBe("string");
    expect(result.choices[0]?.message?.content?.length).toBeGreaterThan(0);
  }, 15000);

  it("should handle debate-style prompts", async () => {
    const result = await invokeGroqLLM([
      {
        role: "system",
        content:
          "You are a Model UN delegate representing France. Respond briefly to the following point.",
      },
      {
        role: "user",
        content: "We should increase nuclear disarmament efforts.",
      },
    ]);

    expect(result).toBeDefined();
    expect(result.choices[0]?.message?.content).toBeDefined();
    expect(result.choices[0]?.message?.content?.length).toBeGreaterThan(0);
  });
});
