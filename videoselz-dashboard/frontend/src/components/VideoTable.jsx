import { conversionRate, formatCurrency, formatNumber, formatPercent } from '../utils/format.js';
import styles from './VideoTable.module.css';

// A single metric number cell, tinted with its funnel color.
function Metric({ value, color }) {
  return (
    <td className={`${styles.num} tabular`} style={{ color }}>
      {formatNumber(value)}
    </td>
  );
}

/**
 * The main data table. Receives the current page of videos and renders one row
 * per video. The conversion-rate column is derived on the client (spec
 * requirement) from add-to-carts / views.
 */
export default function VideoTable({ videos, loading }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Video</th>
            <th scope="col">Product</th>
            <th scope="col" className={styles.right}>Views</th>
            <th scope="col" className={styles.right}>Clicks</th>
            <th scope="col" className={styles.right}>Add to cart</th>
            <th scope="col" className={styles.rateCol}>Conversion rate</th>
          </tr>
        </thead>
        <tbody>
          {loading
            ? // Skeleton rows keep the layout stable during fetches.
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`skeleton-${i}`} className={styles.skeletonRow}>
                  {Array.from({ length: 6 }).map((__, j) => (
                    <td key={j}>
                      <span className={styles.skeleton} />
                    </td>
                  ))}
                </tr>
              ))
            : videos.map((v) => {
                const rate = conversionRate(v.addToCarts, v.views);
                return (
                  <tr key={v.id}>
                    <td>
                      <span className={styles.videoTitle}>{v.title}</span>
                      <a
                        className={styles.videoUrl}
                        href={v.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {v.videoUrl.replace(/^https?:\/\//, '')}
                      </a>
                    </td>
                    <td>
                      <span className={styles.productName}>{v.productName}</span>
                      <span className={styles.productPrice}>
                        {formatCurrency(v.productPrice)}
                      </span>
                    </td>
                    <Metric value={v.views} color="var(--c-view)" />
                    <Metric value={v.clicks} color="var(--c-click)" />
                    <Metric value={v.addToCarts} color="var(--c-cart)" />
                    <td className={styles.rateCell}>
                      <div className={styles.rateInner}>
                        <span className={`${styles.rateValue} tabular`}>
                          {formatPercent(rate)}
                        </span>
                        <span className={styles.rateTrack} aria-hidden="true">
                          <span
                            className={styles.rateBar}
                            style={{ width: `${Math.min(rate * 100, 100)}%` }}
                          />
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
        </tbody>
      </table>
    </div>
  );
}
