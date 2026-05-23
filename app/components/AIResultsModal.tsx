"use client";

import { useState, useEffect } from "react";
import type { NutritionItem, NutritionResponse } from "@/app/lib/gemini";
import { type MealCategory, MEAL_CATEGORIES } from "@/app/lib/constants";

interface Props {
  result: NutritionResponse | null;
  imagePreview: string | null;
  onClose: () => void;
  onLog: (items: NutritionItem[], mealCategory: MealCategory) => Promise<void>;
}

function guessCategory(): MealCategory {
  const h = new Date().getHours();
  if (h < 10) return "Breakfast";
  if (h < 13) return "Lunch";
  if (h < 17) return "Snack";
  return "Dinner";
}

export default function AIResultsModal({ result, imagePreview, onClose, onLog }: Props) {
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [logging, setLogging] = useState(false);
  const [category, setCategory] = useState<MealCategory>(guessCategory());

  useEffect(() => {
    if (result) {
      setChecked(new Set(result.items.map((_, i) => i)));
      setCategory(guessCategory());
    }
  }, [result]);

  if (!result) return null;

  const allChecked = checked.size === result.items.length;

  function toggle(i: number) {
    setChecked((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  }

  function toggleAll() {
    setChecked(allChecked ? new Set() : new Set(result!.items.map((_, i) => i)));
  }

  async function handleLog() {
    const selected = result!.items.filter((_, i) => checked.has(i));
    if (!selected.length) return;
    setLogging(true);
    try {
      await onLog(selected, category);
      onClose();
    } finally {
      setLogging(false);
    }
  }

  const selectedTotal = result.items
    .filter((_, i) => checked.has(i))
    .reduce((sum, item) => sum + item.calories, 0);

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 px-0 sm:px-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-md max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle bar on mobile */}
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mt-4 mb-0 sm:hidden shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 shrink-0">
          <div>
            <h3 className="text-base font-bold text-gray-900">AI Nutrition Analysis</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {result.items.length} item{result.items.length !== 1 ? "s" : ""} identified
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 transition-colors text-lg leading-none"
          >
            ×
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 pb-2 space-y-4">
          {/* Image preview */}
          {imagePreview && (
            <img
              src={imagePreview}
              alt="Meal photo"
              className="w-full max-h-36 object-cover rounded-2xl"
            />
          )}

          {/* Description */}
          <div className="bg-slate-50 rounded-xl px-4 py-3">
            <p className="text-sm text-gray-700 italic leading-relaxed">
              &ldquo;{result.description}&rdquo;
            </p>
            <p className="text-xs text-gray-400 mt-1.5 font-medium">
              {Math.round(result.totals.calories)} kcal total
            </p>
          </div>

          {/* Select all toggle */}
          <div className="flex justify-end">
            <button
              onClick={toggleAll}
              className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold"
            >
              {allChecked ? "Deselect all" : "Select all"}
            </button>
          </div>

          {/* Items checklist */}
          <ul className="space-y-2">
            {result.items.map((item, i) => (
              <li
                key={i}
                onClick={() => toggle(i)}
                className={`flex items-start gap-3 rounded-2xl border px-4 py-3 cursor-pointer transition-colors ${
                  checked.has(i)
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-gray-100 bg-white hover:bg-gray-50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked.has(i)}
                  onChange={() => toggle(i)}
                  onClick={(e) => e.stopPropagation()}
                  className="mt-0.5 h-4 w-4 rounded accent-emerald-600 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-900 truncate">{item.name}</p>
                    <p className="text-sm font-bold text-gray-800 tabular-nums shrink-0">
                      {Math.round(item.calories)} kcal
                    </p>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {item.serving_size} {item.serving_unit}
                  </p>
                  <div className="flex gap-3 mt-1.5">
                    <span className="text-[11px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full">
                      P {Math.round(item.protein * 10) / 10}g
                    </span>
                    <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                      C {Math.round(item.carbs * 10) / 10}g
                    </span>
                    <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                      F {Math.round(item.fat * 10) / 10}g
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer: meal category + log button */}
        <div className="px-5 pb-7 sm:pb-5 pt-3 border-t border-gray-100 shrink-0 space-y-3">
          <div>
            <p className="text-xs font-medium text-gray-500 mb-2">Log to meal</p>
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
            onClick={handleLog}
            disabled={checked.size === 0 || logging}
            className="w-full bg-emerald-600 text-white rounded-2xl py-3.5 font-semibold hover:bg-emerald-700 active:scale-95 transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 flex items-center justify-center gap-2"
          >
            {logging ? (
              <>
                <Spinner />
                Logging…
              </>
            ) : checked.size === 0 ? (
              "Select items to log"
            ) : (
              `Add to ${category} · ${Math.round(selectedTotal)} kcal`
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
  );
}
