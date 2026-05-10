import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, Message } from "./types";

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    daily_briefing: {
      type: Type.OBJECT,
      properties: {
        headline: { type: Type.STRING },
        decisions_needed: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        delegated_actions: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        flags: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        resolved_or_ignored: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: [
        "headline",
        "decisions_needed",
        "delegated_actions",
        "flags",
        "resolved_or_ignored",
      ],
    },
    triage_items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          message_id: { type: Type.NUMBER },
          issue_title: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ["Ignore", "Delegate", "Decide"],
          },
          priority: {
            type: Type.STRING,
            enum: ["Low", "Medium", "High", "Critical"],
          },
          reason_codes: {
            type: Type.ARRAY,
            items: {
              type: Type.STRING,
              enum: [
                "CEO_ONLY_DECISION",
                "LIVE_REVENUE_RISK",
                "EXTERNAL_STAKEHOLDER",
                "TIME_SENSITIVE",
                "CLEAR_OWNER_EXISTS",
                "FYI_ONLY",
                "SUPERSEDED_BY_LATER_MESSAGE",
                "RESOLVED_BY_LATER_MESSAGE",
                "SECURITY_RISK",
                "PEOPLE_RISK",
                "PERSONAL_NON_BUSINESS",
              ],
            },
          },
          reasoning: { type: Type.STRING },
          suggested_owner: { type: Type.STRING },
          drafted_response: { type: Type.STRING },
          related_message_ids: {
            type: Type.ARRAY,
            items: { type: Type.NUMBER },
          },
          confidence: { type: Type.NUMBER },
        },
        required: [
          "message_id",
          "issue_title",
          "category",
          "priority",
          "reason_codes",
          "reasoning",
          "suggested_owner",
          "drafted_response",
          "related_message_ids",
          "confidence",
        ],
      },
    },
    flags: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          severity: {
            type: Type.STRING,
            enum: ["Low", "Medium", "High", "Critical"],
          },
          explanation: { type: Type.STRING },
          related_message_ids: {
            type: Type.ARRAY,
            items: { type: Type.NUMBER },
          },
        },
        required: ["title", "severity", "explanation", "related_message_ids"],
      },
    },
  },
  required: ["daily_briefing", "triage_items", "flags"],
};

function buildGeminiPrompt(messages: Message[], baseline: AnalysisResult) {
  return `
You are an AI Chief of Staff for a busy CEO.

Your job is not to summarise messages. Your job is to decide what changes the CEO's required actions today.

Classify every message as one of:
- Ignore: no CEO involvement needed, FYI only, personal, newsletter, superseded, or resolved.
- Delegate: action is needed, but a clear owner other than the CEO should handle it.
- Decide: CEO must act personally because the item involves CEO authority, investor/client relationship, live revenue risk, people/legal/financial approval, or a time-sensitive trade-off.

Important reasoning rules:
1. Return exactly one triage item for every input message.
2. Preserve every original message_id.
3. Group related messages into business issues using related_message_ids.
4. Detect when later messages supersede, contradict, or resolve earlier messages.
5. Do not escalate resolved issues into the CEO decision queue.
6. Split mixed concerns in the reasoning if a message contains more than one issue.
7. Always provide reason codes.
8. Draft a response or handoff for every item.
9. Never recommend clicking suspicious links.
10. Daily briefing must be readable in under 2 minutes.
11. Do not invent facts beyond the messages.
12. Return JSON only. No markdown. No explanation outside JSON.

The deterministic rule engine has already produced a baseline. Use it as guidance, but improve semantic reasoning where needed.

Input messages:
${JSON.stringify(messages, null, 2)}

Baseline rule-engine result:
${JSON.stringify(baseline, null, 2)}
`;
}

function extractJson(text: string): string {
  const trimmed = text.trim();

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const fencedJson = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);

  if (fencedJson?.[1]) {
    return fencedJson[1].trim();
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}

function validateAnalysisShape(result: AnalysisResult, messages: Message[]) {
  if (!result.daily_briefing) {
    throw new Error("Gemini output is missing daily_briefing.");
  }

  if (!Array.isArray(result.triage_items)) {
    throw new Error("Gemini output is missing triage_items.");
  }

  if (!Array.isArray(result.flags)) {
    throw new Error("Gemini output is missing flags.");
  }

  if (result.triage_items.length !== messages.length) {
    throw new Error(
      `Gemini returned ${result.triage_items.length} triage items for ${messages.length} messages.`
    );
  }

  const inputIds = new Set(messages.map((message) => message.id));
  const outputIds = new Set(result.triage_items.map((item) => item.message_id));

  for (const id of inputIds) {
    if (!outputIds.has(id)) {
      throw new Error(`Gemini output is missing message_id ${id}.`);
    }
  }
}

async function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

function isTemporaryGeminiError(message: string): boolean {
  return (
    message.includes("503") ||
    message.includes("UNAVAILABLE") ||
    message.includes("high demand") ||
    message.includes("temporarily") ||
    message.includes("overloaded")
  );
}

export async function analyzeMessagesWithGemini(
  messages: Message[],
  baseline: AnalysisResult
): Promise<AnalysisResult> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Missing GEMINI_API_KEY.");
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  const candidateModels = Array.from(
    new Set([
      process.env.GEMINI_MODEL || "gemini-2.5-flash-lite",
      "gemini-2.5-flash-lite",
      "gemini-2.5-flash",
    ])
  );

  let lastError: unknown = null;

  for (const model of candidateModels) {
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: buildGeminiPrompt(messages, baseline),
          config: {
            responseMimeType: "application/json",
            responseSchema: analysisSchema,
            temperature: 0.2,
          },
        });

        const rawText = response.text;

        if (!rawText) {
          throw new Error(`Gemini returned an empty response using ${model}.`);
        }

        const jsonText = extractJson(rawText);
        const parsed = JSON.parse(jsonText) as AnalysisResult;

        validateAnalysisShape(parsed, messages);

        return parsed;
      } catch (error) {
        lastError = error;

        const message = getErrorMessage(error);
        const shouldRetry = isTemporaryGeminiError(message);

        if (!shouldRetry) {
          break;
        }

        await wait(1200 * attempt);
      }
    }
  }

  throw new Error(
    `Gemini failed across fallback models. Last error: ${getErrorMessage(lastError)}`
  );
}
