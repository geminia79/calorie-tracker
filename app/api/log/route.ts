import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/app/lib/db";

export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date");
  if (!date) return NextResponse.json({ error: "date required" }, { status: 400 });

  const db = getDb();
  const entries = db
    .prepare(
      `SELECT
        le.id as entry_id,
        le.food_id,
        le.date,
        le.servings,
        le.logged_at,
        le.meal_category,
        f.name,
        f.calories,
        f.protein,
        f.carbs,
        f.fat,
        f.serving_size,
        f.serving_unit
      FROM log_entries le
      JOIN foods f ON le.food_id = f.id
      WHERE le.date = ?
      ORDER BY le.logged_at ASC`
    )
    .all(date);

  return NextResponse.json(entries);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { food_id, date, servings, meal_category = "Uncategorized" } = body as {
    food_id: number;
    date: string;
    servings: number;
    meal_category?: string;
  };

  if (!food_id || !date || !servings) {
    return NextResponse.json({ error: "food_id, date, servings required" }, { status: 400 });
  }

  const db = getDb();
  const result = db
    .prepare("INSERT INTO log_entries (food_id, date, servings, logged_at, meal_category) VALUES (?, ?, ?, ?, ?)")
    .run(food_id, date, servings, new Date().toISOString(), meal_category);

  return NextResponse.json({ id: result.lastInsertRowid }, { status: 201 });
}
