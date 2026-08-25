import { Router } from 'express';
import db from '../db/index.js';

const router = Router();

// Total video count — used to compute how many pages exist.
const countVideos = db.prepare('SELECT COUNT(*) AS total FROM videos');

// Per-video aggregation.
//
// Design note: we LEFT JOIN the events table ONCE and bucket the rows with
// COUNT(CASE WHEN ...) conditional aggregation. Joining three separate
// per-type subqueries (or three joins) would multiply rows and produce an
// inflated "cartesian product" count. A single left join + GROUP BY keeps the
// numbers correct and still returns videos that have zero events so far.
const getAggregatedVideos = db.prepare(`
  SELECT
    v.id         AS id,
    v.title      AS title,
    v.video_url  AS videoUrl,
    v.created_at AS createdAt,
    p.id         AS productId,
    p.name       AS productName,
    p.price      AS productPrice,
    COUNT(CASE WHEN e.event_type = 'view'        THEN 1 END) AS views,
    COUNT(CASE WHEN e.event_type = 'click'       THEN 1 END) AS clicks,
    COUNT(CASE WHEN e.event_type = 'add_to_cart' THEN 1 END) AS addToCarts
  FROM videos v
  JOIN products p ON p.id = v.product_id
  LEFT JOIN engagement_events e ON e.video_id = v.id
  GROUP BY v.id
  ORDER BY views DESC, v.id ASC
  LIMIT ? OFFSET ?
`);

/**
 * GET /api/analytics/videos?page=1&limit=10
 * Returns videos with aggregated views / clicks / add_to_cart totals plus
 * pagination metadata. Conversion RATE is intentionally left to the frontend
 * (per the spec) so the API stays a pure source of raw counts.
 */
router.get('/videos', (req, res) => {
  // Parse + clamp pagination params so bad input can never break the query.
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const offset = (page - 1) * limit;

  const { total } = countVideos.get();
  const data = getAggregatedVideos.all(limit, offset);

  res.json({
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export default router;
