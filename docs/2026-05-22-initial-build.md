# Initial Build — 2026-05-22

## What Was Built

A fully working single-page calorie tracker at `localhost:3000`. Users can:

- Browse 25 preloaded common foods in a searchable quick-add grid
- Click any food to open a serving picker modal
- Log the entry — it appears in the daily food log immediately
- See live-updated calorie total and macro breakdown (protein / carbs / fat)
- Delete any log entry with a single click
- Refresh the page and all data persists (SQLite database)

## Technical Choices & Rationale

### Next.js 16 (App Router)
Chosen over plain React + Vite because it provides API routes in the same project — no separate backend server needed. The App Router's server/client component split is clean for this use case: API routes handle DB access server-side, the UI runs entirely client-side.

### better-sqlite3 over alternatives
- **vs. Prisma + SQLite**: Prisma adds significant complexity (schema files, migrations, generated client) for a schema this simple. Raw SQL via better-sqlite3 is faster to write and easier to understand at a glance.
- **vs. localStorage**: LocalStorage is limited to ~5 MB, can't be queried, and won't scale if we add historical views or CSV export later. SQLite gives us a real queryable store with zero network round-trips.
- **vs. PostgreSQL/MySQL**: A hosted database is overkill for a local single-user app with no accounts.

### Tailwind CSS v4
The scaffolded template already included Tailwind v4. v4 drops the `tailwind.config.js` file in favor of CSS-first configuration, which reduces boilerplate.

### No global state library (Zustand, Redux, etc.)
State is a flat `{ foods, entries, selectedFood }` object managed by `useState` in `page.tsx`. Props drilling is only one level deep. Adding Zustand or Context would be premature complexity.

### Singleton DB connection with `global._db`
Next.js hot-reloads modules in dev mode, which would create a new database connection on every reload without the global singleton. The `global._db` pattern is the standard Next.js workaround for stateful server-side singletons (database clients, SDK instances, etc.).

### `serverExternalPackages: ["better-sqlite3"]` in next.config.ts
better-sqlite3 is a native Node.js addon (compiled C++ via node-gyp). Webpack cannot bundle native addons, so we tell Next.js to require it at runtime rather than bundling it. This is Next.js's built-in mechanism for native modules.

## Files Created

```
app/lib/db.ts
app/api/foods/route.ts
app/api/log/route.ts
app/api/log/[id]/route.ts
app/components/CalorieSummary.tsx
app/components/FoodSearch.tsx
app/components/ServingModal.tsx
app/components/FoodLog.tsx
app/page.tsx              (replaced scaffold default)
app/layout.tsx            (updated metadata + simplified fonts)
next.config.ts            (added serverExternalPackages)
CLAUDE.md
docs/2026-05-22-initial-build.md
```

## Known Limitations / Future Work

- No custom food entry — only the 25 preloaded foods can be logged
- No date navigation — always shows today's date
- No calorie goal — no way to set a target and see progress toward it
- No data export
- `GEMINI_API_KEY` in `.env` is reserved but not wired up yet
