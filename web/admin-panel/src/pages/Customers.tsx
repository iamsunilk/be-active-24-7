
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Eye, RefreshCw, Search, ShieldCheck, ShieldBan, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../api/client';

type Customer = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
};

const dateText = (value: string) =>
  value
    ? new Date(value).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : '—';

const getRows = (data: any): any[] => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.customers)) return data.customers;
  return [];
};

const normalizeCustomer = (item: any): Customer => ({
  id: String(item.id ?? item.Id ?? ''),
  fullName: item.fullName ?? item.FullName ?? '',
  email: item.email ?? item.Email ?? '',
  phone: item.phone ?? item.Phone ?? '',
  isActive: Boolean(item.isActive ?? item.IsActive),
  createdAt: item.createdAt ?? item.CreatedAt ?? ''
});

export function Customers() {
  const [rows, setRows] = useState<Customer[]>([]);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [selected, setSelected] = useState<Customer | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get(
        '/api/admin/customers?page=1&pageSize=100'
      );

      setRows(getRows(response.data).map(normalizeCustomer));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    return rows.filter(customer => {
      const matches =
        `${customer.fullName} ${customer.email} ${customer.phone} ${customer.id}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const status =
        filter === 'All' ||
        (filter === 'Active'
          ? customer.isActive
          : !customer.isActive);

      return matches && status;
    });
  }, [rows, search, filter]);

  const toggle = async (customer: Customer) => {
    const action = customer.isActive ? 'deactivate' : 'activate';

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${customer.fullName || 'this customer'}?`
      )
    ) {
      return;
    }

    try {
      setBusy(customer.id);

      await api.post(
        `/api/admin/users/${customer.id}/toggle-active`
      );

      // The endpoint toggles the current state.
      const newActiveState = !customer.isActive;

      setRows(old =>
        old.map(c =>
          c.id === customer.id
            ? { ...c, isActive: newActiveState }
            : c
        )
      );

      setSelected(old =>
        old?.id === customer.id
          ? { ...old, isActive: newActiveState }
          : old
      );

      toast.success(
        `Customer ${newActiveState ? 'activated' : 'deactivated'} successfully`
      );
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const active = rows.filter(c => c.isActive).length;

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">CUSTOMER MANAGEMENT</span>
          <h1>Customers</h1>
          <p>View customer accounts and manage account access.</p>
        </div>

        <button
          className="outline-btn"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="driver-summary">
        <div>
          <b>{loading ? '—' : rows.length}</b>
          <span>Customers loaded</span>
        </div>
        <div>
          <b>{loading ? '—' : active}</b>
          <span>Active accounts</span>
        </div>
        <div>
          <b>{loading ? '—' : rows.length - active}</b>
          <span>Inactive accounts</span>
        </div>
      </div>

      <div className="driver-toolbar">
        <div className="driver-search">
          <Search size={16} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name, email, phone or customer ID"
          />
        </div>

        <select
          value={filter}
          onChange={e => setFilter(e.target.value)}
        >
          <option>All</option>
          <option>Active</option>
          <option>Inactive</option>
        </select>
      </div>

      {error && (
        <div className="error-banner">
          Could not load customers: {error}
          <br />
          <small>
            Confirm the API is running and your admin account has access.
          </small>
        </div>
      )}

      <div className="panel table-panel">
        <div className="table-meta">
          <b>Customer accounts</b>
          <span>{visible.length} records shown</span>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Account status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="empty">
                    Loading customers…
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty">
                    No customers found for this search or filter.
                  </td>
                </tr>
              ) : (
                visible.map(c => (
                  <tr key={c.id}>
                    <td>
                      <b>{c.fullName || 'Name unavailable'}</b>
                      <small className="cell-sub">
                        {c.email || c.id}
                      </small>
                    </td>

                    <td>{c.phone || '—'}</td>

                    <td>
                      <span
                        className={`status-chip ${
                          c.isActive ? 'approved' : 'blocked'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td>{dateText(c.createdAt)}</td>

                    <td>
                      <div className="row-actions">
                        <button
                          className="icon-action"
                          title="View customer"
                          onClick={() => setSelected(c)}
                        >
                          <Eye size={15} />
                        </button>

                        <button
                          className={`mini-action ${
                            c.isActive ? 'danger' : 'good'
                          }`}
                          disabled={busy === c.id}
                          onClick={() => void toggle(c)}
                        >
                          {c.isActive ? (
                            <>
                              <ShieldBan size={13} /> Deactivate
                            </>
                          ) : (
                            <>
                              <ShieldCheck size={13} /> Activate
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <section className="driver-modal">
            <div className="modal-heading">
              <div>
                <span className="eyebrow">CUSTOMER PROFILE</span>
                <h2>{selected.fullName || 'Customer details'}</h2>
                <p>{selected.email || selected.id}</p>
              </div>

              <button
                className="icon-action"
                onClick={() => setSelected(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="detail-grid">
              <div>
                <small>Full name</small>
                <b>{selected.fullName || '—'}</b>
              </div>
              <div>
                <small>Email</small>
                <b>{selected.email || '—'}</b>
              </div>
              <div>
                <small>Phone</small>
                <b>{selected.phone || '—'}</b>
              </div>
              <div>
                <small>Account status</small>
                <b>{selected.isActive ? 'Active' : 'Inactive'}</b>
              </div>
              <div>
                <small>Joined</small>
                <b>{dateText(selected.createdAt)}</b>
              </div>
              <div>
                <small>Customer ID</small>
                <b style={{ wordBreak: 'break-all' }}>
                  {selected.id}
                </b>
              </div>
            </div>

            <p className="muted" style={{ marginTop: 18 }}>
              Booking history is not included in the existing customer API
              response, so it is not displayed here.
            </p>

            <div className="modal-actions">
              <button
                className={`mini-action ${
                  selected.isActive ? 'danger' : 'good'
                }`}
                disabled={busy === selected.id}
                onClick={() => void toggle(selected)}
              >
                {selected.isActive ? (
                  <>
                    <ShieldBan size={14} /> Deactivate account
                  </>
                ) : (
                  <>
                    <ShieldCheck size={14} /> Activate account
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
