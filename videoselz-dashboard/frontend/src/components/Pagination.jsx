import styles from './Pagination.module.css';

/**
 * Simple Prev / Next pager driven by the server's pagination metadata.
 * `page` and `totalPages` come straight from the API response.
 */
export default function Pagination({ page, totalPages, total, limit, onPageChange, disabled }) {
  const canPrev = page > 1 && !disabled;
  const canNext = page < totalPages && !disabled;

  // Human-readable range, e.g. "Showing 6–8 of 8".
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className={styles.wrap}>
      <span className={`${styles.range} tabular`}>
        Showing {start}–{end} of {total}
      </span>

      <div className={styles.controls}>
        <button
          type="button"
          className={styles.btn}
          onClick={() => onPageChange(page - 1)}
          disabled={!canPrev}
        >
          ← Prev
        </button>
        <span className={`${styles.page} tabular`}>
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          className={styles.btn}
          onClick={() => onPageChange(page + 1)}
          disabled={!canNext}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
