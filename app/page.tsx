"use client";

import { useState, useEffect, useCallback } from "react";
import CalorieSummary from "@/app/components/CalorieSummary";
import FoodSearch from "@/app/components/FoodSearch";
import ServingModal from "@/app/components/ServingModal";
import FoodLog from "@/app/components/FoodLog";
import type { Food, LogEntryWithFood } from "@/app/lib/db";
import type { MealCategory } from "@/app/lib/constants";
import type { NutritionItem } from "@/app/lib/gemini";

function todayString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function Home() {
  const [foods, setFoods] = useState<Food[]>([]);
  const [entries, setEntries] = useState<LogEntryWithFood[]>([]);
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [loading, setLoading] = useState(true);
  const date = todayString();

  const loadEntries = useCallback(async () => {
    const res = await fetch(`/api/log?date=${date}`);
    const data = await res.json();
    setEntries(data);
  }, [date]);

  const loadFoods = useCallback(async () => {
    const data = await fetch("/api/foods").then((r) => r.json());
    setFoods(data);
  }, []);

  useEffect(() => {
    Promise.all([loadFoods(), loadEntries()]).finally(() => setLoading(false));
  }, [loadFoods, loadEntries]);

  async function handleLog(foodId: number, servings: number, mealCategory: MealCategory) {
    await fetch("/api/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ food_id: foodId, date, servings, meal_category: mealCategory }),
    });
    setSelectedFood(null);
    loadEntries();
  }

  async function handleDelete(id: number) {
    await fetch(`/api/log/${id}`, { method: "DELETE" });
    loadEntries();
  }

  async function handleLogItems(items: NutritionItem[], mealCategory: MealCategory) {
    await Promise.all(
      items.map((item) =>
        fetch("/api/log/custom", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...item, date, servings: 1, meal_category: mealCategory }),
        })
      )
    );
    await Promise.all([loadEntries(), loadFoods()]);
  }

  const displayDate = new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* App header */}
      <header className="bg-slate-900 text-white sticky top-0 z-10 border-b border-slate-800">
        <div className="max-w-2xl mx-auto px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-emerald-500 rounded-lg flex items-center justify-center shrink-0">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a9 9 0 0 1 9 9c0 4.97-4.03 9-9 9S3 15.97 3 11a9 9 0 0 1 9-9z"/>
                <path d="M12 6v6l4 2"/>
              </svg>
            </div>
            <span className="text-sm font-bold tracking-tight">NutriTrack</span>
          </div>
          <span className="text-xs text-slate-400 font-medium">{displayDate}</span>
        </div>
      </header>

      {/* Calorie + macro summary */}
      <CalorieSummary entries={entries} />

      <main className="max-w-2xl mx-auto pb-16">
        <FoodSearch foods={foods} onSelect={setSelectedFood} onLogItems={handleLogItems} />
        <div className="h-px bg-gray-100 mx-5" />
        <FoodLog entries={entries} onDelete={handleDelete} loading={loading} />
      </main>

      <ServingModal
        food={selectedFood}
        onClose={() => setSelectedFood(null)}
        onLog={handleLog}
      />
    </div>
  );
}
