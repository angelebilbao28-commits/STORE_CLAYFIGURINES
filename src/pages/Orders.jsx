import { useState } from "react";
import Icon from "../components/Icon";
import PaymentProofBox, { formatPaymentStatus } from "../components/PaymentProofBox";
import ReceiptModal from "../components/ReceiptModal";
import SectionHeading from "../components/SectionHeading";
import { useAuth } from "../context/AuthContext";
import { formatOrderDate, fullDeliveryAddress, pesos } from "../utils/format";

const displayOrderStatus = (status) => {
  const s = String(status || "Pending").trim().toLowerCase();
  if (s === "shipped" || s === "ready for delivery") return "Ready for Delivery";
  if (s === "delivered" || s === "completed") return "Completed";
  if (!status) return "Pending";
  return s.replace(/\b\w/g, (ch) => ch.toUpperCase());
};

const matchesTab = (orderStatus, tab) => {
  if (tab === "All") return true;
  const s = String(orderStatus || "").trim().toLowerCase();
  if (tab === "Ready for Delivery" || tab === "Shipped") {
    return s === "shipped" || s === "ready for delivery";
  }
  if (tab === "Completed" || tab === "Delivered") {
    return s === "delivered" || s === "completed";
  }
  return s === tab.toLowerCase();
};

const isCancellable = (status) => {
  const s = String(status || "").trim().toLowerCase();
  return s === "pending" || s === "confirmed" || s === "processing";
};

const statusClass = (status) =>
  `order-status status-${String(status || "pending").toLowerCase().replace(/\s+/g, "-")}`;

const TABS = [
  "All",
  "Pending",
  "Confirmed",
  "Processing",
  "Ready for Delivery",
  "Completed",
  "Cancelled",
];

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
  const [activeTab, setActiveTab] = useState("All");
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [cancellingNumber, setCancellingNumber] = useState("");
  const [cancelError, setCancelError] = useState("");

  const handleCancel = async (order) => {
    if (!onCancelOrder || !isCancellable(order.status) || cancellingNumber) return;
    if (!window.confirm(`Cancel order #${order.number}? Any reserved stock will be restored immediately.`)) {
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
    const canCancel = isCancellable(selectedOrder.status);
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
            <span className={statusClass(selectedOrder.status)}>
              {displayOrderStatus(selectedOrder.status)}
            </span>
          </div>

          {String(selectedOrder.status).toLowerCase() === "cancelled" && (
            <p className="inline-notice" style={{ marginBottom: "18px" }}>
              This order was cancelled on {formatOrderDate(selectedOrder.updatedAt || selectedOrder.createdAt)}. Any reserved inventory has been restored.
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
                Courier / Shipping Option <b>{selectedOrder.shippingOption || "Store pickup"}</b>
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
            <button className="btn primary" onClick={() => go("tracking")}>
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

  const visibleOrders = orders.filter((order) => matchesTab(order.status, activeTab));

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

        <div className="order-tabs">
          {TABS.map((tab) => (
            <button
              className={activeTab === tab ? "active" : ""}
              onClick={() => setActiveTab(tab)}
              key={tab}
            >
              {tab}
              <span>
                {tab === "All"
                  ? orders.length
                  : orders.filter((order) => matchesTab(order.status, tab)).length}
              </span>
            </button>
          ))}
        </div>

        {visibleOrders.length ? (
          <div className="orders-list">
            {visibleOrders.map((order) => {
              const productCount = new Set(order.items.map((item) => item.id)).size;
              const canCancel = isCancellable(order.status);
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
                    <span className={statusClass(order.status)}>
                      {displayOrderStatus(order.status)}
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
              No {activeTab === "All" ? "" : activeTab.toLowerCase()} orders
              yet.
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
