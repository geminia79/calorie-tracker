"use client";

import type { LogEntryWithFood } from "@/app/lib/db";
import type { MealCategory } from "@/app/lib/constants";

const CATEGORIES: MealCategory[] = ["Breakfast", "Lunch", "Dinner", "Snack", "Uncategorized"];

const CATEGORY_META: Record<MealCategory, { icon: string; label: string }> = {
  Breakfast: { icon: "🌅", label: "Breakfast" },
  Lunch: { icon: "☀️", label: "Lunch" },
  Dinner: { icon: "🌙", label: "Dinner" },
  Snack: { icon: "🍎", label: "Snack" },
  Uncategorized: { icon: "📋", label: "Other" },
};

interface Props {
  entries: LogEntryWithFood[];
  onDelete: (id: number) => void;
  loading?: boolean;
}

export default function FoodLog({ entries, onDelete, loading }: Props) {
  if (loading) {
    return (
      <div className="px-5 py-6">
        <div className="h-3 w-24 bg-gray-200 rounded animate-pulse mb-5" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-gray-100 rounded-2xl px-4 py-3 shadow-sm">
              <div className="h-4 w-32 bg-gray-200 rounded animate-pulse mb-2" />
              <div className="h-3 w-20 bg-gray-100 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const grouped = CATEGORIES.reduce((acc, cat) => {
    const catEntries = entries.filter(
      (e) => (e.meal_category || "Uncategorized") === cat
    );
    if (catEntries.length > 0) acc[cat] = catEntries;
    return acc;
  }, {} as Partial<Record<MealCategory, LogEntryWithFood[]>>);

  const hasEntries = entries.length > 0;

  return (
    <div className="px-5 py-6">
      <h2 className="text-[10px] font-semibold tracking-widest text-gray-400 uppercase mb-4">
        Today&apos;s Log
      </h2>

      {!hasEntries ? (
        <div className="text-center py-14">
          <span className="text-5xl block mb-3">🍽️</span>
          <p className="text-sm font-semibold text-gray-500">No meals logged yet</p>
          <p className="text-xs text-gray-400 mt-1">
            Use the search above to add your first food
          </p>
        </div>
      ) : (
        <div className="space-y-7">
          {CATEGORIES.map((cat) => {
            const catEntries = grouped[cat];
            if (!catEntries) return null;
            const catTotal = catEntries.reduce(
              (s, e) => s + e.calories * e.servings,
              0
            );
            const meta = CATEGORY_META[cat];
            return (
              <section key={cat}>
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm leading-none">{meta.icon}</span>
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {meta.label}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-gray-400 tabular-nums">
                    {Math.round(catTotal)} kcal
                  </span>
                </div>
                <ul className="space-y-2">
                  {catEntries.map((entry) => (
                    <EntryCard key={entry.entry_id} entry={entry} onDelete={onDelete} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function EntryCard({
  entry,
  onDelete,
}: {
  entry: LogEntryWithFood;
  onDelete: (id: number) => void;
}) {
  const kcal = Math.round(entry.calories * entry.servings);
  const protein = Math.round(entry.protein * entry.servings);
  const carbs = Math.round(entry.carbs * entry.servings);
  const fat = Math.round(entry.fat * entry.servings);
  const servingLabel =
    entry.servings === 1
      ? `${entry.serving_size} ${entry.serving_unit}`
      : `${entry.servings} × ${entry.serving_size} ${entry.serving_unit}`;

  return (
    <li className="bg-white border border-gray-100 rounded-2xl px-4 py-3 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate leading-snug">
            {entry.name}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">{servingLabel}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0 pt-0.5">
          <span className="text-sm font-bold text-gray-800 tabular-nums">{kcal} kcal</span>
          <button
            onClick={() => onDelete(entry.entry_id)}
            className="w-6 h-6 flex items-center justify-center rounded-full text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors text-base leading-none"
            aria-label="Remove entry"
          >
            ×
          </button>
        </div>
      </div>
      <div className="flex gap-2 mt-2.5">
        <MacroBadge label="P" value={protein} className="text-sky-700 bg-sky-50" />
        <MacroBadge label="C" value={carbs} className="text-amber-700 bg-amber-50" />
        <MacroBadge label="F" value={fat} className="text-rose-700 bg-rose-50" />
      </div>
    </li>
  );
}

function MacroBadge({
  label,
  value,
  className,
}: {
  label: string;
  value: number;
  className: string;
}) {
  return (
    <span
      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${className}`}
    >
      {label} {value}g
    </span>
  );
}
