
import { useCallback, useEffect, useState } from 'react';
import {
  RefreshCw,
  Eye,
  UserPlus,
  X,
  Ban,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../api/client';

type Booking = {
  id: string;
  bookingCode?: string;
  status?: string;
  type?: string;
  pickupAddress?: string;
  dropAddress?: string;
  estimatedFare?: number;
  finalFare?: number;
  scheduledAt?: string;
  createdAt?: string;
  customerId?: string;
  driverId?: string;
  customer?: { fullName?: string; name?: string };
  driver?: { fullName?: string; name?: string };
  statusHistory?: {
    status?: string;
    note?: string;
    createdAt?: string;
  }[];
};

type Driver = {
  id: string;
  fullName?: string;
  isOnline?: boolean;
  approvalStatus?: string;
};

const money = (value?: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0);

function getRows<T>(data: any): T[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

const statuses = [
  'All',
  'Requested',
  'Searching',
  'Assigned',
  'DriverArrived',
  'Started',
  'Completed',
  'CancelledByCustomer',
  'CancelledByDriver',
  'CancelledByAdmin',
  'NoDriverFound',
];

export function Bookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [selected, setSelected] = useState<Booking | null>(null);
  const [filter, setFilter] = useState('All');
  const [driverId, setDriverId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showAssign, setShowAssign] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);

    try {
      const params: Record<string, string | number> = {
        page: 1,
        pageSize: 100,
      };

      if (filter !== 'All') {
        params.status = filter;
      }

      const response = await api.get('/api/admin/bookings', {
        params,
      });

      setBookings(getRows<Booking>(response.data));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const loadDrivers = async () => {
    setDrivers([]);

    try {
      const response = await api.get('/api/admin/drivers', {
        params: {
          page: 1,
          pageSize: 100,
        },
      });

      const allDrivers = getRows<Driver>(response.data);

      setDrivers(
        allDrivers.filter(
          driver =>
            driver.isOnline === true &&
            driver.approvalStatus?.toLowerCase() === 'approved'
        )
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const openAssign = async (booking: Booking) => {
    setSelected(booking);
    setDriverId('');
    setShowAssign(true);

    await loadDrivers();
  };

  const assignDriver = async () => {
    if (!selected || !driverId) {
      toast.error('Please select a driver.');
      return;
    }

    setSaving(true);

    try {
      await api.post(
        `/api/admin/bookings/${selected.id}/assign`,
        { driverId }
      );

      toast.success('Driver assigned successfully.');

      setShowAssign(false);
      setSelected(null);

      await loadBookings();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const cancelBooking = async (booking: Booking) => {
    const confirmed = window.confirm(
      `Cancel booking ${booking.bookingCode || booking.id}?`
    );

    if (!confirmed) return;

    setCancelling(true);

    try {
      await api.post(
        `/api/admin/bookings/${booking.id}/cancel`,
        JSON.stringify('Cancelled by admin'),
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      toast.success('Booking cancelled.');

      setSelected(null);

      await loadBookings();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setCancelling(false);
    }
  };

  const canCancel = (status?: string) =>
    ![
      'Completed',
      'CancelledByCustomer',
      'CancelledByDriver',
      'CancelledByAdmin',
      'NoDriverFound',
    ].includes(status || '');

  const canAssign = (status?: string) =>
    ['Requested', 'Searching'].includes(status || '');

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">MANAGEMENT</span>
          <h1>Bookings</h1>
          <p>Monitor rides and manage driver assignments.</p>
        </div>

        <button
          className="outline-btn"
          onClick={loadBookings}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="panel table-panel">
        <div className="table-meta">
          <b>Booking records</b>
          <span>{bookings.length} loaded</span>
        </div>

        <div className="booking-filters">
          <label htmlFor="booking-status">Booking status</label>

          <select
            id="booking-status"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          >
            {statuses.map(status => (
              <option key={status} value={status}>
                {status === 'All' ? 'All bookings' : status}
              </option>
            ))}
          </select>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Booking</th>
                <th>Customer</th>
                <th>Pickup</th>
                <th>Status</th>
                <th>Fare</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="empty">
                    Loading bookings…
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty">
                    No bookings found.
                  </td>
                </tr>
              ) : (
                bookings.map(booking => (
                  <tr key={booking.id}>
                    <td>
                      <b>{booking.bookingCode || booking.id}</b>
                      <small>{booking.type || '—'}</small>
                    </td>

                    <td>
                      {booking.customer?.fullName ||
                        booking.customer?.name ||
                        booking.customerId ||
                        '—'}
                    </td>

                    <td>{booking.pickupAddress || '—'}</td>

                    <td>
                      <span className="booking-status">
                        {booking.status || 'Unknown'}
                      </span>
                    </td>

                    <td>
                      {money(
                        booking.finalFare ?? booking.estimatedFare
                      )}
                    </td>

                    <td>
                      <div className="booking-actions">
                        <button
                          title="View details"
                          onClick={() => setSelected(booking)}
                        >
                          <Eye size={16} />
                        </button>

                        {canAssign(booking.status) && (
                          <button
                            title="Assign driver"
                            onClick={() => openAssign(booking)}
                          >
                            <UserPlus size={16} />
                          </button>
                        )}

                        {canCancel(booking.status) && (
                          <button
                            title="Cancel booking"
                            onClick={() => cancelBooking(booking)}
                            disabled={cancelling}
                          >
                            <Ban size={16} />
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

      {selected && !showAssign && (
        <div className="booking-overlay">
          <div className="booking-drawer">
            <div className="drawer-heading">
              <div>
                <span className="eyebrow">BOOKING DETAILS</span>
                <h2>{selected.bookingCode || selected.id}</h2>
              </div>

              <button onClick={() => setSelected(null)}>
                <X />
              </button>
            </div>

            <div className="booking-detail">
              <p>
                <b>Status:</b> {selected.status || '—'}
              </p>

              <p>
                <b>Type:</b> {selected.type || '—'}
              </p>

              <p>
                <b>Customer:</b>{' '}
                {selected.customer?.fullName ||
                  selected.customerId ||
                  '—'}
              </p>

              <p>
                <b>Driver:</b>{' '}
                {selected.driver?.fullName ||
                  selected.driverId ||
                  'Not assigned'}
              </p>

              <p>
                <b>Pickup:</b> {selected.pickupAddress || '—'}
              </p>

              <p>
                <b>Drop:</b> {selected.dropAddress || '—'}
              </p>

              <p>
                <b>Estimated fare:</b>{' '}
                {money(selected.estimatedFare)}
              </p>

              <p>
                <b>Final fare:</b> {money(selected.finalFare)}
              </p>

              <p>
                <b>Scheduled:</b>{' '}
                {selected.scheduledAt
                  ? new Date(selected.scheduledAt).toLocaleString()
                  : '—'}
              </p>
            </div>

            <h3>Status history</h3>

            {selected.statusHistory?.length ? (
              <div className="booking-history">
                {selected.statusHistory.map((item, index) => (
                  <div key={index}>
                    <b>{item.status || 'Status updated'}</b>

                    <p>{item.note || ''}</p>

                    <small>
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleString()
                        : ''}
                    </small>
                  </div>
                ))}
              </div>
            ) : (
              <p className="empty">
                No status history included in this response.
              </p>
            )}

            <div className="drawer-actions">
              {canAssign(selected.status) && (
                <button
                  className="primary-btn"
                  onClick={() => openAssign(selected)}
                >
                  <UserPlus size={16} />
                  Assign driver
                </button>
              )}

              {canCancel(selected.status) && (
                <button
                  className="outline-btn"
                  onClick={() => cancelBooking(selected)}
                  disabled={cancelling}
                >
                  <Ban size={16} />
                  {cancelling ? 'Cancelling…' : 'Cancel booking'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {showAssign && selected && (
        <div className="booking-overlay">
          <div className="booking-modal">
            <div className="drawer-heading">
              <div>
                <span className="eyebrow">MANUAL ASSIGNMENT</span>
                <h2>Select a driver</h2>
              </div>

              <button
                onClick={() => setShowAssign(false)}
                disabled={saving}
              >
                <X />
              </button>
            </div>

            <p>
              Booking: {selected.bookingCode || selected.id}
            </p>

            <label htmlFor="driver-select">
              Available online drivers
            </label>

            <select
              id="driver-select"
              value={driverId}
              onChange={e => setDriverId(e.target.value)}
            >
              <option value="">Choose a driver</option>

              {drivers.map(driver => (
                <option key={driver.id} value={driver.id}>
                  {driver.fullName || driver.id}
                </option>
              ))}
            </select>

            {drivers.length === 0 && (
              <p className="empty">
                No online approved drivers were returned.
              </p>
            )}

            <div className="drawer-actions">
              <button
                className="outline-btn"
                onClick={() => setShowAssign(false)}
                disabled={saving}
              >
                Close
              </button>

              <button
                className="primary-btn"
                disabled={!driverId || saving}
                onClick={assignDriver}
              >
                {saving ? 'Assigning…' : 'Confirm assignment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
