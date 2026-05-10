import { NextResponse } from "next/server";
import { Message } from "../../../lib/types";
import { analyzeMessagesWithRules } from "../../../lib/ruleEngine";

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

    const result = analyzeMessagesWithRules(messages);

    return NextResponse.json({
      ...result,
      mode: "rule_engine_only",
    });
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
