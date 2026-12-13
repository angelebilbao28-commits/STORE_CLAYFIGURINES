import { formatOrderDate, fullDeliveryAddress, pesos } from "../utils/format";

const LOGISTICS_STAGES = [
  "Order Placed",
  "Preparing Parcel",
  "Ready for Pickup",
  "Picked Up by Courier",
  "In Transit",
  "Out for Delivery",
  "Delivered",
];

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

  const normalizedOrderStatus = String(order.status || "").trim().toLowerCase();
  const rawLogisticsStatus = String(order.logisticsStatus || "").trim();
  const isCancelled =
    normalizedOrderStatus === "cancelled" ||
    rawLogisticsStatus.toLowerCase() === "cancelled";

  const currentLogisticsStatus = isCancelled
    ? "Cancelled"
    : rawLogisticsStatus || "Order Placed";

  const matchedStageIndex = LOGISTICS_STAGES.findIndex(
    (stage) => stage.toLowerCase() === currentLogisticsStatus.toLowerCase()
  );
  const statusIndex = matchedStageIndex >= 0 ? matchedStageIndex : 0;

  const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  const cancelledAt = findHistoryTimestamp(history, ["cancelled"]) || order.updatedAt;

  const stageLabel = (index) => {
    if (index === 0) return formatOrderDate(order.createdAt);
    if (index > statusIndex) return "Awaiting update";
    if (index === statusIndex && order.updatedAt) return formatOrderDate(order.updatedAt);
    return "Completed";
  };

  const stages = LOGISTICS_STAGES.map((name, index) => [name, stageLabel(index)]);

  return (
    <main className="tracking-page section">
      <div className="tracking-head">
        <span className="eyebrow">ORDER #{order.number}</span>
        <h1>Track Your Order</h1>
        <p>
          {isCancelled
            ? `This order was cancelled on ${formatOrderDate(cancelledAt)}.`
            : `Your logistics status is ${currentLogisticsStatus.toLowerCase()}.`}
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
            <h3>{currentLogisticsStatus}</h3>
            <p>
              {isCancelled
                ? `Order placed ${formatOrderDate(order.createdAt)} · Cancelled on ${formatOrderDate(cancelledAt)}.`
                : `Order placed on ${formatOrderDate(order.createdAt)}. Last status update: ${formatOrderDate(order.updatedAt || order.createdAt)}.`}
            </p>
          </div>
        </div>

        <div className="track-meta">
          <div>
            <span>Order Status</span>
            <b>
              {isCancelled
                ? "Cancelled"
                : normalizedOrderStatus === "shipped"
                  ? "Ready for Delivery"
                  : normalizedOrderStatus === "delivered"
                    ? "Completed"
                    : order.status || "Pending"}
            </b>
          </div>
          <div>
            <span>Courier / Shipping Option</span>
            <b>{order.shippingOption || "SPX Express"}</b>
          </div>
          <div>
            <span>Logistics Status</span>
            <b>{currentLogisticsStatus}</b>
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
