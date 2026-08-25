import { Router } from 'express';
import db from '../db/index.js';

const router = Router();

// The only event types the storefront is allowed to send.
const VALID_EVENT_TYPES = ['view', 'click', 'add_to_cart'];

// Prepared statements are compiled once and reused — faster and injection-safe.
const findVideo = db.prepare('SELECT id FROM videos WHERE id = ?');
const insertEvent = db.prepare(
  'INSERT INTO engagement_events (video_id, event_type) VALUES (?, ?)'
);
const getEvent = db.prepare(`
  SELECT id,
         video_id   AS videoId,
         event_type AS eventType,
         created_at AS createdAt
  FROM engagement_events
  WHERE id = ?
`);

/**
 * POST /api/events
 * Ingests a single engagement event (simulates inbound webhook traffic).
 * Body: { videoId: number, eventType: 'view' | 'click' | 'add_to_cart' }
 */
router.post('/', (req, res) => {
  const { videoId, eventType } = req.body ?? {};

  // 1. Validate the shape of the payload before touching the database.
  if (!Number.isInteger(videoId) || !VALID_EVENT_TYPES.includes(eventType)) {
    return res.status(400).json({
      error:
        'Invalid payload. Expected { videoId: integer, eventType: "view" | "click" | "add_to_cart" }.',
    });
  }

  // 2. Confirm the referenced video exists (returns a clean 404 instead of a
  //    raw foreign-key constraint error).
  if (!findVideo.get(videoId)) {
    return res.status(404).json({ error: `Video ${videoId} not found.` });
  }

  // 3. Persist the event and echo the stored row back to the caller.
  const { lastInsertRowid } = insertEvent.run(videoId, eventType);
  return res.status(201).json(getEvent.get(lastInsertRowid));
});

export default router;
