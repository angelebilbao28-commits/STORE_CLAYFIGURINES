import { jsPDF } from "jspdf";
import logoUrl from "../assets/minilikha-logo.png";
import { formatOrderDate, fullDeliveryAddress } from "./format";

function loadImageAsDataUrl(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        resolve({
          dataUrl: canvas.toDataURL("image/png"),
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Draws a peso amount using Helvetica "P" with crisp double horizontal bars so the ₱ glyph
// always renders accurately in standard PDF fonts without needing an external font file.
function drawPesoText(doc, amount, x, y, options = {}) {
  const { align = "left", fontSize = 10, color = [61, 39, 48], bold = false } = options;
  const formatted = Number(amount || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const text = `P${formatted}`;

  doc.setFont("helvetica", bold ? "bold" : "normal");
  doc.setFontSize(fontSize);
  doc.setTextColor(...color);

  const totalWidth = doc.getTextWidth(text);
  const startX = align === "right" ? x - totalWidth : x;
  doc.text(text, startX, y);

  // Add the two Philippine Peso bars across the "P"
  const pWidth = doc.getTextWidth("P");
  const barLeft = startX - 0.35;
  const barRight = startX + pWidth + 0.35;
  const lineH = fontSize * 0.352778; // pt -> mm
  doc.setDrawColor(...color);
  doc.setLineWidth(bold ? 0.28 : 0.22);
  doc.line(barLeft, y - lineH * 0.56, barRight, y - lineH * 0.56);
  doc.line(barLeft, y - lineH * 0.38, barRight, y - lineH * 0.38);
}

export async function downloadReceiptPdf(receipt) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  const COLORS = {
    light: [255, 233, 239],
    soft: [255, 201, 215],
    accent: [252, 128, 159],
    ink: [61, 39, 48],
    muted: [123, 96, 106],
    white: [255, 255, 255],
  };

  // Header band
  doc.setFillColor(...COLORS.light);
  doc.roundedRect(margin, 14, contentWidth, 32, 4, 4, "F");
  doc.setDrawColor(...COLORS.soft);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, 14, contentWidth, 32, 4, 4, "S");

  const logoImg = await loadImageAsDataUrl(logoUrl);
  let textStartX = margin + 8;
  if (logoImg) {
    const targetH = 14;
    const targetW = Math.min(34, (logoImg.width / logoImg.height) * targetH);
    doc.addImage(logoImg.dataUrl, "PNG", margin + 7, 23, targetW, targetH);
    textStartX = margin + 7 + targetW + 5;
  }

  const storeName = String(receipt.store?.name || "MINILIKHA");
  const receiptNumber = String(receipt.receiptNumber || `RCP-${receipt.number}`);
  const vatRate = Number(receipt.vatRate ?? 0.12);
  const vatableAmount = Math.max(0, Number(receipt.subtotal || 0) - Number(receipt.discount || 0));
  const taxAmount = Number(
    receipt.taxAmount ?? ((vatableAmount * vatRate) / (1 + vatRate))
  );
  const paymentStatus = String(receipt.paymentStatus || "unverified").replace(/_/g, " ");

  doc.setFont("times", "bold");
  doc.setFontSize(17);
  doc.setTextColor(...COLORS.ink);
  doc.text(storeName, textStartX, 28);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.muted);
  doc.text("CLAY FIGURINES · HANDMADE WITH HEART", textStartX, 34);

  // Right side: Official Receipt label & Order Number
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  doc.setTextColor(...COLORS.accent);
  doc.text(`RECEIPT ${receiptNumber}`, pageWidth - margin - 7, 23, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...COLORS.ink);
  doc.text(`Order #${receipt.number}`, pageWidth - margin - 7, 30, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.muted);
  doc.text(`Status: ${receipt.status}`, pageWidth - margin - 7, 36.5, { align: "right" });

  let y = 55;

  // Order date & Payment summary bar
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.muted);
  doc.text("Order Date & Time:", margin, y);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...COLORS.ink);
  doc.text(formatOrderDate(receipt.createdAt), margin + 33, y);

  y += 8;
  doc.setDrawColor(...COLORS.soft);
  doc.setLineWidth(0.35);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // Two-column info: Customer Details & Delivery / Payment
  const colGap = 10;
  const colWidth = (contentWidth - colGap) / 2;
  const rightColX = margin + colWidth + colGap;

  let leftY = y;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.accent);
  doc.text("CUSTOMER INFORMATION", margin, leftY);
  leftY += 5.5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.ink);
  doc.text(receipt.customerName || "—", margin, leftY);
  leftY += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.muted);
  doc.text(receipt.customerEmail || "—", margin, leftY);
  leftY += 5;
  doc.text(receipt.customerMobile || "—", margin, leftY);
  leftY += 7;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.accent);
  doc.text("PAYMENT DETAILS", margin, leftY);
  leftY += 5.5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.ink);
  doc.text(`${receipt.paymentMethod || "—"} (${paymentStatus})`, margin, leftY);
  leftY += 5;

  if (receipt.paymentMethod !== "Cash on Delivery" && receipt.paymentReference) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.muted);
    const refLines = doc.splitTextToSize(`Ref: ${receipt.paymentReference}`, colWidth);
    doc.text(refLines, margin, leftY);
    leftY += refLines.length * 4.5;
  }

  let rightY = y;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.accent);
  doc.text("DELIVERY ADDRESS", rightColX, rightY);
  rightY += 5.5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.ink);
  const addressLines = doc.splitTextToSize(fullDeliveryAddress(receipt) || "—", colWidth);
  doc.text(addressLines, rightColX, rightY);
  rightY += addressLines.length * 4.8 + 2;

  if (receipt.deliveryInstructions) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.muted);
    doc.text("Delivery Instructions:", rightColX, rightY);
    rightY += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const instrLines = doc.splitTextToSize(receipt.deliveryInstructions, colWidth);
    doc.text(instrLines, rightColX, rightY);
    rightY += instrLines.length * 4.5;
  }

  y = Math.max(leftY, rightY) + 8;

  // Items Table Header
  const drawTableHeader = (startY) => {
    doc.setFillColor(...COLORS.light);
    doc.roundedRect(margin, startY, contentWidth, 9, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.ink);
    doc.text("ITEM", margin + 4, startY + 6);
    doc.text("QTY", margin + contentWidth - 62, startY + 6, { align: "center" });
    doc.text("UNIT PRICE", margin + contentWidth - 34, startY + 6, { align: "right" });
    doc.text("LINE TOTAL", margin + contentWidth - 4, startY + 6, { align: "right" });
    return startY + 14;
  };

  y = drawTableHeader(y);

  const items = Array.isArray(receipt.items) ? receipt.items : [];
  for (const item of items) {
    const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
    const qty = Number(item.quantity || 1);
    const lineTotal = Number(item.lineTotal ?? unitPrice * qty);

    const nameLines = doc.splitTextToSize(String(item.name || ""), contentWidth - 80);
    const customLines = item.customization
      ? doc.splitTextToSize(`Customization: ${item.customization}`, contentWidth - 80)
      : [];
    const rowHeight = Math.max(9, nameLines.length * 4.8 + customLines.length * 4.2 + 4);

    if (y + rowHeight > pageHeight - 48) {
      doc.addPage();
      y = drawTableHeader(20);
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.ink);
    doc.text(nameLines, margin + 4, y);

    if (customLines.length > 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.3);
      doc.setTextColor(...COLORS.muted);
      doc.text(customLines, margin + 4, y + nameLines.length * 4.8);
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.ink);
    doc.text(String(qty), margin + contentWidth - 62, y, { align: "center" });

    drawPesoText(doc, unitPrice, margin + contentWidth - 34, y, {
      align: "right",
      fontSize: 9.5,
      color: COLORS.muted,
    });

    drawPesoText(doc, lineTotal, margin + contentWidth - 4, y, {
      align: "right",
      fontSize: 9.5,
      color: COLORS.ink,
      bold: true,
    });

    y += rowHeight;
    doc.setDrawColor(...COLORS.soft);
    doc.setLineWidth(0.25);
    doc.line(margin, y - 2.5, pageWidth - margin, y - 2.5);
  }

  // Totals box
  if (y + 42 > pageHeight - 20) {
    doc.addPage();
    y = 24;
  }

  y += 4;
  const totalsBoxWidth = 78;
  const totalsX = pageWidth - margin - totalsBoxWidth;

  const drawTotalRow = (label, value, rowY, isGrand = false) => {
    doc.setFont("helvetica", isGrand ? "bold" : "normal");
    doc.setFontSize(isGrand ? 11.5 : 9.5);
    doc.setTextColor(...(isGrand ? COLORS.ink : COLORS.muted));
    doc.text(label, totalsX + 4, rowY);
    drawPesoText(doc, value, pageWidth - margin - 4, rowY, {
      align: "right",
      fontSize: isGrand ? 11.5 : 9.5,
      color: isGrand ? COLORS.ink : COLORS.ink,
      bold: isGrand,
    });
  };

  const salesExcludingVat = Math.max(0, vatableAmount - taxAmount);

  drawTotalRow("Product price", receipt.subtotal, y);
  y += 6.5;
  drawTotalRow(`Included VAT (${Math.round(vatRate * 100)}%)`, taxAmount, y);
  y += 6.5;
  drawTotalRow("Shipping", receipt.shipping, y);
  y += 6.5;
  drawTotalRow("Discount", receipt.discount, y);
  y += 4.5;

  doc.setFillColor(...COLORS.light);
  doc.roundedRect(totalsX, y, totalsBoxWidth, 11, 2.5, 2.5, "F");
  doc.setDrawColor(...COLORS.accent);
  doc.setLineWidth(0.35);
  doc.roundedRect(totalsX, y, totalsBoxWidth, 11, 2.5, 2.5, "S");
  drawTotalRow("Customer pays", receipt.total, y + 7.2, true);
  y += 15;
  drawTotalRow("Sales excluding VAT", salesExcludingVat, y);

  // Thank you footer
  const footerY = Math.min(pageHeight - 18, Math.max(y + 24, pageHeight - 26));
  doc.setDrawColor(...COLORS.soft);
  doc.setLineWidth(0.3);
  doc.line(margin, footerY - 7, pageWidth - margin, footerY - 7);

  doc.setFont("times", "italic");
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.accent);
  doc.text("Thank you for supporting our handmade pieces.", pageWidth / 2, footerY, {
    align: "center",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.muted);
  doc.text("MINILIKHA · Clay Figurines · Handmade with Heart", pageWidth / 2, footerY + 5.5, {
    align: "center",
  });

  doc.save(`MINILIKHA-Receipt-${receipt.number}.pdf`);
}
