import { useEffect, useState } from "react";
import { fetchOrderPaymentProof, uploadOrderPaymentProof } from "../api/orders";

const PAYMENT_STATUS_LABELS = {
  unverified: "Unverified",
  pending: "Pending Payment",
  pending_verification: "Pending Verification",
  approved: "Paid / Approved",
  paid: "Paid / Approved",
  verified: "Paid / Approved",
  rejected: "Rejected",
  refunded: "Refunded",
};

export function formatPaymentStatus(status, order = null) {
  const key = String(status || "unverified").toLowerCase();
  if (String(order?.paymentMethod || "").toLowerCase() === "cash on delivery") {
    const orderStatus = String(order?.status || "").toLowerCase();
    const logStatus = String(order?.logisticsStatus || "").toLowerCase();
    if (
      logStatus === "delivered" ||
      orderStatus === "delivered" ||
      orderStatus === "completed" ||
      ["paid", "approved", "verified"].includes(key)
    ) {
      return "Paid";
    }
    if (orderStatus === "cancelled") {
      return "Cancelled";
    }
    return "Pending Payment";
  }
  return PAYMENT_STATUS_LABELS[key] || key.replace(/_/g, " ");
}

export default function PaymentProofBox({ order, onOrderUpdated }) {
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [payment, setPayment] = useState(null);
  const [signedUrl, setSignedUrl] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [reference, setReference] = useState(order?.paymentReference || "");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!order?.number || order.paymentMethod === "Cash on Delivery") {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    fetchOrderPaymentProof(order.number)
      .then((data) => {
        if (!active) return;
        setPayment(data?.payment || null);
        setSignedUrl(data?.signedUrl || null);
        if (data?.payment?.paymentReference) {
          setReference(data.payment.paymentReference);
        }
      })
      .catch(() => {
        // Keep order fallback fields
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [order?.number, order?.paymentMethod, order?.paymentReference]);

  if (!order || order.paymentMethod === "Cash on Delivery") return null;

  const statusKey = String(payment?.status || order.paymentStatus || "unverified").toLowerCase();
  const isApproved = statusKey === "approved" || statusKey === "paid" || statusKey === "verified";
  const isCancelled = String(order.status || "").toLowerCase() === "cancelled";

  const handleUpload = async (event) => {
    event.preventDefault();
    if (!selectedFile) {
      setNotice("Please choose an image file (PNG, JPEG, or WebP) to upload.");
      return;
    }
    setUploading(true);
    setNotice("");
    try {
      const result = await uploadOrderPaymentProof(order.number, {
        file: selectedFile,
        paymentReference: reference.trim(),
      });
      setPayment(result?.payment || null);
      setSignedUrl(result?.signedUrl || null);
      setSelectedFile(null);
      setNotice(result?.message || "Proof of payment uploaded. Awaiting manager verification.");
      if (result?.order) {
        onOrderUpdated?.(result.order);
      }
    } catch (err) {
      setNotice(err?.message || "Unable to upload proof of payment.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="payment-proof-box">
      <div className="payment-proof-head">
        <div>
          <h3>Online Payment Verification</h3>
          <p>
            Method: <b>{order.paymentMethod}</b>
            {reference ? ` · Ref: ${reference}` : ""}
          </p>
        </div>
        <span className={`pay-status pay-${statusKey.replace(/[^a-z0-9]+/g, "-")}`}>
          {formatPaymentStatus(statusKey)}
        </span>
      </div>

      {loading ? (
        <p className="proof-muted">Checking payment proof status…</p>
      ) : (
        <>
          {payment?.reviewNotes && (
            <p className="proof-review-note">
              <b>Manager Note:</b> {payment.reviewNotes}
            </p>
          )}

          {signedUrl && (
            <div className="proof-preview-row">
              <img src={signedUrl} alt="Submitted proof of payment" className="proof-thumb" />
              <div>
                <b>{payment?.fileName || "Uploaded proof of payment"}</b>
                <a href={signedUrl} target="_blank" rel="noreferrer" className="text-button">
                  View Full Screenshot →
                </a>
              </div>
            </div>
          )}

          {!isApproved && !isCancelled && (
            <form className="proof-upload-form" onSubmit={handleUpload}>
              <label>
                Reference Number
                <input
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Enter payment reference number"
                />
              </label>
              <label>
                {signedUrl ? "Replace Proof of Payment (PNG/JPG/WebP)" : "Upload Proof of Payment (PNG/JPG/WebP)"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </label>
              <button className="btn secondary" type="submit" disabled={uploading}>
                {uploading ? "Uploading Proof…" : signedUrl ? "Re-upload Payment Proof" : "Upload Payment Proof"}
              </button>
            </form>
          )}
        </>
      )}

      {notice && <p className="inline-notice">{notice}</p>}
    </div>
  );
}
