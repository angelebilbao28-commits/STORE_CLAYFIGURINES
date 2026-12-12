import { useEffect, useState } from "react";
import { fetchOrderReceipt } from "../api/orders";
import OrderReceipt from "../components/OrderReceipt";
import PaymentProofBox from "../components/PaymentProofBox";
import { pesos } from "../utils/format";
import { resolveShippingOption } from "../utils/pricing";

export default function Confirmation({ order, go, onOrderUpdated }) {
  const [receipt, setReceipt] = useState(order);
  const [copied, setCopied] = useState(false);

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

  const displayOrder = receipt || order;
  const shippingMeta = resolveShippingOption(displayOrder.shippingOption);
  const trackingNumber = displayOrder.trackingNumber || displayOrder.number;

  const copyTracking = async () => {
    try {
      await navigator.clipboard.writeText(trackingNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <main className="confirmation section">
      <div
        className="confirmation-hero no-print"
        style={{
          background: "#fff6f9",
          border: "1px solid #f4c6d7",
          borderRadius: "20px",
          padding: "36px 24px",
          maxWidth: "760px",
          margin: "0 auto 28px",
          textAlign: "center",
        }}
      >
        <div className="success-mark" style={{ margin: "0 auto 10px" }}>✓</div>
        <span className="eyebrow">ORDER CONFIRMED</span>
        <h1 style={{ marginBottom: "10px" }}>Thank you for choosing handmade</h1>
        <p style={{ maxWidth: "460px", margin: "0 auto 14px" }}>
          Your order number is <b>{displayOrder.number}</b>. We’ll keep you updated as your
          pieces move through our studio.
        </p>
        <div
          style={{
            fontSize: "1.9rem",
            fontWeight: 800,
            color: "#9c1d4e",
            marginBottom: "22px",
          }}
        >
          {pesos(displayOrder.total)}
        </div>

        <div
          style={{
            background: "#fff",
            border: "1px solid #f4c6d7",
            borderRadius: "16px",
            padding: "18px 20px",
            maxWidth: "420px",
            margin: "0 auto 22px",
            textAlign: "left",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
            <span style={{ color: "var(--muted)" }}>Shipping option</span>
            <b>{shippingMeta.label}</b>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
            <span style={{ color: "var(--muted)" }}>Estimated delivery</span>
            <span>{shippingMeta.eta}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
            <span style={{ color: "var(--muted)" }}>Tracking number</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
              <b style={{ color: "#9c1d4e" }}>{trackingNumber}</b>
              <button
                type="button"
                onClick={copyTracking}
                style={{
                  border: "1px solid #f4c6d7",
                  background: "#fff",
                  borderRadius: "999px",
                  padding: "3px 10px",
                  fontSize: "0.78rem",
                  cursor: "pointer",
                }}
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </span>
          </div>
          {shippingMeta.trackingUrl && (
            <a
              href={shippingMeta.trackingUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "block",
                textAlign: "center",
                border: "1px solid #f4c6d7",
                borderRadius: "999px",
                padding: "10px 14px",
                fontWeight: 700,
                color: "#7e1840",
                textDecoration: "none",
                marginTop: "4px",
              }}
            >
              Track on {shippingMeta.label} ↗
            </a>
          )}
        </div>

        <div className="button-row center">
          <button className="btn primary" onClick={() => go("tracking")}>
            Track in MiniLikha
          </button>
          <button className="btn secondary" onClick={() => go("shop")}>
            Continue shopping
          </button>
        </div>
      </div>

      <OrderReceipt receipt={displayOrder} />

      <div className="no-print">
        <PaymentProofBox
          order={displayOrder}
          onOrderUpdated={(updated) => {
            setReceipt(updated);
            onOrderUpdated?.(updated);
          }}
        />
      </div>
    </main>
  );
}
