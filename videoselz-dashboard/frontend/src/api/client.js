// Thin wrapper around fetch for the two endpoints the dashboard uses.
//
// Base URL is empty by default, so requests go to relative paths like
// `/api/analytics/videos` and are handled by the Vite dev proxy (see
// vite.config.js). Set VITE_API_URL to point at a deployed backend instead.
const BASE_URL = import.meta.env.VITE_API_URL ?? '';

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!res.ok) {
    // Try to surface the API's JSON error message; fall back to status text.
    let message = res.statusText;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      /* response had no JSON body — keep the status text */
    }
    throw new Error(message || `Request failed (${res.status})`);
  }

  return res.json();
}

/** GET videos with aggregated metrics + pagination metadata. */
export function fetchVideoAnalytics({ page = 1, limit = 10 } = {}) {
  return request(`/api/analytics/videos?page=${page}&limit=${limit}`);
}

/** POST a single engagement event (used by the Simulate Traffic button). */
export function postEvent({ videoId, eventType }) {
  return request('/api/events', {
    method: 'POST',
    body: JSON.stringify({ videoId, eventType }),
  });
}
