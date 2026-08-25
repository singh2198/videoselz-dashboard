import db from './db/index.js';

// ---------------------------------------------------------------------------
//  Seed data. Running this script wipes the three tables and repopulates them,
//  so it is safe to run repeatedly (`npm run seed`).
// ---------------------------------------------------------------------------

// 6 products across a few categories.
const PRODUCTS = [
  { name: 'Aurora Wireless Headphones', price: 129.99 },
  { name: 'Trailblazer Running Shoes', price: 89.5 },
  { name: 'Terra Ceramic Coffee Mug', price: 18.0 },
  { name: 'Nimbus Weighted Blanket', price: 74.99 },
  { name: 'Solstice Smart Water Bottle', price: 39.95 },
  { name: 'Vertex Mechanical Keyboard', price: 149.0 },
];

// Videos reference products by their 1-based insert order (product_id below).
const VIDEOS = [
  { productId: 1, title: 'Unboxing the Aurora Headphones', slug: 'aurora-unboxing' },
  { productId: 1, title: 'Aurora Headphones — 48h Review', slug: 'aurora-review' },
  { productId: 2, title: 'Trailblazers on a 10k Trail Run', slug: 'trailblazer-run' },
  { productId: 3, title: 'The Perfect Morning Pour-Over', slug: 'terra-mug-pourover' },
  { productId: 4, title: 'Nimbus Blanket: Cozy Night Routine', slug: 'nimbus-routine' },
  { productId: 5, title: 'Solstice Bottle Hydration Hack', slug: 'solstice-hack' },
  { productId: 6, title: 'Vertex Keyboard Typing Test (ASMR)', slug: 'vertex-asmr' },
  { productId: 6, title: 'Vertex Keyboard Custom Keycaps', slug: 'vertex-keycaps' },
];

// Small deterministic-ish helpers (Math.random is fine for demo seed data).
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Returns an ISO-ish "YYYY-MM-DD HH:MM:SS" timestamp within the last `days`.
const randomPastTimestamp = (days = 30) => {
  const now = Date.now();
  const past = now - randInt(0, days * 24 * 60 * 60 * 1000);
  return new Date(past).toISOString().slice(0, 19).replace('T', ' ');
};

const insertProduct = db.prepare('INSERT INTO products (name, price) VALUES (?, ?)');
const insertVideo = db.prepare(
  'INSERT INTO videos (product_id, video_url, title) VALUES (?, ?, ?)'
);
const insertEvent = db.prepare(
  'INSERT INTO engagement_events (video_id, event_type, created_at) VALUES (?, ?, ?)'
);

// Wrap the whole seed in a single transaction — much faster and atomic.
const runSeed = db.transaction(() => {
  // Clear existing rows and reset AUTOINCREMENT counters for stable IDs.
  db.exec('DELETE FROM engagement_events;');
  db.exec('DELETE FROM videos;');
  db.exec('DELETE FROM products;');
  db.exec(
    "DELETE FROM sqlite_sequence WHERE name IN ('products','videos','engagement_events');"
  );

  PRODUCTS.forEach((p) => insertProduct.run(p.name, p.price));

  VIDEOS.forEach((v, index) => {
    const videoId = index + 1;
    const videoUrl = `https://videos.videoselz.dev/${v.slug}.mp4`;
    insertVideo.run(v.productId, videoUrl, v.title);

    // Build a realistic funnel: many views, fewer clicks, fewer add_to_carts.
    const views = randInt(80, 400);
    const clicks = randInt(Math.floor(views * 0.1), Math.floor(views * 0.35));
    const addToCarts = randInt(
      Math.floor(clicks * 0.1),
      Math.max(1, Math.floor(clicks * 0.4))
    );

    for (let i = 0; i < views; i += 1)
      insertEvent.run(videoId, 'view', randomPastTimestamp());
    for (let i = 0; i < clicks; i += 1)
      insertEvent.run(videoId, 'click', randomPastTimestamp());
    for (let i = 0; i < addToCarts; i += 1)
      insertEvent.run(videoId, 'add_to_cart', randomPastTimestamp());
  });
});

runSeed();

const { count } = db.prepare('SELECT COUNT(*) AS count FROM engagement_events').get();
console.log(
  `Seed complete: ${PRODUCTS.length} products, ${VIDEOS.length} videos, ${count} engagement events.`
);
