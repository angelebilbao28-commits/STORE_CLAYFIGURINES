import { formatOrderDate, fullDeliveryAddress, pesos } from "../utils/format";

function findHistoryTimestamp(history, keys) {
  if (!Array.isArray(history)) return null;
  for (const entry of history) {
    const s = String(entry?.newStatus || "").trim().toLowerCase();
    if (keys.includes(s)) return entry.createdAt;
  }
  return null;
}

export default function Tracking({ order, go, onRefresh, refreshing = false }) {
  if (!order) {
    return (
      <main className="empty-state">
        <h1>No order selected.</h1>
        <p>Choose an order from My Orders to view its live progress.</p>
        <button className="btn primary" onClick={() => go("orders")}>
          View My Orders
        </button>
      </main>
    );
  }

  const normalizedStatus = String(order.status || "").trim().toLowerCase();
  const isCancelled = normalizedStatus === "cancelled";
  const mappedStatus =
    normalizedStatus === "ready for delivery"
      ? "shipped"
      : normalizedStatus === "completed"
        ? "delivered"
        : normalizedStatus;
  const statusIndex = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
  ].indexOf(mappedStatus);

  const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];

  const confirmedAt = findHistoryTimestamp(history, ["confirmed"]);
  const processingAt = findHistoryTimestamp(history, ["processing"]);
  const shippedAt = findHistoryTimestamp(history, ["shipped", "ready for delivery"]);
  const deliveredAt = findHistoryTimestamp(history, ["delivered", "completed"]);
  const cancelledAt = findHistoryTimestamp(history, ["cancelled"]) || order.updatedAt;

  const stageLabel = (reached, timestamp) => {
    if (!reached) return "Awaiting update";
    if (timestamp) return formatOrderDate(timestamp);
    if (order.updatedAt) return formatOrderDate(order.updatedAt);
    return "Completed";
  };

  const stages = [
    ["Order Placed", formatOrderDate(order.createdAt)],
    ["Confirmed", stageLabel(statusIndex >= 1, confirmedAt)],
    ["Processing", stageLabel(statusIndex >= 2, processingAt)],
    ["Ready for Delivery", stageLabel(statusIndex >= 3, shippedAt)],
    ["Completed", stageLabel(statusIndex >= 4, deliveredAt)],
  ];

  const displayCurrentStatus =
    normalizedStatus === "shipped"
      ? "Ready for Delivery"
      : normalizedStatus === "delivered"
        ? "Completed"
        : order.status;

  return (
    <main className="tracking-page section">
      <div className="tracking-head">
        <span className="eyebrow">ORDER #{order.number}</span>
        <h1>Track Your Order</h1>
        <p>
          {isCancelled
            ? `This order was cancelled on ${formatOrderDate(cancelledAt)}.`
            : `Your order status is ${displayCurrentStatus.toLowerCase()}.`}
        </p>
      </div>

      <div className="tracking-card">
        {!isCancelled && (
          <div className="progress-line">
            {stages.map(([name, date], i) => (
              <div className={i <= statusIndex ? "complete" : ""} key={name}>
                <span>{i < statusIndex ? "✓" : i === statusIndex ? "●" : i + 1}</span>
                <b>{name}</b>
                <small>{date}</small>
              </div>
            ))}
          </div>
        )}

        <div className="current-status">
          <span>{isCancelled ? "CANCELLED" : "NOW"}</span>
          <div>
            <h3>{displayCurrentStatus}</h3>
            <p>
              {isCancelled
                ? `Order placed ${formatOrderDate(order.createdAt)} · Cancelled on ${formatOrderDate(cancelledAt)}.`
                : `Order placed on ${formatOrderDate(order.createdAt)}. Last status update: ${formatOrderDate(order.updatedAt || order.createdAt)}.`}
            </p>
          </div>
        </div>

        <div className="track-meta">
          <div>
            <span>Courier / Shipping Option</span>
            <b>{order.shippingOption || "Store pickup"}</b>
          </div>
          <div>
            <span>Logistics Status</span>
            <b>{order.logisticsStatus || "Order Placed"}</b>
          </div>
          <div>
            <span>Tracking Number</span>
            <b>{order.trackingNumber || "Pending assignment"}</b>
          </div>
          {order.courierNotes && (
            <div>
              <span>Courier Notes</span>
              <b>{order.courierNotes}</b>
            </div>
          )}
          <div>
            <span>Delivery Address</span>
            <b>{fullDeliveryAddress(order)}</b>
          </div>
          <div>
            <span>Payment Method</span>
            <b>{order.paymentMethod}</b>
          </div>
          <div>
            <span>Order Total</span>
            <b>{pesos(order.total)}</b>
          </div>
        </div>
      </div>

      <div className="order-detail-actions">
        <button className="text-button" onClick={() => go("orders")}>
          ← Back to My Orders
        </button>
        {onRefresh && (
          <button className="btn secondary" disabled={refreshing} onClick={onRefresh}>
            {refreshing ? "Refreshing…" : "Refresh Status"}
          </button>
        )}
      </div>
    </main>
  );
}
