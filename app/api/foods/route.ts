import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/app/lib/db";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const db = getDb();

  const foods = q
    ? db.prepare("SELECT * FROM foods WHERE name LIKE ? ORDER BY name").all(`%${q}%`)
    : db.prepare("SELECT * FROM foods ORDER BY name").all();

  return NextResponse.json(foods);
}
