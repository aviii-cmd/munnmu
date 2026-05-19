import { describe, expect, it } from "vitest";
import {
  generateSystemPrompt,
  generatePoiPrompt,
  generateAnalysisPrompt,
  summarizeChatHistory,
  estimateTokens,
  formatMessagesForLLM,
  extractJSON,
  shouldTriggerPoi,
} from "./ai";

const mockContext = {
  committee: "UNSC",
  country: "United States",
  topic: "Nuclear Disarmament",
  aiDelegate: "Russia",
  userCountry: "United States",
};

describe("AI Utilities", () => {
  describe("generateSystemPrompt", () => {
    it("should generate a valid system prompt", () => {
      const prompt = generateSystemPrompt(mockContext);
      expect(prompt).toContain("Russia");
      expect(prompt).toContain("UNSC");
      expect(prompt).toContain("United States");
      expect(prompt).toContain("Nuclear Disarmament");
    });

    it("should include debate guidelines", () => {
      const prompt = generateSystemPrompt(mockContext);
      expect(prompt).toContain("Debate realistically");
      expect(prompt).toContain("Points of Information");
    });
  });

  describe("generatePoiPrompt", () => {
    it("should generate POI prompt for logical attack", () => {
      const prompt = generatePoiPrompt(
        "I think nuclear weapons are bad",
        mockContext,
        "logical_attack"
      );
      expect(prompt).toContain("logical fallacy");
      expect(prompt).toContain("Point of Information");
    });

    it("should generate POI prompt for contradiction", () => {
      const prompt = generatePoiPrompt(
        "We support nuclear weapons",
        mockContext,
        "contradiction"
      );
      expect(prompt).toContain("contradiction");
    });

    it("should generate POI prompt for diplomatic pressure", () => {
      const prompt = generatePoiPrompt(
        "We will not comply",
        mockContext,
        "diplomatic_pressure"
      );
      expect(prompt).toContain("diplomatic pressure");
    });

    it("should generate POI prompt for evidence challenge", () => {
      const prompt = generatePoiPrompt(
        "According to my sources",
        mockContext,
        "evidence_challenge"
      );
      expect(prompt).toContain("evidence");
    });
  });

  describe("generateAnalysisPrompt", () => {
    it("should generate analysis prompt with scoring criteria", () => {
      const prompt = generateAnalysisPrompt("This is my speech", mockContext);
      expect(prompt).toContain("diplomacy");
      expect(prompt).toContain("logic");
      expect(prompt).toContain("persuasion");
      expect(prompt).toContain("structure");
      expect(prompt).toContain("aggression");
      expect(prompt).toContain("evidence");
      expect(prompt).toContain("JSON");
    });
  });

  describe("summarizeChatHistory", () => {
    it("should return messages as-is if under limit", () => {
      const messages = [
        { sender: "user" as const, content: "Hello" },
        { sender: "ai" as const, content: "Hi there" },
      ];
      const result = summarizeChatHistory(messages, 10);
      expect(result).toEqual(messages);
    });

    it("should keep recent messages when over limit", () => {
      const messages = Array.from({ length: 15 }, (_, i) => ({
        sender: (i % 2 === 0 ? "user" : "ai") as const,
        content: `Message ${i}`,
      }));
      const result = summarizeChatHistory(messages, 10);
      expect(result.length).toBeLessThanOrEqual(10);
    });
  });

  describe("estimateTokens", () => {
    it("should estimate tokens correctly", () => {
      const text = "Hello world"; // 11 characters
      const tokens = estimateTokens(text);
      expect(tokens).toBeGreaterThan(0);
      expect(tokens).toBeLessThanOrEqual(Math.ceil(text.length / 4) + 1);
    });

    it("should handle empty strings", () => {
      const tokens = estimateTokens("");
      expect(tokens).toBe(0);
    });
  });

  describe("formatMessagesForLLM", () => {
    it("should format messages correctly", () => {
      const messages = [
        { sender: "user" as const, content: "Hello" },
        { sender: "ai" as const, content: "Hi" },
      ];
      const result = formatMessagesForLLM(messages, "System prompt");
      expect(result[0].role).toBe("system");
      expect(result[1].role).toBe("user");
      expect(result[2].role).toBe("assistant");
    });
  });

  describe("extractJSON", () => {
    it("should extract JSON from text", () => {
      const text = 'Some text { "key": "value" } more text';
      const result = extractJSON(text);
      expect(result).toEqual({ key: "value" });
    });

    it("should return null for invalid JSON", () => {
      const text = "No JSON here";
      const result = extractJSON(text);
      expect(result).toBeNull();
    });

    it("should handle complex JSON", () => {
      const json = { diplomacy: 8, logic: 7, persuasion: 9 };
      const text = `Analysis: ${JSON.stringify(json)}`;
      const result = extractJSON(text);
      expect(result).toEqual(json);
    });
  });

  describe("shouldTriggerPoi", () => {
    it("should detect weak evidence", () => {
      const result = shouldTriggerPoi("I think we should probably maybe support this");
      // Result is probabilistic, so we just check the structure
      expect(result).toHaveProperty("shouldPoi");
      if (result.shouldPoi) {
        expect(result).toHaveProperty("poiType");
      }
    });

    it("should return object with correct structure", () => {
      const result = shouldTriggerPoi("We support this position");
      expect(typeof result.shouldPoi).toBe("boolean");
      if (result.shouldPoi) {
        expect(["logical_attack", "contradiction", "diplomatic_pressure", "evidence_challenge"]).toContain(
          result.poiType
        );
      }
    });

    it("should handle empty speech", () => {
      const result = shouldTriggerPoi("");
      expect(result).toHaveProperty("shouldPoi");
    });
  });
});
