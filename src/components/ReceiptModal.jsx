import { useEffect, useState } from "react";
import { fetchOrderReceipt } from "../api/orders";
import Icon from "./Icon";
import OrderReceipt from "./OrderReceipt";

export default function ReceiptModal({ orderNumber, fallbackOrder, onClose }) {
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    const loadReceipt = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await fetchOrderReceipt(orderNumber);
        if (!active) return;
        setReceipt(data);
      } catch (err) {
        if (!active) return;
        if (fallbackOrder) {
          setReceipt(fallbackOrder);
        } else {
          setError(err?.message || "Unable to load receipt.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    if (orderNumber) {
      loadReceipt();
    }
    return () => {
      active = false;
    };
  }, [orderNumber, fallbackOrder]);

  return (
    <div className="modal-backdrop receipt-modal-backdrop" onMouseDown={onClose}>
      <div
        className="receipt-modal"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Receipt ${orderNumber}`}
      >
        <div className="receipt-modal-bar no-print">
          <span>Order Receipt · #{orderNumber}</span>
          <button
            type="button"
            className="receipt-modal-close"
            onClick={onClose}
            aria-label="Close receipt"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="receipt-modal-body">
          {loading && (
            <div className="receipt-loading">
              <div className="catalog-spinner" />
              <p>Loading your receipt…</p>
            </div>
          )}

          {!loading && error && (
            <div className="receipt-error">
              <p className="inline-notice">{error}</p>
            </div>
          )}

          {!loading && !error && receipt && <OrderReceipt receipt={receipt} />}
        </div>
      </div>
    </div>
  );
}
