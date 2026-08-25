import { conversionRate, formatNumber, formatPercent } from '../utils/format.js';
import styles from './StatCards.module.css';

/**
 * Top-line KPIs computed across ALL videos (the parent passes the full list,
 * not just the current table page, so these totals are accurate regardless of
 * pagination).
 */
export default function StatCards({ videos }) {
  const totals = videos.reduce(
    (acc, v) => {
      acc.views += v.views;
      acc.clicks += v.clicks;
      acc.carts += v.addToCarts;
      return acc;
    },
    { views: 0, clicks: 0, carts: 0 }
  );

  const overallRate = conversionRate(totals.carts, totals.views);

  const cards = [
    { key: 'views', label: 'Total views', value: formatNumber(totals.views), accent: 'var(--c-view)' },
    { key: 'clicks', label: 'Total clicks', value: formatNumber(totals.clicks), accent: 'var(--c-click)' },
    { key: 'carts', label: 'Add to carts', value: formatNumber(totals.carts), accent: 'var(--c-cart)' },
    { key: 'rate', label: 'Avg conversion rate', value: formatPercent(overallRate), accent: 'var(--brand)' },
  ];

  return (
    <section className={styles.grid} aria-label="Key metrics">
      {cards.map((card) => (
        <article key={card.key} className={styles.card} style={{ '--accent': card.accent }}>
          <span className={styles.rail} aria-hidden="true" />
          <p className={styles.label}>{card.label}</p>
          <p className={`${styles.value} tabular`}>{card.value}</p>
        </article>
      ))}
    </section>
  );
}
