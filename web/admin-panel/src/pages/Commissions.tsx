import { useCallback, useEffect, useMemo, useState } from 'react';
import { BadgeIndianRupee, Check, CheckSquare, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../api/client';

type Commission = {
  id: string;
  bookingId: string;
  driverId: string;
  amount: number;
  status: string;
  createdAt: string;
  settledAt?: string | null;
};
const money = (v: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(v || 0));
const date = (v?: string | null) => v ? new Date(v).toLocaleString('en-IN') : '—';

export function Commissions() {
  const [rows, setRows] = useState<Commission[]>([]);
  const [status, setStatus] = useState('All');
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [settling, setSettling] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // This matches AdminController.Commissions(CommissionStatus? status, int page, int pageSize).
      const params = new URLSearchParams({ page: '1', pageSize: '100' });
      if (status !== 'All') params.set('status', status);
      const response = await api.get(`/api/admin/commissions?${params.toString()}`);
      const payload = response.data;
      if (!Array.isArray(payload)) {
        throw new Error('The commissions API returned an unexpected response. Expected a JSON array.');
      }
      setRows(payload);
      setSelected([]);
    } catch (e) {
      setRows([]);
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => { void load(); }, [load]);

  const dueRows = rows.filter(r => String(r.status).toLowerCase() === 'due' || r.status === '0');
  const dueTotal = useMemo(() => rows.filter(r => String(r.status).toLowerCase() === 'due' || r.status === '0').reduce((s, r) => s + Number(r.amount || 0), 0), [rows]);
  const settledTotal = useMemo(() => rows.filter(r => String(r.status).toLowerCase() === 'settled' || r.status === '1').reduce((s, r) => s + Number(r.amount || 0), 0), [rows]);
  const allSelected = dueRows.length > 0 && dueRows.every(r => selected.includes(r.id));

  const settle = async (ids: string[]) => {
    if (!ids.length) return;
    setSettling(true);
    try {
      // SettleCommissionRequest is { driverId: Guid?, commissionIds: List<Guid>? }.
      const response = await api.post('/api/admin/commissions/settle', { driverId: null, commissionIds: ids });
      toast.success(`${Number(response.data?.settled ?? ids.length)} commission(s) settled. Total: ${money(Number(response.data?.total || 0))}`);
      await load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSettling(false);
    }
  };

  return <>
    <div className="page-heading">
      <div><span className="eyebrow">FINANCE</span><h1>Commissions</h1><p>Track commission amounts due and settled.</p></div>
      <button className="outline-btn" onClick={() => void load()} disabled={loading}><RefreshCw size={16}/>{loading ? 'Refreshing…' : 'Refresh'}</button>
    </div>
    {error && <div className="error-banner">Could not load commission records: {error}<br/><small>Check the API URL, admin login token, and browser Network tab for the request.</small></div>}
    <div className="commission-stats-grid">
      <div className="stat-card"><div className="stat-top"><span>Commission due</span><span className="stat-icon"><BadgeIndianRupee size={18}/></span></div><strong>{loading ? '—' : money(dueTotal)}</strong><small>From records returned by API</small></div>
      <div className="stat-card"><div className="stat-top"><span>Commission settled</span><span className="stat-icon"><Check size={18}/></span></div><strong>{loading ? '—' : money(settledTotal)}</strong><small>From records returned by API</small></div>
      <div className="stat-card"><div className="stat-top"><span>Commission records</span><span className="stat-icon"><BadgeIndianRupee size={18}/></span></div><strong>{loading ? '—' : rows.length}</strong><small>Up to 100 records</small></div>
    </div>
    <div className="panel table-panel">
      <div className="table-meta">
        <b>Commission records</b>
        <div className="commission-controls">
          <select aria-label="Filter commission status" value={status} onChange={e => setStatus(e.target.value)}><option value="All">All statuses</option><option value="Due">Due</option><option value="Settled">Settled</option></select>
          <span>{rows.length} loaded</span>
        </div>
      </div>
      {rows.length === 0 && !loading && !error && <div className="commission-empty-note">
        <b>No commission records have been created yet.</b>
        <p>In the current backend, a commission row is created only after a driver completes a booking and then calls the <code>cash-received</code> endpoint. Completing a trip alone calculates the commission on the booking, but does not insert a row into the Commissions table.</p>
        <p>To create a test record: complete a trip in the driver app, then have the driver confirm cash received. Refresh this page afterwards.</p>
      </div>}
      <div className="table-scroll">
        <table><thead><tr><th><input type="checkbox" aria-label="Select all due commissions" checked={allSelected} disabled={!dueRows.length} onChange={e => setSelected(e.target.checked ? dueRows.map(r => r.id) : [])}/></th><th>Id</th><th>Booking Id</th><th>Driver Id</th><th>Amount</th><th>Status</th><th>Created At</th><th>Settled At</th><th>Action</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={9} className="empty">Loading commission records…</td></tr>
            : rows.length === 0 ? <tr><td colSpan={9} className="empty">{error ? 'Unable to retrieve commission records.' : 'No records returned.'}</td></tr>
            : rows.map(r => {
              const isDue = String(r.status).toLowerCase() === 'due' || r.status === '0';
              return <tr key={r.id}>
                <td><input type="checkbox" aria-label={`Select commission ${r.id}`} checked={selected.includes(r.id)} disabled={!isDue} onChange={e => setSelected(old => e.target.checked ? [...old, r.id] : old.filter(x => x !== r.id))}/></td>
                <td title={r.id}>{r.id}</td><td title={r.bookingId}>{r.bookingId}</td><td title={r.driverId}>{r.driverId}</td>
                <td>{money(r.amount)}</td><td>{r.status}</td><td>{date(r.createdAt)}</td><td>{date(r.settledAt)}</td>
                <td>{isDue ? <button className="mini-action good" disabled={settling} onClick={() => void settle([r.id])}><Check size={13}/> Settle</button> : '—'}</td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
      <div className="commission-bulk-footer"><span>{selected.length} due record(s) selected</span><button className="mini-action good" disabled={!selected.length || settling} onClick={() => void settle(selected)}><CheckSquare size={14}/> Settle selected</button></div>
    </div>
  </>;
}
