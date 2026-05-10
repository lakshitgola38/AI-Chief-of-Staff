import { NextResponse } from "next/server";
import messagesData from "../../../data/messages.json";
import { Message } from "../../../lib/types";

export async function GET() {
  const messages = messagesData as Message[];

  return NextResponse.json({
    messages,
    count: messages.length,
    source: "local_messages_json",
  });
}