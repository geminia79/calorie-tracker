import { NextRequest, NextResponse } from "next/server";
import { analyzeText } from "@/app/lib/gemini";

export async function POST(request: NextRequest) {
  let query: string;
  try {
    const body = await request.json();
    query = body?.query?.trim();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  if (!query) {
    return NextResponse.json({ error: "query field is required" }, { status: 400 });
  }

  try {
    const result = await analyzeText(query);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI analysis failed";
    console.error("[ai/text]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
