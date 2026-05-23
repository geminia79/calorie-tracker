import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/app/lib/db";

export async function POST(request: NextRequest) {
  let body: {
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    serving_size: number;
    serving_unit: string;
    date: string;
    servings: number;
    meal_category?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const { name, calories, protein, carbs, fat, serving_size, serving_unit, date, servings, meal_category = "Uncategorized" } = body;

  if (!name || calories == null || protein == null || carbs == null || fat == null ||
      serving_size == null || !serving_unit || !date || servings == null) {
    return NextResponse.json({ error: "all fields required" }, { status: 400 });
  }

  const db = getDb();

  // Upsert: find existing food by name (case-insensitive) or insert new
  const existing = db
    .prepare("SELECT id FROM foods WHERE LOWER(name) = LOWER(?) LIMIT 1")
    .get(name) as { id: number } | undefined;

  const foodId = existing
    ? existing.id
    : (db
        .prepare(
          "INSERT INTO foods (name, calories, protein, carbs, fat, serving_size, serving_unit) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .run(name, Math.round(calories), protein, carbs, fat, serving_size, serving_unit)
        .lastInsertRowid as number);

  const entry = db
    .prepare("INSERT INTO log_entries (food_id, date, servings, logged_at, meal_category) VALUES (?, ?, ?, ?, ?)")
    .run(foodId, date, servings, new Date().toISOString(), meal_category);

  return NextResponse.json({ id: entry.lastInsertRowid }, { status: 201 });
}
