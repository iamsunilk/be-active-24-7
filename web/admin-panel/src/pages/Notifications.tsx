
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HubConnectionBuilder, LogLevel } from "@microsoft/signalr";
import { api } from "../api/client";
import "./Notifications.css";

type NotificationType =
  | "booking"
  | "cancellation"
  | "driver"
  | "ticket";

type NotificationItem = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
};

type Snapshot = {
  bookings: Record<string, string>;
  drivers: Record<string, string>;
  tickets: Record<string, string>;
};

const STORAGE_KEY = "beactive_admin_notifications_v1";
const POLL_INTERVAL = 15_000;
const MAX_HISTORY = 200;

function getArray(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
}

function getId(item: any): string {
  return String(
    item?.id ??
    item?.bookingId ??
    item?.driverId ??
    item?.ticketId ??
    ""
  );
}

function getStatus(item: any): string {
  return String(
    item?.status ??
    item?.bookingStatus ??
    item?.ticketStatus ??
    ""
  ).toLowerCase();
}

function getDriverOnline(item: any): boolean | null {
  if (typeof item?.isOnline === "boolean") return item.isOnline;
  if (typeof item?.online === "boolean") return item.online;
  if (typeof item?.isAvailable === "boolean") return item.isAvailable;

  const status = String(item?.status ?? "").toLowerCase();

  if (["online", "available", "active"].includes(status)) return true;
  if (["offline", "unavailable", "inactive"].includes(status)) return false;

  return null;
}

function getCustomerName(item: any): string {
  return (
    item?.customerName ??
    item?.customer?.name ??
    item?.customer?.fullName ??
    "Customer"
  );
}

function makeNotification(
  type: NotificationType,
  title: string,
  message: string,
  sourceId: string
): NotificationItem {
  return {
    // Deterministic ID prevents duplicate SignalR and polling notifications.
    id: `${type}-${sourceId}`,
    type,
    title,
    message,
    createdAt: new Date().toISOString(),
    read: false,
  };
}

function loadNotifications(): NotificationItem[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveNotifications(items: NotificationItem[]) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_HISTORY))
    );
  } catch {
    // Storage may be unavailable or full.
  }
}

export default function Notifications() {
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    () => loadNotifications()
  );

  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [error, setError] = useState("");
  const [realtimeStatus, setRealtimeStatus] = useState("Connecting...");

  const previousSnapshot = useRef<Snapshot | null>(null);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    if (filter === "unread") {
      return notifications.filter((item) => !item.read);
    }

    if (filter === "read") {
      return notifications.filter((item) => item.read);
    }

    if (filter !== "all") {
      return notifications.filter((item) => item.type === filter);
    }

    return notifications;
  }, [notifications, filter]);

  // Add notifications without creating duplicates.
  const addNotifications = useCallback(
    (incoming: NotificationItem[]) => {
      if (incoming.length === 0) return;

      setNotifications((current) => {
        const existingIds = new Set(current.map((item) => item.id));

        const unique = incoming.filter(
          (item) => !existingIds.has(item.id)
        );

        if (unique.length === 0) return current;

        const updated = [...unique, ...current].slice(0, MAX_HISTORY);

        saveNotifications(updated);
        return updated;
      });
    },
    []
  );

  // Real-time SignalR connection.
  useEffect(() => {
    const token = localStorage.getItem("beactive_token");

    if (!token) {
      setRealtimeStatus("Admin login required");
      return;
    }

    const baseURL = (
      api.defaults.baseURL || "http://localhost:5000"
    ).replace(/\/+$/, "");

    const connection = new HubConnectionBuilder()
      .withUrl(`${baseURL}/hubs/ride`, {
        accessTokenFactory: () =>
          localStorage.getItem("beactive_token") || "",
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Information)
      .build();

    // This event name must match BookingService.cs.
    connection.on("NewBooking", (booking: any) => {
      console.log("New booking received through SignalR:", booking);

      const bookingId = String(
        booking?.bookingId ?? booking?.id ?? ""
      );

      if (!bookingId) return;

      const bookingCode = booking?.bookingCode
        ? ` (${booking.bookingCode})`
        : "";

      const pickup = booking?.pickupAddress
        ? ` Pickup: ${booking.pickupAddress}.`
        : "";

      const message = `A new booking${bookingCode} was created.${pickup}`;

      const notification = makeNotification(
        "booking",
        "New booking received",
        message,
        bookingId
      );

      addNotifications([notification]);
    });

    connection.onreconnecting(() => {
      setRealtimeStatus("Reconnecting...");
    });

    connection.onreconnected(() => {
      setRealtimeStatus("Connected");
      console.log("SignalR reconnected.");
    });

    connection.onclose(() => {
      setRealtimeStatus("Disconnected");
    });

    connection
      .start()
      .then(() => {
        setRealtimeStatus("Connected");
        console.log("Admin SignalR connected successfully.");
      })
      .catch((err) => {
        setRealtimeStatus("Connection failed");
        console.error("SignalR connection error:", err);
      });

    return () => {
      connection.off("NewBooking");
      void connection.stop();
    };
  }, [addNotifications]);

  // Existing polling for bookings, drivers and support tickets.
  const pollData = useCallback(async () => {
    try {
      const [bookingResponse, driverResponse, ticketResponse] =
        await Promise.all([
          api.get("/api/admin/bookings", {
            params: { page: 1, pageSize: 100 },
          }),
          api.get("/api/admin/drivers", {
            params: { page: 1, pageSize: 100 },
          }),
          api.get("/api/admin/tickets"),
        ]);

      const bookings = getArray(bookingResponse.data);
      const drivers = getArray(driverResponse.data);
      const tickets = getArray(ticketResponse.data);

      const nextSnapshot: Snapshot = {
        bookings: {},
        drivers: {},
        tickets: {},
      };

      const generated: NotificationItem[] = [];

      bookings.forEach((booking) => {
        const id = getId(booking);
        if (!id) return;

        const status = getStatus(booking);
        nextSnapshot.bookings[id] = status;

        const previousStatus = previousSnapshot.current?.bookings[id];

        if (previousSnapshot.current) {
          if (previousStatus === undefined) {
            generated.push(
              makeNotification(
                "booking",
                "New booking",
                `A new booking was created for ${getCustomerName(booking)}.`,
                id
              )
            );
          } else if (
            status.includes("cancel") &&
            !previousStatus.includes("cancel")
          ) {
            generated.push(
              makeNotification(
                "cancellation",
                "Booking cancelled",
                `A booking for ${getCustomerName(booking)} was cancelled.`,
                id
              )
            );
          }
        }
      });

      drivers.forEach((driver) => {
        const id = getId(driver);
        if (!id) return;

        const online = getDriverOnline(driver);
        if (online === null) return;

        const currentStatus = online ? "online" : "offline";
        nextSnapshot.drivers[id] = currentStatus;

        const previousStatus = previousSnapshot.current?.drivers[id];

        if (
          previousSnapshot.current &&
          previousStatus !== undefined &&
          previousStatus !== currentStatus
        ) {
          const name =
            driver?.name ??
            driver?.fullName ??
            driver?.user?.fullName ??
            "A driver";

          generated.push(
            makeNotification(
              "driver",
              online ? "Driver online" : "Driver offline",
              `${name} is now ${currentStatus}.`,
              id
            )
          );
        }
      });

      tickets.forEach((ticket) => {
        const id = getId(ticket);
        if (!id) return;

        const status = getStatus(ticket);
        nextSnapshot.tickets[id] = status;

        const previousStatus = previousSnapshot.current?.tickets[id];

        if (
          previousSnapshot.current &&
          previousStatus === undefined
        ) {
          generated.push(
            makeNotification(
              "ticket",
              "New support ticket",
              ticket?.subject ??
                ticket?.title ??
                `A new support ticket was submitted (ID: ${id}).`,
              id
            )
          );
        }
      });

      // First successful poll establishes the baseline.
      previousSnapshot.current = nextSnapshot;

      addNotifications(generated);

      setError("");
      setLastChecked(new Date());
    } catch (err) {
      console.error("Notification polling failed:", err);
      setError(
        "Could not refresh notifications. Check the API connection."
      );
    } finally {
      setLoading(false);
    }
  }, [addNotifications]);

  useEffect(() => {
    pollData();

    const interval = window.setInterval(
      pollData,
      POLL_INTERVAL
    );

    return () => window.clearInterval(interval);
  }, [pollData]);

  const updateNotifications = (
    updater: (items: NotificationItem[]) => NotificationItem[]
  ) => {
    setNotifications((current) => {
      const updated = updater(current);
      saveNotifications(updated);
      return updated;
    });
  };

  const markRead = (id: string) => {
    updateNotifications((items) =>
      items.map((item) =>
        item.id === id ? { ...item, read: true } : item
      )
    );
  };

  const markAllRead = () => {
    updateNotifications((items) =>
      items.map((item) => ({ ...item, read: true }))
    );
  };

  const clearHistory = () => {
    updateNotifications(() => []);
  };

  const formatDate = (value: string) =>
    new Date(value).toLocaleString();

  return (
    <main className="notifications-page">
      <div className="notifications-header">
        <div>
          <h1>Notifications</h1>
          <p>Stay updated on bookings, drivers and support tickets.</p>
        </div>

        <button
          className="notification-refresh"
          onClick={pollData}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="notification-stats">
        <div className="notification-stat">
          <span>Total notifications</span>
          <strong>{notifications.length}</strong>
        </div>

        <div className="notification-stat">
          <span>Unread</span>
          <strong>{unreadCount}</strong>
        </div>

        <div className="notification-stat">
          <span>Last checked</span>
          <strong className="notification-last-checked">
            {lastChecked ? lastChecked.toLocaleTimeString() : "—"}
          </strong>
        </div>
      </div>

      {error && (
        <div className="notification-error" role="alert">
          {error}
        </div>
      )}

      <div className="notification-toolbar">
        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Filter notifications"
        >
          <option value="all">All notifications</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
          <option value="booking">New bookings</option>
          <option value="cancellation">Cancellations</option>
          <option value="driver">Driver status</option>
          <option value="ticket">Support tickets</option>
        </select>

        <div className="notification-actions">
          <button onClick={markAllRead} disabled={unreadCount === 0}>
            Mark all read
          </button>

          <button
            className="notification-clear"
            onClick={clearHistory}
            disabled={notifications.length === 0}
          >
            Clear history
          </button>
        </div>
      </div>

      <section className="notification-list">
        {filteredNotifications.length === 0 ? (
          <div className="notification-empty">
            <div className="notification-empty-icon">♢</div>
            <h3>No notifications</h3>
            <p>
              New booking, driver and support updates will appear here.
            </p>
          </div>
        ) : (
          filteredNotifications.map((item) => (
            <article
              className={`notification-item ${
                item.read ? "is-read" : "is-unread"
              }`}
              key={item.id}
            >
              <div className={`notification-type type-${item.type}`}>
                {item.type === "booking" && "B"}
                {item.type === "cancellation" && "C"}
                {item.type === "driver" && "D"}
                {item.type === "ticket" && "S"}
              </div>

              <div className="notification-content">
                <div className="notification-item-heading">
                  <h3>{item.title}</h3>

                  {!item.read && (
                    <span className="notification-unread-label">
                      Unread
                    </span>
                  )}
                </div>

                <p>{item.message}</p>

                <time dateTime={item.createdAt}>
                  {formatDate(item.createdAt)}
                </time>
              </div>

              {!item.read && (
                <button
                  className="notification-read-button"
                  onClick={() => markRead(item.id)}
                >
                  Mark read
                </button>
              )}
            </article>
          ))
        )}
      </section>

      <p className="notification-footer">
        Real-time: {realtimeStatus} | Automatic refresh every 15 seconds.
      </p>
    </main>
  );
}
