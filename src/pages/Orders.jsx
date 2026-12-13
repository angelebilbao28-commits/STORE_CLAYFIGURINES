import { useState } from "react";
import Icon from "../components/Icon";
import PaymentProofBox, { formatPaymentStatus } from "../components/PaymentProofBox";
import ReceiptModal from "../components/ReceiptModal";
import SectionHeading from "../components/SectionHeading";
import { useAuth } from "../context/AuthContext";
import { formatOrderDate, fullDeliveryAddress, pesos } from "../utils/format";

const ORDER_STATUS_TABS = [
  "All",
  "Pending",
  "Confirmed",
  "Processing",
  "Ready for Delivery",
  "Completed",
  "Cancelled",
];

const LOGISTICS_TABS = [
  "All",
  "Order Placed",
  "Preparing Parcel",
  "Ready for Pickup",
  "Picked Up by Courier",
  "In Transit",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

const displayOrderStatus = (status) => {
  const s = String(status || "Pending").trim().toLowerCase();
  if (s === "shipped" || s === "ready for delivery") return "Ready for Delivery";
  if (s === "delivered" || s === "completed") return "Completed";
  if (!status) return "Pending";
  return s.replace(/\b\w/g, (ch) => ch.toUpperCase());
};

const getOrderLogisticsStatus = (order) => {
  if (String(order?.status || "").trim().toLowerCase() === "cancelled") {
    return "Cancelled";
  }
  const raw = String(order?.logisticsStatus || "").trim();
  return raw || "Order Placed";
};

const matchesOrderStatusTab = (order, tab) => {
  if (tab === "All") return true;
  return displayOrderStatus(order?.status).toLowerCase() === tab.toLowerCase();
};

const matchesLogisticsTab = (order, tab) => {
  if (tab === "All") return true;
  return getOrderLogisticsStatus(order).toLowerCase() === tab.toLowerCase();
};

const isCancellable = (order) => {
  const s = String(order?.status || "").trim().toLowerCase();
  const log = getOrderLogisticsStatus(order).toLowerCase();
  if (s !== "pending") return false;
  if (
    ["cancelled", "delivered", "picked up by courier", "in transit", "out for delivery"].includes(log)
  ) {
    return false;
  }
  return true;
};

const statusClass = (logisticsStatus) =>
  `order-status status-${String(logisticsStatus || "Order Placed").toLowerCase().replace(/\s+/g, "-")}`;

export default function Orders({
  detail,
  go,
  orders,
  loading,
  selectedOrderNumber,
  selectOrder,
  onOrderUpdated,
  onCancelOrder,
  onRefresh,
}) {
  const { signedIn } = useAuth();
  const [activeOrderTab, setActiveOrderTab] = useState("All");
  const [activeLogisticsTab, setActiveLogisticsTab] = useState("All");
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [cancellingNumber, setCancellingNumber] = useState("");
  const [cancelError, setCancelError] = useState("");

  const handleCancel = async (order) => {
    if (!onCancelOrder || !isCancellable(order) || cancellingNumber) return;
    const isOnlinePaid =
      order.paymentMethod !== "Cash on Delivery" &&
      ["pending_verification", "approved", "paid", "verified"].includes(
        String(order.paymentStatus || "").toLowerCase()
      );
    const confirmMsg = isOnlinePaid
      ? `Cancel order #${order.number}? Reserved stock will be restored and your ${order.paymentMethod} payment (${pesos(order.total)}) will be refunded.`
      : `Cancel order #${order.number}? Any reserved stock will be restored immediately.`;
    if (!window.confirm(confirmMsg)) {
      return;
    }
    setCancellingNumber(order.number);
    setCancelError("");
    try {
      await onCancelOrder(order.number, "Cancelled by customer");
    } catch (err) {
      setCancelError(err?.message || "Unable to cancel this order.");
    } finally {
      setCancellingNumber("");
    }
  };

  if (!signedIn) {
    return (
      <main className="empty-state">
        <h1>Sign in to view your orders.</h1>
        <p>Keep track of every handmade piece from checkout to delivery.</p>
        <button className="btn primary" onClick={() => go("auth")}>
          Sign In
        </button>
      </main>
    );
  }

  if (loading && !orders.length) {
    return (
      <main className="catalog-state">
        <div className="catalog-spinner" />
        <h2>Loading your orders…</h2>
        <p>Gathering your handmade order history.</p>
      </main>
    );
  }

  const selectedOrder =
    orders.find((order) => order.number === selectedOrderNumber) || orders[0];

  if (detail && selectedOrder) {
    const canCancel = isCancellable(selectedOrder);
    const detailLogisticsStatus = getOrderLogisticsStatus(selectedOrder);
    return (
      <main className="orders-page section">
        <div className="no-print">
          <button className="text-button" onClick={() => go("orders")}>
            ← Back to My Orders
          </button>

          <div className="order-detail-head">
            <div>
              <span className="eyebrow">ORDER DETAILS</span>
              <h1>#{selectedOrder.number}</h1>
              <p>Placed {formatOrderDate(selectedOrder.createdAt)}</p>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
              <span className={statusClass(displayOrderStatus(selectedOrder.status))}>
                Order: {displayOrderStatus(selectedOrder.status)}
              </span>
              <span className={statusClass(detailLogisticsStatus)}>
                Logistics: {detailLogisticsStatus}
              </span>
            </div>
          </div>

          {String(selectedOrder.status).toLowerCase() === "cancelled" && (
            <p className="inline-notice" style={{ marginBottom: "18px" }}>
              This order was cancelled on {formatOrderDate(selectedOrder.updatedAt || selectedOrder.createdAt)}. Any reserved inventory has been restored.
              {String(selectedOrder.paymentStatus || "").toLowerCase() === "refunded"
                ? ` Your ${selectedOrder.paymentMethod} payment (${pesos(selectedOrder.total)}) has been marked as refunded.`
                : ""}
            </p>
          )}

          {cancelError && (
            <p className="inline-notice" style={{ marginBottom: "18px" }}>
              {cancelError}
            </p>
          )}

          <div className="order-detail-card">
            <h2>Your handmade pieces</h2>
            {selectedOrder.items.map((item, index) => (
              <div
                className="order-product"
                key={`${selectedOrder.id}-${item.id}-${index}`}
              >
                <img src={item.image} alt={item.name} />
                <span>
                  <b>{item.name}</b>
                  <small>
                    Qty {item.quantity}
                    {item.customization ? ` · ${item.customization}` : ""}
                  </small>
                </span>
                <strong>{pesos(item.price * item.quantity)}</strong>
              </div>
            ))}

            <div className="receipt-meta">
              <span>
                Payment Method <b>{selectedOrder.paymentMethod}</b>
              </span>
              <span>
                Payment Status{" "}
                <b>{formatPaymentStatus(selectedOrder.paymentStatus)}</b>
              </span>
              {selectedOrder.paymentMethod !== "Cash on Delivery" &&
                selectedOrder.paymentReference && (
                  <span>
                    Payment Reference <b>{selectedOrder.paymentReference}</b>
                  </span>
                )}
              <span>
                Order Date <b>{formatOrderDate(selectedOrder.createdAt)}</b>
              </span>
              <span>
                Courier / Shipping Option <b>{selectedOrder.shippingOption || "SPX Express"}</b>
              </span>
              <span>
                Logistics Status <b>{selectedOrder.logisticsStatus || "Order Placed"}</b>
              </span>
              <span>
                Tracking Number <b>{selectedOrder.trackingNumber || "Pending assignment"}</b>
              </span>
              {selectedOrder.courierNotes && (
                <span>
                  Courier Notes <b>{selectedOrder.courierNotes}</b>
                </span>
              )}
              <span>
                Delivery Address <b>{fullDeliveryAddress(selectedOrder)}</b>
              </span>
            </div>

            <div className="grand-total">
              <span>Total</span>
              <b>{pesos(selectedOrder.total)}</b>
            </div>
          </div>

          <PaymentProofBox
            order={selectedOrder}
            onOrderUpdated={onOrderUpdated}
          />

          <div className="order-detail-actions">
            <button
              className="btn primary"
              onClick={() => {
                selectOrder(selectedOrder.number);
                go("tracking");
              }}
            >
              Track Order
            </button>
            <button
              className="btn secondary"
              onClick={() => setReceiptOrder(selectedOrder)}
            >
              <Icon name="receipt" size={17} />
              View Receipt
            </button>
            {canCancel && onCancelOrder && (
              <button
                className="btn secondary"
                disabled={cancellingNumber === selectedOrder.number}
                onClick={() => void handleCancel(selectedOrder)}
              >
                {cancellingNumber === selectedOrder.number ? "Cancelling…" : "Cancel Order"}
              </button>
            )}
            {onRefresh && (
              <button className="text-button" onClick={onRefresh}>
                Refresh Status
              </button>
            )}
          </div>
        </div>

        {receiptOrder && (
          <ReceiptModal
            orderNumber={receiptOrder.number}
            fallbackOrder={receiptOrder}
            onClose={() => setReceiptOrder(null)}
          />
        )}
      </main>
    );
  }

  const visibleOrders = orders.filter(
    (order) =>
      matchesOrderStatusTab(order, activeOrderTab) &&
      matchesLogisticsTab(order, activeLogisticsTab)
  );

  return (
    <main className="orders-page section">
      <div className={receiptOrder ? "no-print" : ""}>
        <SectionHeading
          kicker="YOUR CLAY JOURNEY"
          title="My Orders"
          copy="Follow every little piece from our hands to your home."
        />
        {onRefresh && (
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "12px" }}>
            <button className="btn secondary" onClick={onRefresh} disabled={loading}>
              {loading ? "Refreshing…" : "Refresh Orders"}
            </button>
          </div>
        )}

        {cancelError && (
          <p className="inline-notice" style={{ marginBottom: "14px" }}>
            {cancelError}
          </p>
        )}

        <div className="order-filter-group">
          <span className="order-filter-label">Order Status</span>
          <div className="order-tabs">
            {ORDER_STATUS_TABS.map((tab) => (
              <button
                className={activeOrderTab === tab ? "active" : ""}
                onClick={() => setActiveOrderTab(tab)}
                key={`order-${tab}`}
              >
                {tab}
                <span>
                  {tab === "All"
                    ? orders.length
                    : orders.filter((order) => matchesOrderStatusTab(order, tab)).length}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="order-filter-group">
          <span className="order-filter-label">Logistics Status</span>
          <div className="order-tabs">
            {LOGISTICS_TABS.map((tab) => (
              <button
                className={activeLogisticsTab === tab ? "active" : ""}
                onClick={() => setActiveLogisticsTab(tab)}
                key={`logistics-${tab}`}
              >
                {tab}
                <span>
                  {tab === "All"
                    ? orders.length
                    : orders.filter((order) => matchesLogisticsTab(order, tab)).length}
                </span>
              </button>
            ))}
          </div>
        </div>

        {visibleOrders.length ? (
          <div className="orders-list">
            {visibleOrders.map((order) => {
              const productCount = new Set(order.items.map((item) => item.id)).size;
              const canCancel = isCancellable(order);
              const orderLogisticsStatus = getOrderLogisticsStatus(order);
              return (
                <div className="order-card" key={order.number}>
                  <div className="order-top">
                    <span>
                      <small>Order Number</small>
                      <b>#{order.number}</b>
                    </span>
                    <span>
                      <small>Date</small>
                      <b>{formatOrderDate(order.createdAt)}</b>
                    </span>
                    <span>
                      <small>Order Status</small>
                      <span className={statusClass(displayOrderStatus(order.status))}>
                        {displayOrderStatus(order.status)}
                      </span>
                    </span>
                    <span className={statusClass(orderLogisticsStatus)}>
                      Logistics: {orderLogisticsStatus}
                    </span>
                  </div>

                  <div className="order-card-body">
                    <div className="order-products-summary">
                      <strong>
                        {productCount} product{productCount === 1 ? "" : "s"}
                      </strong>
                      {order.items.map((item, index) => (
                        <div
                          className="order-product-preview"
                          key={`${order.id}-${item.id}-${index}`}
                        >
                          <img src={item.image} alt={item.name} />
                          <span>
                            <b>{item.name}</b>
                            <small>Quantity: {item.quantity}</small>
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="order-values">
                      <span>
                        <small>Total</small>
                        <b>{pesos(order.total)}</b>
                      </span>
                      <span>
                        <small>Payment</small>
                        <b>
                          {order.paymentMethod} ·{" "}
                          {formatPaymentStatus(order.paymentStatus)}
                        </b>
                      </span>
                    </div>

                    <div className="order-card-actions">
                      <button
                        className="btn secondary"
                        onClick={() => {
                          selectOrder(order.number);
                          go("tracking");
                        }}
                      >
                        Track Order
                      </button>
                      <button
                        className="btn secondary"
                        onClick={() => {
                          selectOrder(order.number);
                          go("order-detail");
                        }}
                      >
                        View Order
                      </button>
                      <button
                        className="btn primary"
                        onClick={() => setReceiptOrder(order)}
                      >
                        <Icon name="receipt" size={16} />
                        View Receipt
                      </button>
                      {canCancel && onCancelOrder && (
                        <button
                          className="text-button"
                          disabled={cancellingNumber === order.number}
                          onClick={() => void handleCancel(order)}
                        >
                          {cancellingNumber === order.number ? "Cancelling…" : "Cancel Order"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <h2>
              No{" "}
              {[
                activeOrderTab !== "All" ? activeOrderTab.toLowerCase() : "",
                activeLogisticsTab !== "All" ? activeLogisticsTab.toLowerCase() : "",
              ]
                .filter(Boolean)
                .join(" · ")}{" "}
              orders yet.
            </h2>
            <p>Your saved orders will appear here after checkout.</p>
          </div>
        )}
      </div>

      {receiptOrder && (
        <ReceiptModal
          orderNumber={receiptOrder.number}
          fallbackOrder={receiptOrder}
          onClose={() => setReceiptOrder(null)}
        />
      )}
    </main>
  );
}
