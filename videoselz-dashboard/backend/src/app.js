import express from 'express';
import cors from 'cors';
import morgan from 'morgan';

import eventsRouter from './routes/events.js';
import analyticsRouter from './routes/analytics.js';

const app = express();

// --- Global middleware ---------------------------------------------------
app.use(cors()); // allow the Vite dev server (localhost:5173) to call the API
app.use(express.json()); // parse JSON request bodies into req.body
app.use(morgan('dev')); // log every request — handy for watching simulated traffic

// --- Routes --------------------------------------------------------------
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api/events', eventsRouter); // POST /api/events
app.use('/api/analytics', analyticsRouter); // GET  /api/analytics/videos

// --- Fallbacks -----------------------------------------------------------
// Unknown route -> JSON 404 (keeps the API consistent instead of HTML errors).
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// Centralized error handler -> never leak stack traces to the client.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

export default app;
