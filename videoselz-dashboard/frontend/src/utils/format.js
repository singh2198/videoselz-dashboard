// Small pure formatting helpers, kept out of components so they are easy to
// unit test and reuse.

/**
 * Conversion rate = add-to-carts / views.
 * Calculated on the FRONTEND per the spec. Guards against divide-by-zero
 * (a video with 0 views has a 0% rate, not NaN/Infinity).
 * Returns a number between 0 and 1.
 */
export function conversionRate(addToCarts, views) {
  if (!views) return 0;
  return addToCarts / views;
}

/** Format a 0–1 ratio as a percentage string, e.g. 0.1234 -> "12.3%". */
export function formatPercent(ratio, decimals = 1) {
  return `${(ratio * 100).toFixed(decimals)}%`;
}

/** Group digits for readability, e.g. 12345 -> "12,345". */
export function formatNumber(value) {
  return new Intl.NumberFormat('en-US').format(value ?? 0);
}

/** Format a price in USD, e.g. 129.9 -> "$129.90". */
export function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value ?? 0);
}
