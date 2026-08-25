# AI Collaboration & Prompt Engineering Log

This file logs the AI interactions used to build the Videoselz Shoppable Video Analytics Dashboard, as required by the brief. AI was used to accelerate scaffolding and boilerplate; **every line was read, understood, and adjusted where needed** before committing.

**Primary tool:** Claude (Opus 4.8) running as a coding agent.

> Note to reviewer: entries are grouped by feature in the order they were built. The "Outcome & Adjustments" sections describe the real review/edit decisions made against the AI output.

---

## 1. Project architecture & scaffolding

- **Tool used:** Claude (Opus 4.8)
- **Context / task:** Decide the overall structure for a React + Express + SQLite take-home and scaffold the folders.
- **Exact prompt used:**

  > "I'm building a take-home: a shoppable-video analytics dashboard. Stack is React (Vite) frontend, Node/Express backend, SQLite. Styling must be CSS Modules (Tailwind is banned). Propose a clean monorepo layout with separate `backend/` and `frontend/` folders, and explain where the DB connection, schema, routes, and seed script should live. Keep it minimal and conventional."

- **Outcome & adjustments:** Adopted the suggested `backend/src/{db,routes}` + `frontend/src/{api,components,utils}` split. I moved schema into a standalone `schema.sql` file (rather than an inline template string) so it's readable and can be applied idempotently on boot.

---

## 2. Normalized database schema

- **Tool used:** Claude (Opus 4.8)
- **Context / task:** Write the SQL schema for products, videos, and engagement events.
- **Exact prompt used:**

  > "Write a normalized SQLite schema for three tables: products (id, name, price, created_at), videos (id, product_id FK, video_url, title, created_at), engagement_events (id, video_id FK, event_type, created_at). event_type must be constrained to 'view' | 'click' | 'add_to_cart'. Add sensible indexes for aggregating events per video. Make every statement idempotent."

- **Outcome & adjustments:** Added a `CHECK` constraint on `event_type` and `ON DELETE CASCADE` on both foreign keys. Added a composite index `(video_id, event_type)` specifically because the analytics query filters/counts by both. Enabled `PRAGMA foreign_keys = ON` per connection (SQLite defaults it off).

---

## 3. Analytics aggregation query (the hard part)

- **Tool used:** Claude (Opus 4.8)
- **Context / task:** Return each video with total views, clicks, and add_to_cart counts in one query, with pagination.
- **Exact prompt used:**

  > "Given the schema above, write a single SQL query returning each video with its product name/price and separate totals for views, clicks, and add_to_cart. It must still return videos that have zero events, support LIMIT/OFFSET pagination, and must NOT produce a cartesian product. Explain why your approach avoids row multiplication."

- **Outcome & adjustments:** The AI's first instinct was three separate joined subqueries. I rejected that in favour of a **single `LEFT JOIN` + `COUNT(CASE WHEN event_type = … THEN 1 END)`** conditional aggregation, which keeps counts correct and avoids the row multiplication that separate per-type joins would cause. Verified against a fixture dataset that a video with 5 views / 2 clicks / 1 cart reports exactly those numbers, and that a zero-event video still appears with zeros.

---

## 4. Event ingestion endpoint

- **Tool used:** Claude (Opus 4.8)
- **Context / task:** Implement `POST /api/events` to simulate webhook ingestion.
- **Exact prompt used:**

  > "Implement an Express route `POST /api/events` that accepts `{ videoId, eventType }`. Validate the payload (integer videoId, eventType in the allowed set), return 400 on bad input, 404 if the video doesn't exist, and 201 with the stored row on success. Use better-sqlite3 prepared statements."

- **Outcome & adjustments:** Kept the validation but added an explicit `findVideo` existence check so the client gets a clean `404` message instead of a raw foreign-key constraint error. Moved prepared statements to module scope so they compile once and are reused.

---

## 5. Frontend data fetching & state

- **Tool used:** Claude (Opus 4.8)
- **Context / task:** Wire up the React app to fetch analytics, paginate, and refresh after simulating traffic.
- **Exact prompt used:**

  > "In React (hooks, no state library), fetch `/api/analytics/videos` with page/limit, store data + pagination, and expose loading/error states. The KPI cards and chart need totals across ALL videos, but the table should be server-paginated. After a 'simulate' action, refresh the current view. Show me a clean component structure."

- **Outcome & adjustments:** Implemented two parallel fetches in `App.jsx` — one server-paginated (for the table), one large-page (for accurate KPI/chart totals). Wrapped the loader in `useCallback` and pass `targetPage` as an argument to avoid a stale-closure bug on `page`. Added an `initialLoading` flag so the first paint shows a single loader instead of flashing zeros.

---

## 6. Conversion-rate column & formatting utils

- **Tool used:** Claude (Opus 4.8)
- **Context / task:** Compute and display conversion rate on the frontend.
- **Exact prompt used:**

  > "Write small pure helpers: conversionRate(addToCarts, views) returning a 0–1 ratio (guard divide-by-zero), formatPercent, formatNumber (thousands separators), formatCurrency (USD). Then render a table conversion-rate cell showing the percentage plus a proportional bar."

- **Outcome & adjustments:** Kept helpers pure and in their own module so they're trivially testable. Verified `conversionRate(3, 0) === 0` (no `NaN`/`Infinity`). Capped the proportional bar width at 100% for the rare case where carts exceed views in noisy simulated data.

---

## 7. Simulate Traffic button

- **Tool used:** Claude (Opus 4.8)
- **Context / task:** Fire a realistic random event and refresh.
- **Exact prompt used:**

  > "Build a 'Simulate traffic' button that picks a random video and a random event type, POSTs to /api/events, then triggers a refresh. Weight the event types so views are most common and add_to_cart is rarest, to resemble a real funnel. Show a small inline status message and a busy state."

- **Outcome & adjustments:** Used a weighted pool (`view×3, click×2, add_to_cart×1`) so the simulated data forms a believable funnel. Added `aria-busy` and a pulsing record-style dot. Disabled the button when there are no videos to target.

---

## 8. Visual design system (CSS Modules)

- **Tool used:** Claude (Opus 4.8)
- **Context / task:** Give the dashboard a distinctive, non-templated look without Tailwind.
- **Exact prompt used:**

  > "Design a light analytics dashboard with CSS Modules and a small CSS-variable token system. Theme idea: encode the conversion funnel as a colour system — views (sky), clicks (violet), add-to-cart (green) — reused across KPI cards, a hand-rolled bar chart, and the table. Pair Space Grotesk (display) with Inter (data, tabular numerals). Dark 'console' header with a record-style simulate button."

- **Outcome & adjustments:** Kept the funnel colour system and the type pairing. Added `font-variant-numeric: tabular-nums` on all numeric cells so columns align. Added a `prefers-reduced-motion` guard and visible `:focus-visible` styles for the accessibility floor.

---

## 9. Debugging / review pass

- **Tool used:** Claude (Opus 4.8) + manual review
- **Context / task:** Verify correctness before shipping.
- **Exact prompt used:**

  > "Write a Node script that loads schema.sql into an in-memory SQLite DB, inserts known fixtures, runs the exact analytics query, and asserts the aggregated counts, ordering, pagination, the CHECK constraint, and the foreign-key rejection."

- **Outcome & adjustments:** All assertions passed. During review I also caught a `skeletonRow` CSS class referenced in `VideoTable.jsx` that wasn't defined in its stylesheet (harmless, but I added the rule for cleanliness). Confirmed the divide-by-zero guard and pagination math (`totalPages = ceil(total / limit)`).
