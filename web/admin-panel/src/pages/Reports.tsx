
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Download,
  RefreshCw,
  TrendingUp,
  CarFront,
  BadgeIndianRupee,
  Wallet
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';

type DailyReport = {
  date: string;
  rides: number;
  revenue: number;
  commission: number;
};

type Range = 'today' | '7d' | '30d' | 'custom';

const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const money = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(value || 0);

const labelDate = (value: string) =>
  new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short'
  });

function normalizeRows(data: any): DailyReport[] {
  const source = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
      ? data.items
      : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.results)
          ? data.results
          : [];

  return source.map((item: any) => ({
    date: String(item.date ?? item.Date ?? '').slice(0, 10),
    rides: Number(item.rides ?? item.Rides ?? 0),
    revenue: Number(item.revenue ?? item.Revenue ?? 0),
    commission: Number(item.commission ?? item.Commission ?? 0)
  })).filter((item: DailyReport) => item.date);
}

export function Reports() {
  const today = dateKey(new Date());

  const initialFrom = dateKey(
    new Date(new Date().setDate(new Date().getDate() - 6))
  );

  const [range, setRange] = useState<Range>('7d');
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(today);
  const [rows, setRows] = useState<DailyReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!from || !to || from > to) {
      setRows([]);
      setError('Choose a valid date range.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({
        from: `${from}T00:00:00`,
        to: `${to}T23:59:59`
      });

      const response = await api.get(
        `/api/admin/reports/daily?${params.toString()}`
      );

      setRows(normalizeRows(response.data));
    } catch (err) {
      setRows([]);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const totals = useMemo(
    () =>
      rows.reduce(
        (total, row) => ({
          rides: total.rides + row.rides,
          revenue: total.revenue + row.revenue,
          commission: total.commission + row.commission
        }),
        { rides: 0, revenue: 0, commission: 0 }
      ),
    [rows]
  );

  const peakRevenue = Math.max(1, ...rows.map(row => row.revenue));
  const peakRides = Math.max(1, ...rows.map(row => row.rides));

  const chooseRange = (value: Range) => {
    setRange(value);

    if (value === 'custom') return;

    const end = new Date();
    const start = new Date();

    if (value === '7d') start.setDate(start.getDate() - 6);
    if (value === '30d') start.setDate(start.getDate() - 29);

    setFrom(dateKey(start));
    setTo(dateKey(end));
  };

  const exportCsv = () => {
    if (!rows.length || loading) return;

    const header = [
      'Date',
      'Rides',
      'Revenue (INR)',
      'Commission (INR)'
    ];

    const content = [
      header,
      ...rows.map(row => [
        row.date,
        row.rides,
        row.revenue,
        row.commission
      ])
    ]
      .map(line =>
        line
          .map(value => `"${String(value ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\r\n');

    const blob = new Blob(['\uFEFF', content], {
      type: 'text/csv;charset=utf-8;'
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = `beactive247-daily-report-${from}-to-${to}.csv`;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">BUSINESS INTELLIGENCE</span>
          <h1>Reports & Analytics</h1>
          <p>
            Daily ride, fare revenue and commission summaries from
            your admin reports API.
          </p>
        </div>

        <div className="reports-actions">
          <button
            className="outline-btn"
            onClick={exportCsv}
            disabled={!rows.length || loading}
          >
            <Download size={16} /> Export CSV
          </button>

          <button
            className="outline-btn"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={loading ? 'reports-spin' : ''}
            />
            Refresh
          </button>
        </div>
      </div>

      <div className="reports-filters panel">
        <div className="reports-presets" aria-label="Date range">
          {(['today', '7d', '30d', 'custom'] as Range[]).map(value => (
            <button
              key={value}
              className={
                range === value
                  ? 'report-preset active'
                  : 'report-preset'
              }
              onClick={() => chooseRange(value)}
            >
              {value === 'today'
                ? 'Today'
                : value === '7d'
                  ? 'Last 7 days'
                  : value === '30d'
                    ? 'Last 30 days'
                    : 'Custom'}
            </button>
          ))}
        </div>

        <label>
          <CalendarDays size={15} />
          <span>From</span>
          <input
            type="date"
            value={from}
            max={to || today}
            onChange={event => {
              setFrom(event.target.value);
              setRange('custom');
            }}
          />
        </label>

        <label>
          <CalendarDays size={15} />
          <span>To</span>
          <input
            type="date"
            value={to}
            min={from}
            max={today}
            onChange={event => {
              setTo(event.target.value);
              setRange('custom');
            }}
          />
        </label>
      </div>

      {error && (
        <div className="error-banner">
          Could not load reports: {error}
          <br />
          <small>
            Check that the backend is running and the selected dates
            are valid.
          </small>
        </div>
      )}

      <div className="reports-summary">
        <div className="report-stat">
          <span className="report-stat-icon rides">
            <CarFront size={18} />
          </span>
          <section>
            <small>Total rides</small>
            <b>
              {loading ? '—' : totals.rides.toLocaleString('en-IN')}
            </b>
            <em>For selected dates</em>
          </section>
        </div>

        <div className="report-stat">
          <span className="report-stat-icon revenue">
            <Wallet size={18} />
          </span>
          <section>
            <small>Fare revenue</small>
            <b>{loading ? '—' : money(totals.revenue)}</b>
            <em>Sum of final fares</em>
          </section>
        </div>

        <div className="report-stat">
          <span className="report-stat-icon commission">
            <BadgeIndianRupee size={18} />
          </span>
          <section>
            <small>Commission amount</small>
            <b>{loading ? '—' : money(totals.commission)}</b>
            <em>Recorded on bookings</em>
          </section>
        </div>
      </div>

      <div className="reports-chart-grid">
        <div className="panel reports-chart">
          <div className="reports-panel-heading">
            <div>
              <span className="eyebrow">TREND</span>
              <h3>Daily fare revenue</h3>
            </div>
            <TrendingUp size={18} />
          </div>

          {loading ? (
            <div className="reports-empty">Loading chart…</div>
          ) : rows.length ? (
            <div
              className="reports-bars"
              role="img"
              aria-label="Daily fare revenue bar chart"
            >
              {rows.map(row => (
                <div
                  className="reports-bar-column"
                  key={row.date}
                  title={`${labelDate(row.date)}: ${money(row.revenue)}`}
                >
                  <b>{row.revenue ? money(row.revenue) : '₹0'}</b>
                  <div className="reports-bar-track">
                    <i
                      style={{
                        height: `${Math.max(
                          row.revenue ? 5 : 0,
                          row.revenue / peakRevenue * 100
                        )}%`
                      }}
                    />
                  </div>
                  <small>{labelDate(row.date)}</small>
                </div>
              ))}
            </div>
          ) : (
            <div className="reports-empty">
              No report data for this date range.
            </div>
          )}
        </div>

        <div className="panel reports-chart">
          <div className="reports-panel-heading">
            <div>
              <span className="eyebrow">VOLUME</span>
              <h3>Daily ride volume</h3>
            </div>
            <CarFront size={18} />
          </div>

          {loading ? (
            <div className="reports-empty">Loading chart…</div>
          ) : rows.length ? (
            <div
              className="reports-bars"
              role="img"
              aria-label="Daily rides bar chart"
            >
              {rows.map(row => (
                <div
                  className="reports-bar-column"
                  key={row.date}
                  title={`${labelDate(row.date)}: ${row.rides} rides`}
                >
                  <b>{row.rides}</b>
                  <div className="reports-bar-track rides">
                    <i
                      style={{
                        height: `${Math.max(
                          row.rides ? 5 : 0,
                          row.rides / peakRides * 100
                        )}%`
                      }}
                    />
                  </div>
                  <small>{labelDate(row.date)}</small>
                </div>
              ))}
            </div>
          ) : (
            <div className="reports-empty">
              No report data for this date range.
            </div>
          )}
        </div>
      </div>

      <div className="panel reports-table-panel">
        <div className="reports-table-head">
          <div>
            <span className="eyebrow">BREAKDOWN</span>
            <h3>Daily performance</h3>
          </div>
          <span>{rows.length} days returned</span>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Rides</th>
                <th>Fare revenue</th>
                <th>Commission</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="empty">
                    Loading daily report…
                  </td>
                </tr>
              ) : !rows.length ? (
                <tr>
                  <td colSpan={4} className="empty">
                    No report records found.
                  </td>
                </tr>
              ) : (
                rows.map(row => (
                  <tr key={row.date}>
                    <td><b>{labelDate(row.date)}</b></td>
                    <td>{row.rides}</td>
                    <td>{money(row.revenue)}</td>
                    <td>{money(row.commission)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="reports-footnote">
          Source: GET /api/admin/reports/daily. Revenue and commission
          are based on the daily report API response. This report does
          not represent payment-provider settlement totals.
        </div>
      </div>
    </>
  );
}

export default Reports;
