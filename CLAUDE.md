# NutriTrack — Calorie Tracker

A single-page web app for tracking daily calorie and macro intake. No accounts, no login — just open it and log what you eat.

## What It Does

- **Daily goal progress** — 2,000 kcal target with a color-coded bar (green → amber → red)
- **Macro breakdown** — Protein, Carbs, Fat bars against daily goals (150g / 250g / 65g)
- **Meal categories** — log entries under Breakfast, Lunch, Dinner, or Snack; grouped in the log with per-meal totals
- **Quick Add** — searchable grid of 25 preloaded common foods; click → set servings + meal → logged instantly
- **AI food entry** — describe a meal in text or snap a photo; Gemini identifies items, you confirm before logging
- **Persistent log** — SQLite database; refreshing keeps your data
- **Delete entries** — × on any card removes it instantly

## How to Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The SQLite database is created automatically at `data/calorie-tracker.db` on first run.

> **After schema changes** restart the dev server — the `global._db` singleton persists hot reloads, so ALTER TABLE migrations only run on a fresh start.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router), TypeScript |
| Styling | Tailwind CSS v4 |
| Database | SQLite via `better-sqlite3` |
| AI | Google Gemini (`gemini-2.5-flash-lite`) via `@google/genai` |
| Runtime | Node.js (API routes), React 19 (client) |

## Folder Structure

```
app/
├── lib/
│   ├── db.ts           — SQLite singleton, schema, seed data, migrations
│   ├── constants.ts    — MealCategory type + MEAL_CATEGORIES (client-safe)
│   └── gemini.ts       — Gemini client, analyzeText(), analyzeImage()
├── api/
│   ├── foods/route.ts          — GET /api/foods?q=query
│   ├── log/route.ts            — GET + POST /api/log?date=YYYY-MM-DD
│   ├── log/[id]/route.ts       — DELETE /api/log/:id
│   ├── log/custom/route.ts     — POST /api/log/custom (AI items)
│   └── ai/
│       ├── text/route.ts       — POST /api/ai/text
│       └── image/route.ts      — POST /api/ai/image
├── components/
│   ├── CalorieSummary.tsx  — Calorie counter + progress bar + macro bars
│   ├── FoodSearch.tsx      — Tabbed add-food panel (Quick Add / Describe It / Photo)
│   ├── AIResultsModal.tsx  — AI item confirmation modal with meal category selector
│   ├── ServingModal.tsx    — Serving picker + meal category selector
│   └── FoodLog.tsx         — Entries grouped by meal category with macro badges
├── page.tsx            — Root client component, state orchestration
└── layout.tsx          — HTML shell, metadata
data/
└── calorie-tracker.db  — SQLite database (gitignored, auto-created)
docs/
├── 2026-05-22-initial-build.md
└── 2026-05-23-design-polish.md
```

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/foods?q=<query>` | Search foods (returns all if no query) |
| GET | `/api/log?date=YYYY-MM-DD` | Fetch log entries for a date |
| POST | `/api/log` | Add entry `{ food_id, date, servings, meal_category? }` |
| DELETE | `/api/log/:id` | Remove a log entry |
| POST | `/api/ai/text` | AI nutrition lookup — body: `{ query: string }` |
| POST | `/api/ai/image` | AI meal photo analysis — body: `FormData` with `image` field |
| POST | `/api/log/custom` | Log an AI item — body: NutritionItem + `{ date, servings, meal_category? }` |

`meal_category` is one of `"Breakfast" | "Lunch" | "Dinner" | "Snack"`. Defaults to `"Uncategorized"` if omitted.

## Environment Variables

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Google Gemini API key — required for `/api/ai/*` routes |

## Design Tokens

| Element | Value |
|---|---|
| App brand | NutriTrack |
| Daily calorie goal | 2,000 kcal |
| Macro goals | Protein 150g · Carbs 250g · Fat 65g |
| Progress colors | Green < 75% · Amber 75–99% · Red ≥ 100% |
| Macro colors | Sky (protein) · Amber (carbs) · Rose (fat) |

## Next Steps

- **Deploy to Vercel** — add `GEMINI_API_KEY` as an env secret; swap SQLite for Turso (libSQL) for edge compatibility
- **Food history charts** — weekly/monthly calorie and macro trends using Recharts or Chart.js
- **User preferences** — configurable calorie/macro goals stored in localStorage
- **Barcode scanning** — use the device camera + Open Food Facts API for packaged food lookup
- **Date navigation** — browse past days with prev/next arrow controls
- **Export CSV** — download the full log for use in spreadsheets
