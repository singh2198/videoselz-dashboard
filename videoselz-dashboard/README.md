# Videoselz — Shoppable Video Analytics Dashboard

A full-stack dashboard that e-commerce merchants use to track how their **shoppable videos** convert views into add-to-cart actions. It ingests engagement events (like inbound webhook traffic), aggregates them per video, and visualises the funnel — **views → clicks → add-to-cart** — in a clean, responsive React UI.

> Take-home project for the Full Stack Developer role at Videoselz (Aug 2026).

---

## 📹 Submission links

> **Fill these in before you submit.**

- **YouTube pitch (30s, unlisted):** `<ADD LINK>`
- **Technical walkthrough (Loom, 3–5 min):** `<ADD LINK>`
- **AI prompting log:** [`AI_PROMPTING.md`](./AI_PROMPTING.md)

### Other public repositories

> Add links to your other open-source / personal work here (required by the brief).

- `<ADD LINK>`
- `<ADD LINK>`

---

## Tech stack

| Layer      | Choice                                   | Why                                                             |
| ---------- | ---------------------------------------- | --------------------------------------------------------------- |
| Frontend   | React 18 + Vite                          | Fast dev server, modern tooling, minimal boilerplate            |
| Styling    | **CSS Modules** (no Tailwind)            | Scoped, semantic, zero utility-class sprawl — per the brief     |
| Backend    | Node.js + Express                        | Small, explicit, well-understood REST layer                     |
| Database   | SQLite via `better-sqlite3`              | Zero-config SQL, synchronous API, ideal for a self-contained app |
| Charts     | Hand-rolled CSS bars (no chart library)  | Every line is reviewable; no black-box dependency               |

---

## Architecture at a glance

```
┌────────────────────┐     HTTP (JSON)      ┌────────────────────────┐
│   React (Vite)     │  ───────────────▶    │   Express REST API     │
│   :5173            │                      │   :4000                │
│                    │  ◀───────────────    │                        │
│  • StatCards       │   /api/analytics     │  • POST /api/events    │
│  • SummaryChart    │   /api/events        │  • GET  /api/analytics │
│  • VideoTable      │                      │        /videos         │
│  • SimulateButton  │                      │                        │
└────────────────────┘                      └───────────┬────────────┘
   Vite dev proxy forwards /api ──────────▶              │
                                                         ▼
                                              ┌────────────────────────┐
                                              │  SQLite (better-sqlite3)│
                                              │  products / videos /    │
                                              │  engagement_events      │
                                              └────────────────────────┘
```

- The frontend never hard-codes the backend origin. In development it calls **relative** `/api/...` paths and the **Vite dev proxy** (`frontend/vite.config.js`) forwards them to `http://localhost:4000`. CORS is also enabled on the API as a fallback.
- The API is a thin, stateless layer over SQLite. All aggregation happens in **one SQL query** using conditional counts (see [Design decisions](#design-decisions)).
- **Conversion rate is computed on the frontend** (`add_to_cart ÷ views`), keeping the API a pure source of raw counts — exactly as the brief specifies.

---

## Features (mapped to the brief)

**Backend**

- ✅ Normalized SQL schema: `products`, `videos`, `engagement_events` (1-to-many, foreign keys, `CHECK` constraint on event type).
- ✅ `POST /api/events` — ingests a single engagement event (simulates webhook traffic), with validation + a clean 404 for unknown videos.
- ✅ `GET /api/analytics/videos` — per-video aggregated views / clicks / add-to-carts, **with pagination**.

**Frontend**

- ✅ **Data table** of videos and their aggregated metrics.
- ✅ **Conversion-rate column**, calculated client-side, shown as a percentage + proportional bar.
- ✅ **Simulate Traffic** button — fires a random weighted event to `POST /api/events`, then refreshes the table and charts.
- ➕ **Polish:** KPI stat cards, a "views by video" bar chart, server-side pagination controls, loading skeletons, and error / empty states.

---

## Project structure

```
videoselz-dashboard/
├── README.md
├── AI_PROMPTING.md          # log of AI interactions (required by the brief)
├── PITCH_SCRIPT.md          # script for the 30s YouTube pitch
├── WALKTHROUGH_SCRIPT.md    # script for the 3–5 min technical walkthrough
├── backend/
│   ├── src/
│   │   ├── db/
│   │   │   ├── schema.sql    # normalized schema (idempotent)
│   │   │   └── index.js      # DB connection + PRAGMAs + schema apply
│   │   ├── routes/
│   │   │   ├── events.js     # POST /api/events
│   │   │   └── analytics.js  # GET  /api/analytics/videos
│   │   ├── app.js            # Express app + middleware
│   │   ├── server.js         # entry point
│   │   └── seed.js           # wipes + repopulates demo data
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/client.js      # fetch wrapper for the two endpoints
    │   ├── components/        # StatCards, SummaryChart, VideoTable, Pagination, SimulateButton
    │   ├── utils/format.js    # conversionRate + number/percent/currency formatters
    │   ├── App.jsx            # orchestrates state + data fetching
    │   └── main.jsx
    └── package.json
```

---

## Getting started

### Prerequisites

- **Node.js ≥ 18** (works on 18, 20, 22) and npm.
- No separate database to install — SQLite is embedded and the file is created automatically.

### 1. Backend

```bash
cd backend
npm install          # installs express, better-sqlite3, cors, morgan
npm run seed         # creates backend/data/analytics.db and loads demo data
npm run dev          # starts the API on http://localhost:4000 (nodemon)
# or: npm start      # same, without auto-reload
```

You should see: `Videoselz API listening on http://localhost:4000`.
Quick check: open <http://localhost:4000/api/health> → `{"status":"ok"}`.

### 2. Frontend (in a second terminal)

```bash
cd frontend
npm install          # installs react + vite
npm run dev          # starts the app on http://localhost:5173
```

Open <http://localhost:5173>. The dashboard loads, and **Simulate traffic** starts firing events.

> **Order doesn't matter much**, but seed + start the backend first so the dashboard has data on first paint.

### Reset the data at any time

```bash
cd backend && npm run seed
```

---

## API reference

### `POST /api/events`

Ingest a single engagement event.

**Request body**

```json
{ "videoId": 3, "eventType": "add_to_cart" }
```

`eventType` must be one of `"view"`, `"click"`, `"add_to_cart"`.

**Responses**

- `201 Created` → the stored event: `{ "id": 42, "videoId": 3, "eventType": "add_to_cart", "createdAt": "2026-08-26 10:11:12" }`
- `400 Bad Request` → invalid payload
- `404 Not Found` → `videoId` does not exist

```bash
curl -X POST http://localhost:4000/api/events \
  -H "Content-Type: application/json" \
  -d '{"videoId":1,"eventType":"view"}'
```

### `GET /api/analytics/videos`

Per-video aggregated metrics, paginated.

**Query params:** `page` (default `1`), `limit` (default `10`, max `100`).

**Response**

```json
{
  "data": [
    {
      "id": 1,
      "title": "Unboxing the Aurora Headphones",
      "videoUrl": "https://videos.videoselz.dev/aurora-unboxing.mp4",
      "createdAt": "2026-08-01 09:00:00",
      "productId": 1,
      "productName": "Aurora Wireless Headphones",
      "productPrice": 129.99,
      "views": 312,
      "clicks": 74,
      "addToCarts": 19
    }
  ],
  "pagination": { "page": 1, "limit": 5, "total": 8, "totalPages": 2 }
}
```

```bash
curl "http://localhost:4000/api/analytics/videos?page=1&limit=5"
```

---

## Database schema

```
products                videos                       engagement_events
────────                ──────                       ─────────────────
id          PK          id            PK             id          PK
name                    product_id    FK → products  video_id    FK → videos
price                   video_url                     event_type  CHECK(view|click|add_to_cart)
created_at              title                         created_at   (the event Timestamp)
                        created_at
```

Indexes on `engagement_events(video_id)` and `engagement_events(video_id, event_type)` keep the analytics `GROUP BY` fast as the events table grows.

---

## Design decisions

**One query, conditional aggregation.** The analytics endpoint aggregates with a single `LEFT JOIN` + `COUNT(CASE WHEN event_type = … THEN 1 END)`. Joining separate per-type subqueries would multiply rows into a cartesian product and inflate the counts; conditional aggregation keeps the numbers correct and still returns videos that have **zero** events.

**Pagination on the server, conversion rate on the client.** The list endpoint pages with `LIMIT`/`OFFSET` and returns pagination metadata. Conversion rate (`add_to_cart ÷ views`) is derived in the UI so the API stays a clean source of raw counts.

**`better-sqlite3` (synchronous).** Prepared statements are compiled once and reused (fast + injection-safe), and the synchronous API keeps the route handlers linear and easy to read. WAL mode is enabled so reads don't block while the Simulate button writes.

**CSS Modules over Tailwind.** Per the brief. Styling is scoped per component with a small shared token system (`src/index.css`) that encodes the funnel as a colour system (views = sky, clicks = violet, carts = green) reused across cards, chart, and table.

**No chart library.** The bar chart is plain CSS widths so there's no opaque dependency to defend in review.

---

## AI collaboration

AI tooling was used to accelerate development, and every generated line was reviewed. The full prompt-by-prompt log — tool, task, exact prompt, and the adjustments made — is in [`AI_PROMPTING.md`](./AI_PROMPTING.md).

---

## Possible next steps

- Date-range filtering and a time-series view of engagement.
- A dedicated lightweight `GET /api/videos` for the simulate pool (today it samples the loaded set).
- Automated tests (Vitest for the frontend, a Supertest suite for the API) and CI.
