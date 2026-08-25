import { formatNumber } from '../utils/format.js';
import styles from './SummaryChart.module.css';

/**
 * "Views by video" horizontal bar chart, rendered with plain CSS widths (no
 * charting library — every line is ours to explain). Bars are sorted by views
 * and scaled against the busiest video so the longest bar fills the track.
 */
export default function SummaryChart({ videos }) {
  const ranked = [...videos].sort((a, b) => b.views - a.views).slice(0, 8);
  const maxViews = Math.max(1, ...ranked.map((v) => v.views));

  return (
    <section className={styles.card} aria-label="Views by video">
      <header className={styles.head}>
        <h2 className={styles.title}>Views by video</h2>
        <ul className={styles.legend}>
          <li><span style={{ background: 'var(--c-view)' }} /> Views</li>
          <li><span style={{ background: 'var(--c-click)' }} /> Clicks</li>
          <li><span style={{ background: 'var(--c-cart)' }} /> Carts</li>
        </ul>
      </header>

      <ul className={styles.rows}>
        {ranked.map((v) => (
          <li key={v.id} className={styles.row}>
            <span className={styles.name} title={v.title}>{v.title}</span>
            <div className={styles.track}>
              <div
                className={styles.bar}
                style={{ width: `${(v.views / maxViews) * 100}%` }}
              >
                <span className={`${styles.barValue} tabular`}>{formatNumber(v.views)}</span>
              </div>
            </div>
            <span className={`${styles.sub} tabular`}>
              {formatNumber(v.clicks)} clicks · {formatNumber(v.addToCarts)} carts
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
