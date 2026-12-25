import { NextResponse } from "next/server";
import { answerQuestion, answerTopic } from "@/modules/assistant/answers";
import { isTopic } from "@/modules/assistant/topics";

export const dynamic = "force-dynamic";

/**
 * Read-only: maps a question or a named topic to one of a fixed set of workspace queries. No free-form queries,
 * no writes, no sends. TODO(auth): require a session once sign-in exists.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { question?: unknown; topic?: unknown };
  if (isTopic(body.topic)) return NextResponse.json(answerTopic(body.topic));
  if (typeof body.question === "string" && body.question.length <= 500) return NextResponse.json(answerQuestion(body.question));
  return NextResponse.json({ error: "Send a question or a topic." }, { status: 400 });
}
