"use client";

import { useState, useEffect } from "react";
import type { Food } from "@/app/lib/db";
import { type MealCategory, MEAL_CATEGORIES } from "@/app/lib/constants";

interface Props {
  food: Food | null;
  onClose: () => void;
  onLog: (foodId: number, servings: number, mealCategory: MealCategory) => void;
}

function guessCategory(): MealCategory {
  const h = new Date().getHours();
  if (h < 10) return "Breakfast";
  if (h < 13) return "Lunch";
  if (h < 17) return "Snack";
  return "Dinner";
}

export default function ServingModal({ food, onClose, onLog }: Props) {
  const [servings, setServings] = useState(1);
  const [category, setCategory] = useState<MealCategory>(guessCategory());

  useEffect(() => {
    if (food) {
      setServings(1);
      setCategory(guessCategory());
    }
  }, [food]);

  if (!food) return null;

  const totalCal = Math.round(food.calories * servings);
  const totalProtein = Math.round(food.protein * servings * 10) / 10;
  const totalCarbs = Math.round(food.carbs * servings * 10) / 10;
  const totalFat = Math.round(food.fat * servings * 10) / 10;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 px-0 sm:px-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-sm p-6 pb-8 sm:pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle bar on mobile */}
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-5 sm:hidden" />

        <div className="flex items-start justify-between mb-5">
          <div>
            <h3 className="text-lg font-bold text-gray-900 leading-tight">{food.name}</h3>
            <p className="text-sm text-gray-400 mt-0.5">
              {food.serving_size} {food.serving_unit} per serving
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 transition-colors text-lg leading-none ml-4 shrink-0"
          >
            ×
          </button>
        </div>

        {/* Nutrition preview */}
        <div className="bg-slate-50 rounded-2xl p-4 mb-5">
          <p className="text-3xl font-bold text-emerald-600 text-center tabular-nums">
            {totalCal} <span className="text-base font-semibold text-emerald-500">kcal</span>
          </p>
          <div className="flex justify-center gap-5 mt-2">
            <NutriBit label="Protein" value={totalProtein} color="text-sky-600" />
            <NutriBit label="Carbs" value={totalCarbs} color="text-amber-600" />
            <NutriBit label="Fat" value={totalFat} color="text-rose-600" />
          </div>
        </div>

        {/* Serving stepper */}
        <div className="flex items-center gap-3 mb-5">
          <label className="text-sm font-medium text-gray-700 shrink-0">Servings</label>
          <div className="flex items-center gap-2 flex-1 justify-end">
            <button
              onClick={() =>
                setServings((s) => Math.max(0.25, Math.round((s - 0.25) * 4) / 4))
              }
              className="w-9 h-9 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors text-lg font-light"
            >
              −
            </button>
            <input
              type="number"
              min={0.25}
              step={0.25}
              value={servings}
              onChange={(e) => setServings(Math.max(0.25, Number(e.target.value)))}
              className="w-20 border border-gray-200 rounded-xl px-3 py-2 text-center text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
            <button
              onClick={() => setServings((s) => Math.round((s + 0.25) * 4) / 4)}
              className="w-9 h-9 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors text-lg font-light"
            >
              +
            </button>
          </div>
        </div>

        {/* Meal category */}
        <div className="mb-5">
          <p className="text-sm font-medium text-gray-700 mb-2">Meal</p>
          <div className="flex gap-2 flex-wrap">
            {MEAL_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  category === cat
                    ? "bg-emerald-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={() => onLog(food.id, servings, category)}
          className="w-full bg-emerald-600 text-white rounded-2xl py-3.5 font-semibold hover:bg-emerald-700 active:scale-95 transition-all text-sm"
        >
          Add to {category}
        </button>
      </div>
    </div>
  );
}

function NutriBit({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="text-center">
      <p className={`text-xs font-semibold tabular-nums ${color}`}>{value}g</p>
      <p className="text-[10px] text-gray-400 mt-0.5">{label}</p>
    </div>
  );
}
