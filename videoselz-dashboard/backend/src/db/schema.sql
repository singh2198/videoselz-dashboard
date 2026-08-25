-- =====================================================================
--  Videoselz — Shoppable Video Analytics schema (SQLite)
--  Normalized into 3 tables. All statements are idempotent so the file
--  can be applied safely on every server boot.
-- =====================================================================

-- A product that can be showcased in one or more shoppable videos.
CREATE TABLE IF NOT EXISTS products (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL,
  price      REAL    NOT NULL CHECK (price >= 0),
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- A shoppable video. Each video features exactly one product (many videos
-- can point at the same product -> classic one-to-many, fully normalized).
CREATE TABLE IF NOT EXISTS videos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  video_url  TEXT    NOT NULL,
  title      TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
);

-- A single engagement event fired by the storefront (the webhook payload).
-- created_at is the event Timestamp from the spec.
CREATE TABLE IF NOT EXISTS engagement_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  video_id   INTEGER NOT NULL,
  event_type TEXT    NOT NULL CHECK (event_type IN ('view', 'click', 'add_to_cart')),
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (video_id) REFERENCES videos (id) ON DELETE CASCADE
);

-- Indexes that make the analytics GROUP BY fast as the events table grows.
CREATE INDEX IF NOT EXISTS idx_events_video       ON engagement_events (video_id);
CREATE INDEX IF NOT EXISTS idx_events_video_type  ON engagement_events (video_id, event_type);
CREATE INDEX IF NOT EXISTS idx_videos_product     ON videos (product_id);
