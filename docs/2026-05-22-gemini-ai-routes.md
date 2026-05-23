# Gemini AI Nutrition Routes — 2026-05-22

## What Was Added

Two new server-side API routes that use Google Gemini to analyze food and return structured nutritional data. The frontend was not changed.

### `POST /api/ai/text`
Accepts `{ query: string }` — a plain-language description of a meal (e.g., "grilled chicken with rice and salad"). Returns a breakdown of all identified components with calories and macros, plus totals.

### `POST /api/ai/image`
Accepts `multipart/form-data` with an `image` field (JPEG, PNG, WebP, HEIC up to 10 MB). Sends the image to Gemini Vision, which identifies food items and estimates nutrition. Returns the same structured response shape as the text route.

### Shared response shape (both routes)
```json
{
  "description": "brief summary of the meal",
  "items": [
    {
      "name": "Food name",
      "calories": 165,
      "protein": 31.0,
      "carbs": 0.0,
      "fat": 3.6,
      "serving_size": 100,
      "serving_unit": "g"
    }
  ],
  "totals": {
    "calories": 165,
    "protein": 31.0,
    "carbs": 0.0,
    "fat": 3.6
  }
}
```

## Files Added / Changed

```
app/lib/gemini.ts              — new: Gemini client, types, analyzeText(), analyzeImage()
app/api/ai/text/route.ts       — new: POST handler for text queries
app/api/ai/image/route.ts      — new: POST handler for image uploads
CLAUDE.md                      — updated: tech stack, folder structure, API table, env vars
docs/2026-05-22-gemini-ai-routes.md — this file
package.json                   — added @google/genai ^2.6.0
```

## Technical Decisions

### Model: `gemini-2.5-flash-lite`
The user specified this model. It's the fastest/cheapest Gemini variant, well-suited for structured extraction tasks like nutrition lookup where cost-per-call matters (this could be called on every meal photo).

### SDK: `@google/genai` (not `@google/generative-ai`)
`@google/genai` is the current recommended Google AI SDK (the older `@google/generative-ai` package is in maintenance mode). The newer SDK provides a cleaner API surface and will receive future model features first.

### Structured output via `responseSchema`
Both routes use `responseMimeType: "application/json"` + `responseSchema` in the Gemini config. This enforces the response shape at the model level — Gemini is constrained to produce valid JSON matching the schema rather than free-form text. This eliminates fragile regex parsing or "extract JSON from markdown" hacks that break on edge cases.

### Shared system instruction
Both routes share the same system instruction (defined once in `gemini.ts`). The instruction tells Gemini to:
- Use USDA/FDA nutritional standards
- Break complex meals into individual components
- Keep numeric types as numbers (not strings)
- Ensure totals equal the mathematical sum of items

This avoids drift between the text and image routes returning differently structured data.

### Single `getClient()` call per request (no singleton)
Unlike the SQLite layer, the Gemini client is not a singleton. Each request creates a new `GoogleGenAI` instance. This is intentional: the Gemini SDK client is stateless (no connection pooling, no open socket), so singleton caching provides no benefit and would hold a reference to the API key string unnecessarily across requests.

### Validation before hitting the API
Both routes validate their inputs (presence, type, size, mime type) before calling Gemini. This avoids wasting API quota on bad requests and returns clear HTTP error codes (400, 413, 415) that the future frontend can handle.

### Image size limit: 10 MB
Gemini's own limit for inline image data is 20 MB. We halve it to 10 MB to account for base64 encoding overhead (base64 increases size by ~33%) and to keep API latency reasonable for mobile uploads.

## Known Limitations

- No caching — identical queries hit the Gemini API every time (a future improvement could cache by query hash)
- No rate limiting — the routes are unprotected; add a rate limiter before any public exposure
- Nutrition estimates are AI-generated and may have errors, especially for unusual or mixed dishes
- HEIC images from iPhones are accepted but Gemini's handling depends on server-side transcoding availability
