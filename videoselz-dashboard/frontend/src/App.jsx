import { useCallback, useEffect, useState } from 'react';
import { fetchVideoAnalytics } from './api/client.js';
import StatCards from './components/StatCards.jsx';
import SummaryChart from './components/SummaryChart.jsx';
import VideoTable from './components/VideoTable.jsx';
import Pagination from './components/Pagination.jsx';
import SimulateButton from './components/SimulateButton.jsx';
import styles from './App.module.css';

// Small page size so server-side pagination is visible with the seed data.
const PAGE_SIZE = 5;
// Upper bound used to pull the full set for the KPI cards + chart.
const SUMMARY_LIMIT = 100;

export default function App() {
  const [page, setPage] = useState(1);
  const [table, setTable] = useState({ data: [], pagination: null });
  const [summaryVideos, setSummaryVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load both the current table page (server-paginated) and the full summary
  // set (for accurate totals + chart) in parallel.
  const load = useCallback(async (targetPage) => {
    setLoading(true);
    setError(null);
    try {
      const [tableRes, summaryRes] = await Promise.all([
        fetchVideoAnalytics({ page: targetPage, limit: PAGE_SIZE }),
        fetchVideoAnalytics({ page: 1, limit: SUMMARY_LIMIT }),
      ]);
      setTable(tableRes);
      setSummaryVideos(summaryRes.data);
      setPage(targetPage);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch on mount.
  useEffect(() => {
    load(1);
  }, [load]);

  const handlePageChange = (next) => {
    const totalPages = table.pagination?.totalPages ?? 1;
    if (next < 1 || next > totalPages) return;
    load(next);
  };

  // Called by the Simulate button after it posts an event — refresh current view.
  const handleSimulated = () => load(page);

  const initialLoading = loading && summaryVideos.length === 0;
  const isEmpty = !loading && table.data.length === 0;

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <span className={styles.logo} aria-hidden="true" />
          <div>
            <h1 className={styles.brandName}>Videoselz</h1>
            <p className={styles.brandTag}>Shoppable Video Analytics</p>
          </div>
        </div>
        <SimulateButton videos={summaryVideos} onSimulated={handleSimulated} />
      </header>

      <main className={styles.main}>
        {error && (
          <div className={styles.error} role="alert">
            <span>Couldn’t load analytics: {error}</span>
            <button type="button" onClick={() => load(page)}>Try again</button>
          </div>
        )}

        {initialLoading ? (
          <p className={styles.loading}>Loading dashboard…</p>
        ) : (
          <>
            <StatCards videos={summaryVideos} />
            <SummaryChart videos={summaryVideos} />

            <section className={styles.tableCard} aria-label="Video performance">
              <header className={styles.tableHead}>
                <h2 className={styles.tableTitle}>Video performance</h2>
                <p className={styles.tableSub}>
                  Aggregated engagement per video. Conversion rate = add-to-carts ÷ views.
                </p>
              </header>

              {isEmpty ? (
                <p className={styles.empty}>
                  No videos yet. Seed the database, then hit “Simulate traffic”.
                </p>
              ) : (
                <>
                  <VideoTable videos={table.data} loading={loading} />
                  {table.pagination && (
                    <Pagination
                      page={table.pagination.page}
                      totalPages={table.pagination.totalPages}
                      total={table.pagination.total}
                      limit={table.pagination.limit}
                      onPageChange={handlePageChange}
                      disabled={loading}
                    />
                  )}
                </>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
