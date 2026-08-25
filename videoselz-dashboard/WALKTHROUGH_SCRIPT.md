# Technical Walkthrough — Script (3–5 min)

A segment-by-segment script for the Loom/screen recording. Have **two terminals** (backend + frontend running) and the **browser at `localhost:5173`** open, plus your editor. Times are targets; total ≈ 4 minutes.

> This script doubles as your study guide — if you can say these things in your own words, you can answer the reviewer's "explain this line" questions.

---

## 0:00–0:20 — Intro

> "Hi, this is a quick walkthrough of the Videoselz shoppable-video analytics dashboard. It's a React front end talking to a Node/Express API backed by SQLite. I'll show the app working, then walk through the architecture and a couple of decisions I'm happy to defend."

*(Screen: the dashboard, already loaded.)*

---

## 0:20–1:05 — Live demo

> "At the top are the KPI cards — total views, clicks, add-to-carts, and the overall conversion rate. Below is a 'views by video' bar chart, and then the main table: each video with its product, the three engagement metrics, and a **conversion rate** column that I compute on the client as add-to-carts divided by views."

*(Click **Simulate traffic** two or three times.)*

> "This **Simulate traffic** button fires a random engagement event at the API — weighted so views are common and add-to-cart is rare, like a real funnel. Each click hits `POST /api/events`, and then the dashboard re-fetches, so the numbers and the chart update live."

*(Click through pagination.)*

> "The table is **server-paginated** — page and limit go to the API, and it returns the pagination metadata I use for these controls."

---

## 1:05–2:05 — Backend & the aggregation query

*(Editor: open `backend/src/db/schema.sql`.)*

> "The database is normalized into three tables: products, videos, and engagement_events. A video belongs to one product; an event belongs to one video. `event_type` is locked down with a CHECK constraint to view, click, or add_to_cart, and I index events by video and by video-plus-type because that's exactly how the analytics query reads them."

*(Open `backend/src/routes/analytics.js`.)*

> "This is the part I care most about. Instead of three separate joins or subqueries — one per event type — which would multiply rows into a **cartesian product** and inflate the counts, I do a **single LEFT JOIN** and bucket the events with `COUNT(CASE WHEN event_type = 'view' THEN 1 END)` and so on. LEFT JOIN means a video with zero events still shows up with zeros. Pagination is `LIMIT`/`OFFSET`, and I return `totalPages` as `ceil(total / limit)`."

*(Open `backend/src/routes/events.js`.)*

> "The ingestion endpoint validates the payload, returns 400 on bad input, checks the video exists so the client gets a clean 404 instead of a raw FK error, and 201 with the stored row. I use better-sqlite3 prepared statements declared once at module scope — compiled once, reused, and safe from injection."

---

## 2:05–3:05 — Frontend

*(Open `frontend/src/App.jsx`.)*

> "`App` owns the data. On mount, and after every simulate, it runs **two fetches in parallel**: one server-paginated call for the current table page, and one larger call for the KPI cards and chart, so those totals are accurate across all videos regardless of which page you're on. Loading and error states are handled here too."

*(Open `frontend/src/utils/format.js`.)*

> "Conversion rate lives here as a pure function — add-to-carts over views, guarded so zero views gives zero percent, never NaN. Keeping it pure makes it trivial to test."

*(Open `frontend/src/components/VideoTable.jsx` and `SimulateButton.jsx` briefly.)*

> "The table renders the rows and the conversion cell — a percentage plus a proportional bar. The simulate button picks a weighted-random event, posts it, and calls back into `App` to refresh."

---

## 3:05–3:35 — Design & styling

*(Browser or `frontend/src/index.css`.)*

> "Styling is **CSS Modules**, not Tailwind, per the brief — scoped per component with a small CSS-variable token system. The one design idea is a **funnel colour system**: sky for views, violet for clicks, green for carts, reused across the cards, the chart, and the table so your eye tracks the funnel everywhere. Type is Space Grotesk for display and Inter with tabular numerals so the data columns line up. There's a keyboard-focus style and a reduced-motion guard for the accessibility floor."

---

## 3:35–4:00 — AI usage & wrap

> "I used AI to accelerate the scaffolding and boilerplate, but I reviewed every line — the full prompt log with the adjustments I made is in AI_PROMPTING.md. For example, the AI first proposed separate joins for the aggregation and I switched it to conditional counts. I also verified the query against a fixture dataset before shipping.
>
> That's the tour — thanks for watching, and I'm happy to go deeper on any part."

---

## Reviewer Q&A — be ready for these

- **"Why SQLite / better-sqlite3?"** Zero-config, embedded, perfect for a self-contained take-home; synchronous prepared statements keep handlers linear and are injection-safe. WAL mode so reads don't block writes.
- **"Why compute conversion rate on the client?"** The brief asks for it, and it keeps the API a pure source of raw counts; the rate is a trivial derived value.
- **"How does pagination scale?"** `LIMIT/OFFSET` is fine at this size; for very large offsets I'd switch to keyset (cursor) pagination on an indexed column.
- **"What would you add with more time?"** Date-range filtering + time series, a dedicated `/api/videos` endpoint for the simulate pool, and automated tests (Vitest + Supertest) in CI.
- **"Any known trade-off?"** The KPI/chart uses a second large-page fetch instead of a dedicated summary endpoint — simple and fine for this dataset; I'd add a `/api/analytics/summary` endpoint if the catalogue grew large.
