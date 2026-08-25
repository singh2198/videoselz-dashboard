import { useState } from 'react';
import { postEvent } from '../api/client.js';
import styles from './SimulateButton.module.css';

// Weighted pool so simulated traffic resembles a real funnel: views are the
// most common event, add_to_cart the rarest.
const EVENT_POOL = ['view', 'view', 'view', 'click', 'click', 'add_to_cart'];

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const EVENT_LABEL = {
  view: 'view',
  click: 'click',
  add_to_cart: 'add-to-cart',
};

/**
 * Fires a single random engagement event at POST /api/events, then asks the
 * parent to refresh the table. `videos` is the pool of videos to target.
 */
export default function SimulateButton({ videos, onSimulated }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'ok' | 'error', text }

  const disabled = busy || videos.length === 0;

  async function handleClick() {
    if (disabled) return;
    setBusy(true);
    setStatus(null);

    const video = pickRandom(videos);
    const eventType = pickRandom(EVENT_POOL);

    try {
      await postEvent({ videoId: video.id, eventType });
      setStatus({
        type: 'ok',
        text: `Fired ${EVENT_LABEL[eventType]} on "${video.title}"`,
      });
      // Let the parent re-fetch so the table + charts reflect the new event.
      await onSimulated?.();
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        className={styles.button}
        onClick={handleClick}
        disabled={disabled}
        aria-busy={busy}
      >
        <span className={`${styles.dot} ${busy ? styles.dotLive : ''}`} aria-hidden="true" />
        {busy ? 'Simulating…' : 'Simulate traffic'}
      </button>
      {status && (
        <span
          className={`${styles.status} ${
            status.type === 'error' ? styles.statusError : ''
          }`}
          role="status"
        >
          {status.text}
        </span>
      )}
    </div>
  );
}
