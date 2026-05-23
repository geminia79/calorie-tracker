"use client";

import type { LogEntryWithFood } from "@/app/lib/db";

const GOAL_CAL = 2000;
const MACRO_GOALS = { protein: 150, carbs: 250, fat: 65 };

interface Props {
  entries: LogEntryWithFood[];
}

export default function CalorieSummary({ entries }: Props) {
  const t = entries.reduce(
    (a, e) => ({
      calories: a.calories + e.calories * e.servings,
      protein: a.protein + e.protein * e.servings,
      carbs: a.carbs + e.carbs * e.servings,
      fat: a.fat + e.fat * e.servings,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const consumed = Math.round(t.calories);
  const remaining = Math.max(GOAL_CAL - consumed, 0);
  const over = Math.max(consumed - GOAL_CAL, 0);
  const pct = Math.min((consumed / GOAL_CAL) * 100, 100);

  const barColor =
    pct < 75 ? "bg-emerald-400" : pct < 100 ? "bg-amber-400" : "bg-red-400";

  return (
    <div className="bg-slate-800 text-white">
    <div className="max-w-2xl mx-auto px-5 py-5">
      {/* Calorie row */}
      <div className="flex items-end justify-between mb-2">
        <div>
          <p className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase mb-0.5">
            Calories Today
          </p>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold tabular-nums leading-none">
              {consumed.toLocaleString()}
            </span>
            <span className="text-slate-400 text-sm">/ {GOAL_CAL.toLocaleString()} kcal</span>
          </div>
        </div>
        <div className="text-right pb-0.5">
          {over > 0 ? (
            <span className="text-red-400 text-sm font-semibold">+{over.toLocaleString()} kcal over</span>
          ) : (
            <span className="text-slate-400 text-sm">{remaining.toLocaleString()} remaining</span>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-slate-600/70 rounded-full overflow-hidden mb-5">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Macro bars */}
      <div className="grid grid-cols-3 gap-4">
        <MacroBar
          label="Protein"
          value={t.protein}
          goal={MACRO_GOALS.protein}
          color="bg-sky-400"
        />
        <MacroBar
          label="Carbs"
          value={t.carbs}
          goal={MACRO_GOALS.carbs}
          color="bg-amber-400"
        />
        <MacroBar
          label="Fat"
          value={t.fat}
          goal={MACRO_GOALS.fat}
          color="bg-rose-400"
        />
      </div>
    </div>
    </div>
  );
}

function MacroBar({
  label,
  value,
  goal,
  color,
}: {
  label: string;
  value: number;
  goal: number;
  color: string;
}) {
  const pct = Math.min((value / goal) * 100, 100);
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className="text-slate-400 tabular-nums">{Math.round(value)}g</span>
      </div>
      <div className="h-1.5 bg-slate-600/70 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-[11px] text-slate-500 mt-1">of {goal}g</p>
    </div>
  );
}
