import { NextResponse } from "next/server";
import { Message } from "../../../lib/types";
import { analyzeMessagesWithRules } from "../../../lib/ruleEngine";
import { analyzeMessagesWithGemini } from "../../../lib/geminiAnalyzer";
import { mergeGeminiWithRuleGuardrails } from "../../../lib/mergeResults";

function validateMessages(messages: unknown): messages is Message[] {
  return (
    Array.isArray(messages) &&
    messages.every((message) => {
      return (
        typeof message === "object" &&
        message !== null &&
        "id" in message &&
        "channel" in message &&
        "from" in message &&
        "timestamp" in message &&
        "body" in message
      );
    })
  );
}

export async function GET() {
  return NextResponse.json({
    status: "ok",
    message:
      "API route is working. Send a POST request with { messages: [...] } to analyse messages.",
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const messages = body.messages;

    if (!validateMessages(messages)) {
      return NextResponse.json(
        {
          error:
            "Invalid request. Expected body to contain messages as an array.",
        },
        { status: 400 }
      );
    }

    const ruleResult = analyzeMessagesWithRules(messages);

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({
        ...ruleResult,
        mode: "rule_engine_only",
        note: "No Gemini API key found. Returned deterministic rule-engine result.",
      });
    }

    try {
      const geminiResult = await analyzeMessagesWithGemini(messages, ruleResult);

      const finalResult = mergeGeminiWithRuleGuardrails(
        geminiResult,
        ruleResult
      );

      return NextResponse.json({
        ...finalResult,
        mode: "gemini_with_rule_guardrails",
      });
    } catch (geminiError) {
      console.error("Gemini analysis failed. Falling back to rule engine:", geminiError);

      return NextResponse.json({
        ...ruleResult,
        mode: "rule_engine_only",
        note:
          "Gemini failed or returned invalid output. Returned deterministic rule-engine fallback.",
        gemini_error:
          geminiError instanceof Error ? geminiError.message : "Unknown Gemini error",
      });
    }
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to analyse messages.",
        detail: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}