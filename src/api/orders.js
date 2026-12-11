import { apiRequest } from "./client";

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the selected image file."));
    reader.readAsDataURL(file);
  });
}

export async function createOrder(orderPayload) {
  const data = await apiRequest("/api/orders", {
    method: "POST",
    body: orderPayload,
  });
  return data?.order;
}

export async function fetchOrders() {
  const data = await apiRequest("/api/orders");
  return data?.orders || [];
}

export async function fetchOrderByNumber(orderNumber) {
  const cleaned = encodeURIComponent(String(orderNumber || "").replace(/^#/, ""));
  const data = await apiRequest(`/api/orders/${cleaned}`);
  return data?.order;
}

export async function cancelOrder(orderNumber, reason = "") {
  const cleaned = encodeURIComponent(String(orderNumber || "").replace(/^#/, ""));
  return apiRequest(`/api/orders/${cleaned}/cancel`, {
    method: "POST",
    body: reason ? { reason } : {},
  });
}

export async function fetchOrderReceipt(orderNumber) {
  const cleaned = encodeURIComponent(String(orderNumber || "").replace(/^#/, ""));
  const data = await apiRequest(`/api/orders/${cleaned}/receipt`);
  return data?.receipt;
}

export async function fetchOrderPaymentProof(orderNumber) {
  const cleaned = encodeURIComponent(String(orderNumber || "").replace(/^#/, ""));
  return apiRequest(`/api/orders/${cleaned}/payment-proof`);
}

export async function uploadOrderPaymentProof(orderNumber, { file, paymentReference }) {
  const cleaned = encodeURIComponent(String(orderNumber || "").replace(/^#/, ""));
  const dataBase64 = await fileToBase64(file);
  return apiRequest(`/api/orders/${cleaned}/payment-proof`, {
    method: "POST",
    body: {
      fileName: file.name,
      contentType: file.type,
      dataBase64,
      paymentReference: paymentReference || undefined,
    },
  });
}
