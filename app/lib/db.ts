import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import type { MealCategory } from "./constants";

export type { MealCategory } from "./constants";
export { MEAL_CATEGORIES } from "./constants";

export interface Food {
  id: number;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  serving_size: number;
  serving_unit: string;
}

export interface LogEntryWithFood {
  entry_id: number;
  food_id: number;
  date: string;
  servings: number;
  logged_at: string;
  meal_category: MealCategory;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  serving_size: number;
  serving_unit: string;
}

const SEED_FOODS: Omit<Food, "id">[] = [
  { name: "Chicken Breast", calories: 165, protein: 31, carbs: 0, fat: 3.6, serving_size: 100, serving_unit: "g" },
  { name: "Brown Rice", calories: 216, protein: 5, carbs: 45, fat: 1.8, serving_size: 1, serving_unit: "cup cooked" },
  { name: "White Rice", calories: 206, protein: 4.3, carbs: 45, fat: 0.4, serving_size: 1, serving_unit: "cup cooked" },
  { name: "Eggs", calories: 72, protein: 6, carbs: 0.4, fat: 5, serving_size: 1, serving_unit: "large egg" },
  { name: "Banana", calories: 105, protein: 1.3, carbs: 27, fat: 0.4, serving_size: 1, serving_unit: "medium" },
  { name: "Apple", calories: 95, protein: 0.5, carbs: 25, fat: 0.3, serving_size: 1, serving_unit: "medium" },
  { name: "Oats", calories: 307, protein: 10.7, carbs: 55, fat: 5.3, serving_size: 100, serving_unit: "g dry" },
  { name: "Greek Yogurt", calories: 100, protein: 17, carbs: 6, fat: 0.7, serving_size: 170, serving_unit: "g" },
  { name: "Whole Milk", calories: 149, protein: 8, carbs: 12, fat: 8, serving_size: 1, serving_unit: "cup" },
  { name: "Cheddar Cheese", calories: 113, protein: 7, carbs: 0.4, fat: 9.3, serving_size: 1, serving_unit: "oz" },
  { name: "Broccoli", calories: 55, protein: 3.7, carbs: 11, fat: 0.6, serving_size: 1, serving_unit: "cup" },
  { name: "Sweet Potato", calories: 103, protein: 2.3, carbs: 24, fat: 0.1, serving_size: 1, serving_unit: "medium" },
  { name: "Salmon", calories: 208, protein: 20, carbs: 0, fat: 13, serving_size: 100, serving_unit: "g" },
  { name: "Tuna (canned)", calories: 109, protein: 25, carbs: 0, fat: 0.5, serving_size: 100, serving_unit: "g" },
  { name: "Ground Beef (lean)", calories: 218, protein: 22, carbs: 0, fat: 14, serving_size: 100, serving_unit: "g" },
  { name: "Whole Wheat Bread", calories: 69, protein: 3.6, carbs: 12, fat: 1.1, serving_size: 1, serving_unit: "slice" },
  { name: "White Bread", calories: 79, protein: 2.7, carbs: 15, fat: 1, serving_size: 1, serving_unit: "slice" },
  { name: "Pasta", calories: 220, protein: 8, carbs: 43, fat: 1.3, serving_size: 1, serving_unit: "cup cooked" },
  { name: "Olive Oil", calories: 119, protein: 0, carbs: 0, fat: 13.5, serving_size: 1, serving_unit: "tbsp" },
  { name: "Almonds", calories: 164, protein: 6, carbs: 6, fat: 14, serving_size: 1, serving_unit: "oz" },
  { name: "Peanut Butter", calories: 188, protein: 8, carbs: 6, fat: 16, serving_size: 2, serving_unit: "tbsp" },
  { name: "Black Beans", calories: 227, protein: 15, carbs: 41, fat: 0.9, serving_size: 1, serving_unit: "cup cooked" },
  { name: "Avocado", calories: 160, protein: 2, carbs: 9, fat: 15, serving_size: 1, serving_unit: "medium" },
  { name: "Orange Juice", calories: 112, protein: 1.7, carbs: 26, fat: 0.5, serving_size: 1, serving_unit: "cup" },
  { name: "Cottage Cheese", calories: 206, protein: 28, carbs: 8, fat: 9, serving_size: 1, serving_unit: "cup" },
];

declare global {
  // eslint-disable-next-line no-var
  var _db: Database.Database | undefined;
}

function initDb(): Database.Database {
  const dataDir = path.join(process.cwd(), "data");
  fs.mkdirSync(dataDir, { recursive: true });

  const db = new Database(path.join(dataDir, "calorie-tracker.db"));
  db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS foods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      calories INTEGER NOT NULL,
      protein REAL NOT NULL,
      carbs REAL NOT NULL,
      fat REAL NOT NULL,
      serving_size REAL NOT NULL,
      serving_unit TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS log_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      food_id INTEGER NOT NULL REFERENCES foods(id),
      date TEXT NOT NULL,
      servings REAL NOT NULL DEFAULT 1,
      logged_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_log_date ON log_entries(date);
  `);

  // Migration: add meal_category if it doesn't exist yet
  try {
    db.exec("ALTER TABLE log_entries ADD COLUMN meal_category TEXT NOT NULL DEFAULT 'Uncategorized'");
  } catch {
    // Column already exists
  }

  const count = (db.prepare("SELECT COUNT(*) as c FROM foods").get() as { c: number }).c;
  if (count === 0) {
    const insert = db.prepare(
      "INSERT INTO foods (name, calories, protein, carbs, fat, serving_size, serving_unit) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    const insertAll = db.transaction((foods: typeof SEED_FOODS) => {
      for (const f of foods) {
        insert.run(f.name, f.calories, f.protein, f.carbs, f.fat, f.serving_size, f.serving_unit);
      }
    });
    insertAll(SEED_FOODS);
  }

  return db;
}

export function getDb(): Database.Database {
  if (!global._db) {
    global._db = initDb();
  }
  return global._db;
}
