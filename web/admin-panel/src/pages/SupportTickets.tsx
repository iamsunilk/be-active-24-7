
import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquare, RefreshCw, Send, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../api/client';

type Ticket = Record<string, any> & {
  id?: string;
  status?: string;
  adminReply?: string;
};

function unwrap(data: any): Ticket[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function value(row: Ticket, ...keys: string[]) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null) return row[key];
  }
  return '';
}

function dateText(raw: any) {
  if (!raw) return '—';
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? String(raw) : date.toLocaleString();
}

export default function SupportTickets() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [reply, setReply] = useState('');
  const [nextStatus, setNextStatus] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/api/admin/tickets');
      setTickets(unwrap(response.data));
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const statuses = useMemo(() => {
    return Array.from(
      new Set(
        tickets
          .map(ticket => String(value(ticket, 'status', 'Status')))
          .filter(Boolean)
      )
    );
  }, [tickets]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return tickets;

    return tickets.filter(ticket =>
      [
        value(ticket, 'subject', 'Subject', 'title', 'Title'),
        value(ticket, 'message', 'Message', 'description', 'Description'),
        value(ticket, 'email', 'Email'),
        value(ticket, 'customerName', 'CustomerName', 'fullName', 'FullName'),
        value(ticket, 'status', 'Status'),
      ].some(item => String(item).toLowerCase().includes(term))
    );
  }, [tickets, search]);

  const openTicket = (ticket: Ticket) => {
    setSelected(ticket);
    setReply(String(value(ticket, 'adminReply', 'AdminReply') || ''));
    setNextStatus(String(value(ticket, 'status', 'Status') || ''));
  };

  const saveReply = async () => {
    if (!selected?.id) {
      toast.error('Ticket ID is missing.');
      return;
    }

    if (!nextStatus) {
      toast.error('Select a ticket status.');
      return;
    }

    setSaving(true);
    try {
      await api.put(`/api/admin/tickets/${selected.id}`, {
        status: nextStatus,
        adminReply: reply,
      });

      toast.success('Ticket updated successfully.');
      setSelected(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openCount = tickets.filter(ticket => {
    const status = String(value(ticket, 'status', 'Status')).toLowerCase();
    return !['closed', 'resolved'].includes(status);
  }).length;

  return (
    <div className="support-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">CUSTOMER SERVICE</span>
          <h1>Support Tickets</h1>
          <p>Review customer issues, respond and update ticket status.</p>
        </div>
        <button
          className="outline-btn"
          onClick={() => void load()}
          disabled={loading || saving}
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="support-stats">
        <div className="support-stat">
          <span>Total tickets</span>
          <strong>{tickets.length}</strong>
        </div>
        <div className="support-stat">
          <span>Open / unresolved</span>
          <strong>{openCount}</strong>
        </div>
        <div className="support-stat">
          <span>Closed / resolved</span>
          <strong>{tickets.length - openCount}</strong>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="panel support-panel">
        <div className="support-toolbar">
          <div>
            <h2><MessageSquare size={18} /> Customer requests</h2>
            <span>{filtered.length} tickets shown</span>
          </div>
          <label className="support-search">
            <Search size={16} />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search tickets..."
            />
          </label>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Customer</th>
                <th>Message</th>
                <th>Created</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="empty">Loading tickets...</td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty">
                    No support tickets found.
                  </td>
                </tr>
              ) : filtered.map((ticket, index) => {
                const id = String(value(ticket, 'id', 'Id') || index);
                const status = String(value(ticket, 'status', 'Status') || 'Unknown');
                const subject = value(ticket, 'subject', 'Subject', 'title', 'Title');
                const message = value(ticket, 'message', 'Message', 'description', 'Description');
                const customer = value(ticket, 'customerName', 'CustomerName', 'fullName', 'FullName', 'email', 'Email');

                return (
                  <tr key={id}>
                    <td>
                      <strong>#{id.slice(0, 8)}</strong>
                      <small>{subject || 'Support request'}</small>
                    </td>
                    <td>{customer || 'Customer'}</td>
                    <td className="support-message">
                      {String(message || '—').slice(0, 100)}
                    </td>
                    <td>{dateText(value(ticket, 'createdAt', 'CreatedAt'))}</td>
                    <td>
                      <span className="support-status">{status}</span>
                    </td>
                    <td>
                      <button
                        className="outline-btn support-open-btn"
                        onClick={() => openTicket(ticket)}
                      >
                        View / Reply
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="support-modal-backdrop" onClick={() => setSelected(null)}>
          <section
            className="support-modal"
            onClick={event => event.stopPropagation()}
          >
            <div className="support-modal-heading">
              <div>
                <span className="eyebrow">TICKET DETAILS</span>
                <h2>
                  {value(selected, 'subject', 'Subject', 'title', 'Title') || 'Support request'}
                </h2>
              </div>
              <button
                className="outline-btn"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>

            <div className="support-detail">
              <span>Customer</span>
              <strong>
                {value(selected, 'customerName', 'CustomerName', 'fullName', 'FullName', 'email', 'Email') || 'Customer'}
              </strong>
            </div>

            <div className="support-detail">
              <span>Submitted</span>
              <strong>{dateText(value(selected, 'createdAt', 'CreatedAt'))}</strong>
            </div>

            <div className="support-original-message">
              <span>Customer message</span>
              <p>
                {value(selected, 'message', 'Message', 'description', 'Description') || 'No message provided.'}
              </p>
            </div>

            <label className="support-field">
              Ticket status
              <select
                value={nextStatus}
                onChange={event => setNextStatus(event.target.value)}
              >
                {statuses.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
                {!statuses.includes(nextStatus) && nextStatus && (
                  <option value={nextStatus}>{nextStatus}</option>
                )}
              </select>
            </label>

            <label className="support-field">
              Admin reply
              <textarea
                rows={5}
                value={reply}
                onChange={event => setReply(event.target.value)}
                placeholder="Write your response to the customer..."
              />
            </label>

            <button
              className="primary-btn support-send"
              onClick={() => void saveReply()}
              disabled={saving || !nextStatus}
            >
              <Send size={16} />
              {saving ? 'Saving...' : 'Save reply & status'}
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
