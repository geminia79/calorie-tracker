# Frontend AI Integration — 2026-05-22

## What Was Added

Wired the existing Gemini API routes into the frontend so users have three ways to add food. The "Add Food" section is now a tabbed panel:

### Quick Add (unchanged)
The existing search-and-click food grid. All 25 hardcoded foods plus any foods previously identified by AI.

### Describe It tab (new)
A textarea where the user types a plain-English meal description (e.g. "two eggs and toast"). On submit, calls `POST /api/ai/text`, shows a spinner, then opens the AI Results Modal with the identified items.

- Ctrl+Enter keyboard shortcut to submit
- Amber error box on failure (network error, API error, invalid key, etc.)

### Photo tab (new)
A drag-and-drop upload zone. After selecting an image:
- Shows a rounded preview of the photo
- "Analyze Photo" button calls `POST /api/ai/image` via FormData
- Spinner while waiting for Gemini Vision
- Error box on failure

### AI Results Modal (new)
Shared confirmation step for both AI tabs:
- Optional image preview (photo tab only)
- Quoted description from Gemini
- Total kcal across all items
- Checklist of identified foods — all checked by default
- Per-item: name, kcal, P/C/F badges, serving size
- "Select all / Deselect all" toggle
- "Log Selected (N kcal)" button — disabled when nothing checked
- Spinner while logging, modal closes on success

### `POST /api/log/custom` (new backend route)
Lets the frontend log any nutrition item, whether or not it exists in the `foods` table:
1. Looks up the food by name (case-insensitive) — reuses existing if found
2. Inserts a new food record if not found
3. Inserts the log entry at 1 serving

## Files Added / Changed

```
app/api/log/custom/route.ts     — new: POST handler for AI-identified items
app/components/AIResultsModal.tsx — new: confirmation + logging UI
app/components/FoodSearch.tsx   — major refactor: tabbed UI with AI integration
app/page.tsx                    — minor: loadFoods(), handleLogItems(), onLogItems prop
CLAUDE.md                       — updated: components, API table, what's next
docs/2026-05-22-frontend-ai-integration.md — this file
```

## Technical Decisions

### All AI state lives in FoodSearch, not page.tsx
The AI flow (query → loading → result modal → log) is entirely self-contained in FoodSearch. Only the final confirmed log action bubbles up via `onLogItems(items)`. This keeps page.tsx from becoming a state dump and makes FoodSearch independently testable.

### `import type` for NutritionItem/NutritionResponse in client components
`gemini.ts` imports `@google/genai` (a Node.js-only SDK). Using `import type { NutritionItem }` in client components is safe because TypeScript `import type` is erased at compile time — Webpack never sees a runtime dependency on `gemini.ts` from the browser bundle. This avoids a separate `types.ts` file while keeping the server SDK off the client.

### AI items default to 1 serving
The AIResultsModal logs selected items at 1 serving each. Alternatives considered:
- Per-item serving slider in the modal → too much UI for a confirmation step
- Open ServingModal per item after confirmation → too many modals in sequence
The 1-serving default is intentional. Users who need different amounts can delete the entry and re-add via Quick Add (the AI food will now appear there) or wait for a future serving-adjustment feature.

### AI-identified foods are upserted into the `foods` table
When `POST /api/log/custom` runs, it checks if a food with the same name already exists (case-insensitive). If yes, it reuses that food's id. If no, it inserts a new food record.

Consequence: AI-identified foods appear in the Quick Add grid on the next page load. This is intentional — if you log "Grilled Salmon" once via AI, it becomes a quick-add item for future sessions.

### Photo tab uses FileReader for preview, not URL.createObjectURL
`URL.createObjectURL` creates an object URL that's automatically revoked when the document unloads, which is fine. `FileReader` + `readAsDataURL` produces a persistent base64 data-URL that stays valid regardless of tab/component lifecycle changes. Since the same data-URL is passed to AIResultsModal (which renders in a portal overlay), using a data-URL avoids any potential object-URL revocation issues during modal rendering.

### Parallel logging with Promise.all
When multiple items are selected in AIResultsModal, `handleLogItems` in page.tsx fires all `/api/log/custom` requests in parallel (`Promise.all`) and then reloads entries and foods together. This is faster than sequential logging and safe because each request is independent (separate food upsert + log insert).

## Known Limitations

- AI-logged items always log at 1 serving — no serving adjustment in the confirmation modal
- No size/resolution check on the client side before upload (server enforces 10 MB)
- If the AI identifies duplicate component names (e.g., two items both called "Rice"), both will be checked by default and both will log
