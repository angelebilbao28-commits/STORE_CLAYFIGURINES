import { useState } from "react";
import logo from "../assets/minilikha-logo.png";
import { useCatalog } from "../context/CatalogContext";
import { formatOrderDate, fullDeliveryAddress, pesosReceipt } from "../utils/format";
import { downloadReceiptPdf } from "../utils/receiptPdf";
import Icon from "./Icon";
import { formatPaymentStatus } from "./PaymentProofBox";

export default function OrderReceipt({ receipt }) {
  const { storeSettings } = useCatalog();
  const [downloading, setDownloading] = useState(false);

  if (!receipt) return null;

  const logisticsStatus =
    String(receipt.status || "").trim().toLowerCase() === "cancelled"
      ? "Cancelled"
      : String(receipt.logisticsStatus || "Order Placed").trim() || "Order Placed";
  const statusKey = logisticsStatus.toLowerCase().replace(/\s+/g, "-");
  const receiptNumber = receipt.receiptNumber || `RCP-${receipt.number}`;
  const storeName = receipt.store?.name || storeSettings?.organizationName || "Clay Figurines";
  const brandLogo = storeSettings?.logoUrl || logo;
  const vatRate = Number(receipt.vatRate ?? 0.12);
  const vatableAmount = Math.max(0, Number(receipt.subtotal || 0) - Number(receipt.discount || 0));
  const taxAmount = Number(
    receipt.taxAmount ?? ((vatableAmount * vatRate) / (1 + vatRate))
  );
  const paymentStatusLabel = formatPaymentStatus(receipt.paymentStatus, receipt);
  const showPaymentRef =
    receipt.paymentMethod !== "Cash on Delivery" && Boolean(receipt.paymentReference);
  const items = Array.isArray(receipt.items) ? receipt.items : [];

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await downloadReceiptPdf(receipt);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <section className="receipt-wrapper printable-receipt" aria-label="Order Receipt">
      <div className="receipt-header">
        <div className="receipt-brand">
          <img src={brandLogo} alt={storeName} />
          <div>
            <h2>{storeName}</h2>
            <small>{receipt.store?.subtitle || "Clay Figurines · Handmade with Heart"}</small>
          </div>
        </div>
        <div className="receipt-badge-col">
          <span className="receipt-kicker">OFFICIAL RECEIPT · {receiptNumber}</span>
          <strong className="receipt-number">Order #{receipt.number}</strong>
          <span className={`order-status status-${statusKey}`}>{logisticsStatus}</span>
        </div>
      </div>

      <div className="receipt-date-bar">
        <span>Order Date &amp; Time</span>
        <b>{formatOrderDate(receipt.createdAt)}</b>
      </div>

      <div className="receipt-info-grid">
        <div className="receipt-info-box">
          <h3>Customer Details</h3>
          <p className="receipt-strong">{receipt.customerName}</p>
          <p>{receipt.customerEmail}</p>
          <p>{receipt.customerMobile}</p>
        </div>

        <div className="receipt-info-box">
          <h3>Delivery Address</h3>
          <p className="receipt-strong">{fullDeliveryAddress(receipt)}</p>
          {receipt.deliveryInstructions && (
            <p className="receipt-note">
              <b>Instructions:</b> {receipt.deliveryInstructions}
            </p>
          )}
        </div>

        <div className="receipt-info-box receipt-payment-box">
          <h3>Payment</h3>
          <p className="receipt-strong">{receipt.paymentMethod}</p>
          <p>
            <b>Status:</b> {paymentStatusLabel}
          </p>
          {showPaymentRef && (
            <p>
              <b>Reference:</b> {receipt.paymentReference}
            </p>
          )}
        </div>
      </div>

      <div className="receipt-table-wrap">
        <table className="receipt-table">
          <thead>
            <tr>
              <th>Item</th>
              <th className="num">Qty</th>
              <th className="num">Unit Price</th>
              <th className="num">Line Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => {
              const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
              const qty = Number(item.quantity || 1);
              const lineTotal = Number(item.lineTotal ?? unitPrice * qty);
              return (
                <tr key={`${item.orderItemId || item.id}-${index}`}>
                  <td data-label="Item">
                    <span className="receipt-item-name">{item.name}</span>
                    {item.customization && (
                      <small className="receipt-item-custom">
                        Customization: {item.customization}
                      </small>
                    )}
                  </td>
                  <td className="num" data-label="Qty">
                    {qty}
                  </td>
                  <td className="num" data-label="Unit Price">
                    {pesosReceipt(unitPrice)}
                  </td>
                  <td className="num receipt-line-total" data-label="Line Total">
                    {pesosReceipt(lineTotal)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="receipt-totals">
        <div>
          <span>Product price</span>
          <b>{pesosReceipt(receipt.subtotal)}</b>
        </div>
        <div>
          <span>Included VAT ({Math.round(vatRate * 100)}%)</span>
          <b>{pesosReceipt(taxAmount)}</b>
        </div>
        <div>
          <span>Shipping</span>
          <b>{pesosReceipt(receipt.shipping)}</b>
        </div>
        <div>
          <span>Discount</span>
          <b>{pesosReceipt(receipt.discount)}</b>
        </div>
        <div className="receipt-grand-total">
          <span>Customer pays</span>
          <strong>{pesosReceipt(receipt.total)}</strong>
        </div>
        <div>
          <span>Sales excluding VAT</span>
          <b>{pesosReceipt(Math.max(0, vatableAmount - taxAmount))}</b>
        </div>
      </div>

      <p className="receipt-thank-you">
        Thank you for supporting our handmade pieces ♡
      </p>

      <div className="receipt-actions no-print">
        <button
          type="button"
          className="btn primary"
          disabled={downloading}
          onClick={handleDownloadPdf}
        >
          <Icon name="download" size={17} />
          {downloading ? "Generating PDF…" : "Download PDF"}
        </button>
        <button type="button" className="btn secondary" onClick={handlePrint}>
          <Icon name="printer" size={17} />
          Print
        </button>
      </div>
    </section>
  );
}
