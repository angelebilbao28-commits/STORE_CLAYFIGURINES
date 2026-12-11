import { useEffect, useState } from "react";
import { fetchOrderReceipt } from "../api/orders";
import OrderReceipt from "../components/OrderReceipt";
import PaymentProofBox from "../components/PaymentProofBox";

export default function Confirmation({ order, go, onOrderUpdated }) {
  const [receipt, setReceipt] = useState(order);

  useEffect(() => {
    setReceipt(order);
    if (!order?.number) return;

    let active = true;
    fetchOrderReceipt(order.number)
      .then((serverReceipt) => {
        if (active && serverReceipt) {
          setReceipt(serverReceipt);
        }
      })
      .catch(() => {
        // Keep the just-created order data from POST /api/orders
      });

    return () => {
      active = false;
    };
  }, [order]);

  if (!order) {
    return (
      <main className="empty-state">
        <h1>No recent order found.</h1>
        <button className="btn primary" onClick={() => go("orders")}>
          View My Orders
        </button>
      </main>
    );
  }

  return (
    <main className="confirmation section">
      <div className="confirmation-hero no-print">
        <div className="success-mark">✓</div>
        <span className="eyebrow">ORDER PLACED SUCCESSFULLY!</span>
        <h1>
          Thank you for supporting
          <br />
          handmade creations.
        </h1>
        <p>We’re already excited to make and pack your little pieces.</p>
      </div>

      <OrderReceipt receipt={receipt || order} />

      <div className="no-print">
        <PaymentProofBox
          order={receipt || order}
          onOrderUpdated={(updated) => {
            setReceipt(updated);
            onOrderUpdated?.(updated);
          }}
        />
      </div>

      <div className="button-row center no-print">
        <button className="btn primary" onClick={() => go("tracking")}>
          Track My Order
        </button>
        <button className="btn secondary" onClick={() => go("orders")}>
          View My Orders
        </button>
        <button className="text-button" onClick={() => go("shop")}>
          Continue Shopping
        </button>
      </div>
    </main>
  );
}
