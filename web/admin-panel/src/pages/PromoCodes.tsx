
import { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw, Pencil, X, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../api/client';

type PromoCode = {
  id: string;
  code: string;
  discountPercent: number;
  maxDiscount: number;
  validFrom: string;
  validTo: string;
  isActive: boolean;
  createdAt?: string;
};

type PromoForm = {
  code: string;
  discountPercent: string;
  maxDiscount: string;
  validFrom: string;
  validTo: string;
  isActive: boolean;
};

const emptyForm: PromoForm = {
  code: '',
  discountPercent: '',
  maxDiscount: '',
  validFrom: '',
  validTo: '',
  isActive: true,
};

function unwrap(data: any): PromoCode[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function dateInput(value?: string) {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return local.toISOString().slice(0, 16);
}

function formatDate(value?: string) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString();
}

function getStatus(promo: PromoCode) {
  if (!promo.isActive) return 'Inactive';

  const now = Date.now();
  const start = new Date(promo.validFrom).getTime();
  const end = new Date(promo.validTo).getTime();

  if (Number.isFinite(start) && now < start) return 'Scheduled';
  if (Number.isFinite(end) && now > end) return 'Expired';

  return 'Active';
}

export default function PromoCodes() {
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PromoForm>(emptyForm);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get('/api/admin/promocodes');
      setPromos(unwrap(response.data));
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

  const updateForm = <K extends keyof PromoForm>(
    key: K,
    value: PromoForm[K]
  ) => {
    setForm(current => ({
      ...current,
      [key]: value,
    }));
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (promo: PromoCode) => {
    setEditingId(promo.id);

    setForm({
      code: promo.code ?? '',
      discountPercent: String(promo.discountPercent ?? ''),
      maxDiscount: String(promo.maxDiscount ?? ''),
      validFrom: dateInput(promo.validFrom),
      validTo: dateInput(promo.validTo),
      isActive: Boolean(promo.isActive),
    });

    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const code = form.code.trim().toUpperCase();
    const discountPercent = Number(form.discountPercent);
    const maxDiscount = Number(form.maxDiscount);

    if (!code) {
      toast.error('Enter a promo code.');
      return;
    }

    if (
      !Number.isFinite(discountPercent) ||
      discountPercent <= 0 ||
      discountPercent > 100
    ) {
      toast.error('Discount must be between 1 and 100%.');
      return;
    }

    if (!Number.isFinite(maxDiscount) || maxDiscount < 0) {
      toast.error('Enter a valid maximum discount.');
      return;
    }

    const validFrom = new Date(form.validFrom);
    const validTo = new Date(form.validTo);

    if (
      !form.validFrom ||
      !form.validTo ||
      Number.isNaN(validFrom.getTime()) ||
      Number.isNaN(validTo.getTime())
    ) {
      toast.error('Select both validity dates.');
      return;
    }

    if (validTo <= validFrom) {
      toast.error('End date must be after start date.');
      return;
    }

    const payload = {
      code,
      discountPercent,
      maxDiscount,
      validFrom: validFrom.toISOString(),
      validTo: validTo.toISOString(),
      isActive: form.isActive,
    };

    setSaving(true);

    try {
      if (editingId) {
        await api.put(
          `/api/admin/promocodes/${editingId}`,
          payload
        );

        toast.success('Promo code updated successfully.');
      } else {
        await api.post('/api/admin/promocodes', payload);

        toast.success('Promo code created successfully.');
      }

      setModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);

      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">MARKETING</span>
          <h1>Promo Codes</h1>
          <p>Create and manage customer discount campaigns.</p>
        </div>

        <div className="promo-heading-actions">
          <button
            className="outline-btn"
            onClick={() => void load()}
            disabled={loading || saving}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            className="primary-btn"
            onClick={openCreate}
            disabled={saving}
          >
            <Plus size={16} />
            Create promo
          </button>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          Could not load promo codes: {error}
        </div>
      )}

      <div className="promo-summary">
        <div className="panel promo-summary-card">
          <span>Total promo codes</span>
          <strong>{promos.length}</strong>
        </div>

        <div className="panel promo-summary-card">
          <span>Active promo codes</span>
          <strong>
            {promos.filter(p => getStatus(p) === 'Active').length}
          </strong>
        </div>

        <div className="panel promo-summary-card">
          <span>Inactive / expired</span>
          <strong>
            {promos.filter(p => getStatus(p) !== 'Active').length}
          </strong>
        </div>
      </div>

      <div className="panel table-panel">
        <div className="table-meta">
          <b>Discount campaigns</b>
          <span>{promos.length} promo codes</span>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Promo code</th>
                <th>Discount</th>
                <th>Maximum discount</th>
                <th>Valid from</th>
                <th>Valid until</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty">
                    Loading promo codes…
                  </td>
                </tr>
              ) : promos.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty">
                    <Tag size={24} />
                    <p>No promo codes found.</p>
                    <button
                      className="primary-btn"
                      onClick={openCreate}
                    >
                      Create your first promo
                    </button>
                  </td>
                </tr>
              ) : (
                promos.map(promo => {
                  const status = getStatus(promo);

                  return (
                    <tr key={promo.id}>
                      <td>
                        <strong className="promo-code-text">
                          {promo.code}
                        </strong>
                      </td>

                      <td>{promo.discountPercent}%</td>

                      <td>
                        ₹{Number(promo.maxDiscount ?? 0).toLocaleString('en-IN')}
                      </td>

                      <td>{formatDate(promo.validFrom)}</td>
                      <td>{formatDate(promo.validTo)}</td>

                      <td>
                        <span
                          className={`promo-status promo-${status.toLowerCase()}`}
                        >
                          {status}
                        </span>
                      </td>

                      <td>
                        <button
                          className="icon-btn"
                          title="Edit promo code"
                          onClick={() => openEdit(promo)}
                        >
                          <Pencil size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          className="promo-modal-overlay"
          onMouseDown={event => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            className="panel promo-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="promo-modal-title"
          >
            <div className="promo-modal-heading">
              <div>
                <span className="eyebrow">MARKETING</span>
                <h2 id="promo-modal-title">
                  {editingId ? 'Edit promo code' : 'Create promo code'}
                </h2>
              </div>

              <button
                className="icon-btn"
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={save}>
              <div className="promo-form-grid">
                <label className="promo-field promo-field-full">
                  Promo code
                  <input
                    type="text"
                    value={form.code}
                    onChange={event =>
                      updateForm('code', event.target.value.toUpperCase())
                    }
                    placeholder="e.g. WELCOME20"
                    maxLength={50}
                    required
                  />
                </label>

                <label className="promo-field">
                  Discount percentage
                  <input
                    type="number"
                    min="1"
                    max="100"
                    step="0.01"
                    value={form.discountPercent}
                    onChange={event =>
                      updateForm('discountPercent', event.target.value)
                    }
                    placeholder="20"
                    required
                  />
                </label>

                <label className="promo-field">
                  Maximum discount (₹)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.maxDiscount}
                    onChange={event =>
                      updateForm('maxDiscount', event.target.value)
                    }
                    placeholder="500"
                    required
                  />
                </label>

                <label className="promo-field">
                  Valid from
                  <input
                    type="datetime-local"
                    value={form.validFrom}
                    onChange={event =>
                      updateForm('validFrom', event.target.value)
                    }
                    required
                  />
                </label>

                <label className="promo-field">
                  Valid until
                  <input
                    type="datetime-local"
                    value={form.validTo}
                    onChange={event =>
                      updateForm('validTo', event.target.value)
                    }
                    required
                  />
                </label>

                <label className="promo-active-toggle promo-field-full">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={event =>
                      updateForm('isActive', event.target.checked)
                    }
                  />
                  Promo code is active
                </label>
              </div>

              <div className="promo-modal-actions">
                <button
                  type="button"
                  className="outline-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={saving}
                >
                  <SaveIcon />
                  {saving
                    ? 'Saving…'
                    : editingId
                      ? 'Save changes'
                      : 'Create promo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function SaveIcon() {
  return <Tag size={16} />;
}
