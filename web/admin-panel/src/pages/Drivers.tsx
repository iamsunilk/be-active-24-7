
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Eye,
  FileCheck2,
  RefreshCw,
  Search,
  ShieldBan,
  UserRoundX,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../api/client';

type DriverRow = {
  id: string;
  fullName?: string | null;
  email?: string | null;
  licenseNumber?: string | null;
  approvalStatus: string;
  isOnline: boolean;
  ratingAverage: number;
  totalRides: number;
};

type DocumentRow = {
  id: string;
  type: string;
  filePath?: string | null;
  isVerified: boolean;
  remarks?: string | null;
};

type DriverDetail = {
  driver: {
    id: string;
    licenseNumber: string;
    experienceYears: number;
    canDriveManual: boolean;
    canDriveAutomatic: boolean;
    approvalStatus: string;
    isOnline: boolean;
    ratingAverage: number;
    totalRides: number;
    documents?: DocumentRow[] | null;
  };
  user?: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    isActive: boolean;
  } | null;
};

function getRows<T>(data: any): T[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return getRows<T>(data.data);
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.drivers)) return data.drivers;
  return [];
}

const normalStatus = (status?: string) =>
  String(status || '').toLowerCase();

const statusTone = (status: string) => {
  const value = normalStatus(status);

  if (value === 'approved') return 'approved';
  if (value === 'pending') return 'pending';
  if (value === 'rejected') return 'rejected';
  return 'blocked';
};

const canApprove = (status?: string) =>
  !['approved', 'rejected', 'blocked'].includes(normalStatus(status));

const canReject = (status?: string) =>
  normalStatus(status) === 'pending';

const canBlock = (status?: string) =>
  !['blocked', 'rejected'].includes(normalStatus(status));

function getDocumentUrl(filePath?: string | null) {
  if (!filePath?.trim()) return '';

  if (/^https?:\/\//i.test(filePath)) {
    return filePath;
  }

  const baseUrl = api.defaults.baseURL?.replace(/\/+$/, '');
  const path = filePath.replace(/^\/+/, '');

  return baseUrl ? `${baseUrl}/${path}` : `/${path}`;
}

export function Drivers() {
  const [rows, setRows] = useState<DriverRow[]>([]);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<DriverDetail | null>(null);
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params: Record<string, string | number> = {
        page: 1,
        pageSize: 100,
      };

      if (filter !== 'All') {
        params.status = filter;
      }

      const response = await api.get('/api/admin/drivers', { params });
      setRows(getRows<DriverRow>(response.data));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return rows;

    return rows.filter(driver =>
      [
        driver.fullName,
        driver.email,
        driver.licenseNumber,
        driver.id,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term)
    );
  }, [rows, search]);

  const open = async (id: string) => {
    try {
      setBusy(id);

      const response = await api.get(`/api/admin/drivers/${id}`);
      setSelected(response.data);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const refreshSelected = async (id: string) => {
    const response = await api.get(`/api/admin/drivers/${id}`);
    setSelected(response.data);
  };

  const action = async (
    id: string,
    kind: 'approve' | 'reject' | 'block'
  ) => {
    const labels = {
      approve: 'approve',
      reject: 'reject',
      block: 'block',
    };

    if (
      !window.confirm(
        `Are you sure you want to ${labels[kind]} this driver?`
      )
    ) {
      return;
    }

    try {
      setBusy(id);

      await api.post(`/api/admin/drivers/${id}/${kind}`);

      toast.success(
        kind === 'approve'
          ? 'Driver approved successfully.'
          : kind === 'reject'
            ? 'Driver rejected successfully.'
            : 'Driver blocked successfully.'
      );

      await load();

      if (selected?.driver.id === id) {
        await refreshSelected(id);
      }
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const verify = async (doc: DocumentRow, value: boolean) => {
    if (!selected) return;

    try {
      setBusy(doc.id);

      await api.put(
        `/api/admin/documents/${doc.id}/verify`,
        value,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      toast.success(
        value
          ? 'Document verified successfully.'
          : 'Document verification removed.'
      );

      await refreshSelected(selected.driver.id);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const documents = selected?.driver.documents || [];

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">DRIVER MANAGEMENT</span>
          <h1>Drivers</h1>
          <p>
            Review applications, verify documents and manage driver access.
          </p>
        </div>

        <button
          className="outline-btn"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      <div className="driver-summary">
        <div>
          <b>{rows.length}</b>
          <span>Drivers in selected view</span>
        </div>

        <div>
          <b>
            {rows.filter(
              driver => normalStatus(driver.approvalStatus) === 'pending'
            ).length}
          </b>
          <span>Pending in selected view</span>
        </div>

        <div>
          <b>{rows.filter(driver => driver.isOnline).length}</b>
          <span>Online in selected view</span>
        </div>
      </div>

      <div className="driver-toolbar">
        <div className="driver-search">
          <Search size={16} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name, email, license or ID"
          />
        </div>

        <select
          value={filter}
          onChange={e => setFilter(e.target.value)}
        >
          <option value="All">All</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
          <option value="Blocked">Blocked</option>
        </select>
      </div>

      {error && (
        <div className="error-banner">
          Could not load drivers: {error}
        </div>
      )}

      <div className="panel table-panel">
        <div className="table-meta">
          <b>Driver applications</b>
          <span>{visible.length} records</span>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Driver</th>
                <th>License number</th>
                <th>Approval</th>
                <th>Availability</th>
                <th>Rating</th>
                <th>Total rides</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty">
                    Loading drivers…
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty">
                    No drivers found for this filter.
                  </td>
                </tr>
              ) : (
                visible.map(driver => (
                  <tr key={driver.id}>
                    <td>
                      <b>{driver.fullName || 'Name unavailable'}</b>
                      <small className="cell-sub">
                        {driver.email || driver.id}
                      </small>
                    </td>

                    <td>{driver.licenseNumber || '—'}</td>

                    <td>
                      <span
                        className={`status-chip ${statusTone(
                          driver.approvalStatus
                        )}`}
                      >
                        {driver.approvalStatus || 'Unknown'}
                      </span>
                    </td>

                    <td>
                      <span
                        className={
                          driver.isOnline ? 'online-label' : 'offline-label'
                        }
                      >
                        {driver.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </td>

                    <td>
                      {Number(driver.ratingAverage || 0).toFixed(1)} ★
                    </td>

                    <td>{driver.totalRides ?? 0}</td>

                    <td>
                      <div className="row-actions">
                        <button
                          className="icon-action"
                          title="View details"
                          disabled={busy === driver.id}
                          onClick={() => void open(driver.id)}
                        >
                          <Eye size={15} />
                        </button>

                        {canApprove(driver.approvalStatus) && (
                          <button
                            className="mini-action good"
                            disabled={busy === driver.id}
                            onClick={() =>
                              void action(driver.id, 'approve')
                            }
                          >
                            <Check size={13} />
                            Approve
                          </button>
                        )}

                        {canReject(driver.approvalStatus) && (
                          <button
                            className="mini-action danger"
                            disabled={busy === driver.id}
                            onClick={() =>
                              void action(driver.id, 'reject')
                            }
                          >
                            <UserRoundX size={13} />
                            Reject
                          </button>
                        )}

                        {canBlock(driver.approvalStatus) && (
                          <button
                            className="icon-action danger-icon"
                            title="Block driver"
                            disabled={busy === driver.id}
                            onClick={() =>
                              void action(driver.id, 'block')
                            }
                          >
                            <ShieldBan size={15} />
                          </button>
                        )}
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
            if (e.target === e.currentTarget && !busy) {
              setSelected(null);
            }
          }}
        >
          <section className="driver-modal">
            <div className="modal-heading">
              <div>
                <span className="eyebrow">DRIVER PROFILE</span>
                <h2>{selected.user?.fullName || 'Driver details'}</h2>
                <p>{selected.user?.email || selected.driver.id}</p>
              </div>

              <button
                className="icon-action"
                disabled={!!busy}
                onClick={() => setSelected(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="detail-grid">
              <div>
                <small>Phone</small>
                <b>{selected.user?.phone || '—'}</b>
              </div>

              <div>
                <small>License number</small>
                <b>{selected.driver.licenseNumber || '—'}</b>
              </div>

              <div>
                <small>Experience</small>
                <b>{selected.driver.experienceYears ?? 0} years</b>
              </div>

              <div>
                <small>Rating / rides</small>
                <b>
                  {Number(selected.driver.ratingAverage || 0).toFixed(1)} ★
                  {' / '}
                  {selected.driver.totalRides ?? 0}
                </b>
              </div>

              <div>
                <small>Transmission</small>
                <b>
                  {[
                    selected.driver.canDriveManual ? 'Manual' : null,
                    selected.driver.canDriveAutomatic ? 'Automatic' : null,
                  ]
                    .filter(Boolean)
                    .join(', ') || '—'}
                </b>
              </div>

              <div>
                <small>Account</small>
                <b>{selected.user?.isActive ? 'Active' : 'Inactive'}</b>
              </div>

              <div>
                <small>Approval status</small>
                <b>{selected.driver.approvalStatus || 'Unknown'}</b>
              </div>

              <div>
                <small>Availability</small>
                <b>{selected.driver.isOnline ? 'Online' : 'Offline'}</b>
              </div>
            </div>

            <div className="documents-head">
              <h3>Driver documents</h3>
              <span>{documents.length} uploaded</span>
            </div>

            {documents.length === 0 ? (
              <p className="muted">
                No documents have been uploaded.
              </p>
            ) : (
              <div className="document-list">
                {documents.map(doc => {
                  const documentUrl = getDocumentUrl(doc.filePath);

                  return (
                    <div className="document-row" key={doc.id}>
                      <div className="doc-icon">
                        <FileCheck2 size={17} />
                      </div>

                      <div className="doc-info">
                        <b>{doc.type || 'Document'}</b>
                        <small>
                          {doc.remarks || doc.filePath || 'Uploaded document'}
                        </small>
                      </div>

                      {documentUrl ? (
                        <a
                          href={documentUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View
                        </a>
                      ) : (
                        <span className="muted">No file</span>
                      )}

                      <span
                        className={`status-chip ${
                          doc.isVerified ? 'approved' : 'pending'
                        }`}
                      >
                        {doc.isVerified ? 'Verified' : 'Pending'}
                      </span>

                      <button
                        className="mini-action good"
                        disabled={!!busy || doc.isVerified}
                        onClick={() => void verify(doc, true)}
                      >
                        <Check size={13} />
                        Verify
                      </button>

                      {doc.isVerified && (
                        <button
                          className="mini-action"
                          disabled={!!busy}
                          onClick={() => void verify(doc, false)}
                        >
                          Undo
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="modal-actions">
              {canApprove(selected.driver.approvalStatus) && (
                <button
                  className="primary-btn modal-primary"
                  disabled={!!busy}
                  onClick={() =>
                    void action(selected.driver.id, 'approve')
                  }
                >
                  <Check size={15} />
                  Approve driver
                </button>
              )}

              {canReject(selected.driver.approvalStatus) && (
                <button
                  className="mini-action danger"
                  disabled={!!busy}
                  onClick={() =>
                    void action(selected.driver.id, 'reject')
                  }
                >
                  Reject
                </button>
              )}

              {canBlock(selected.driver.approvalStatus) && (
                <button
                  className="mini-action danger"
                  disabled={!!busy}
                  onClick={() =>
                    void action(selected.driver.id, 'block')
                  }
                >
                  <ShieldBan size={14} />
                  Block
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
