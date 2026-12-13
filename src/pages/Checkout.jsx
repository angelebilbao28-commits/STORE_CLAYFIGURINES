import { useEffect, useState } from "react";
import Icon from "../components/Icon";
import PhilippineAddressFields from "../components/PhilippineAddressFields";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useCatalog } from "../context/CatalogContext";
import { fullDeliveryAddress, pesos } from "../utils/format";
import { calculateBulkDiscount, calculateShippingFee, SHIPPING_OPTIONS } from "../utils/pricing";

const PAYMENT_METHODS = ["GCash", "Cash on Delivery"];

export default function Checkout({
  step,
  setStep,
  complete,
  goAuth,
  onShop,
}) {
  const { customer } = useAuth();
  const { cart, subtotal } = useCart();
  const { storeSettings } = useCatalog();
  const labels = ["Information", "Delivery", "Payment", "Review"];

  const [details, setDetails] = useState({
    customerName: customer?.fullName || "",
    customerEmail: customer?.email || "",
    customerMobile: customer?.mobile || "",
    province: customer?.savedAddress?.province || "",
    provinceCode: customer?.savedAddress?.provinceCode || "",
    city: customer?.savedAddress?.city || "",
    cityCode: customer?.savedAddress?.cityCode || "",
    barangay: customer?.savedAddress?.barangay || "",
    houseLotNumber: customer?.savedAddress?.houseLotNumber || "",
    street: customer?.savedAddress?.street || "",
    deliveryAddress: customer?.savedAddress?.deliveryAddress || "",
    postalCode: customer?.savedAddress?.postalCode || "",
    deliveryInstructions: customer?.savedAddress?.deliveryInstructions || "",
    shippingOption: "SPX Express",
    paymentMethod:
      customer?.paymentPreference === "Cash on Delivery" ? "Cash on Delivery" : "GCash",
    paymentReference: "",
    proofFile: null,
  });
  const [proofPreview, setProofPreview] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
  const [placing, setPlacing] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  useEffect(() => {
    if (!customer) return;
    setDetails((current) => ({
      ...current,
      customerName: current.customerName || customer.fullName || "",
      customerEmail: current.customerEmail || customer.email || "",
      customerMobile: current.customerMobile || customer.mobile || "",
      province: current.province || customer.savedAddress?.province || "",
      provinceCode: current.provinceCode || customer.savedAddress?.provinceCode || "",
      city: current.city || customer.savedAddress?.city || "",
      cityCode: current.cityCode || customer.savedAddress?.cityCode || "",
      barangay: current.barangay || customer.savedAddress?.barangay || "",
      houseLotNumber: current.houseLotNumber || customer.savedAddress?.houseLotNumber || "",
      street: current.street || customer.savedAddress?.street || "",
      deliveryAddress: current.deliveryAddress || customer.savedAddress?.deliveryAddress || "",
      postalCode: current.postalCode || customer.savedAddress?.postalCode || "",
      deliveryInstructions:
        current.deliveryInstructions || customer.savedAddress?.deliveryInstructions || "",
      paymentMethod:
        current.paymentMethod ||
        (customer.paymentPreference === "Cash on Delivery" ? "Cash on Delivery" : "GCash"),
    }));
  }, [customer]);

  const update = (field, value) => {
    setCheckoutError("");
    setDetails((current) => {
      const next = { ...current, [field]: value };
      if (field === "paymentMethod" && value === "Cash on Delivery") {
        next.paymentReference = "";
        next.proofFile = null;
        setProofPreview("");
      }
      return next;
    });
  };

  const handleAddressChange = (addr) => {
    setCheckoutError("");
    setDetails((current) => ({
      ...current,
      province: addr.province || "",
      provinceCode: addr.provinceCode || "",
      city: addr.city || "",
      cityCode: addr.cityCode || "",
      barangay: addr.barangay || "",
      houseLotNumber: addr.houseLotNumber || "",
      street: addr.street || "",
      deliveryAddress:
        addr.deliveryAddress ||
        [addr.houseLotNumber, addr.street].filter(Boolean).join(", "),
      postalCode: addr.postalCode || "",
      deliveryInstructions: addr.deliveryInstructions || "",
    }));
  };

  const handleProofFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      update("proofFile", null);
      setProofPreview("");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setCheckoutError("Payment proof must be a PNG, JPEG, or WebP image.");
      return;
    }
    setCheckoutError("");
    update("proofFile", file);
    setProofPreview(URL.createObjectURL(file));
  };

  const next = async (event) => {
    event?.preventDefault();
    setCheckoutError("");

    if (step === 1) {
      if (
        !details.province ||
        !details.city ||
        !details.barangay ||
        !details.street ||
        !details.postalCode
      ) {
        setCheckoutError(
          "Please select Province, City/Municipality, Barangay, and complete Street and Postal Code."
        );
        return;
      }
    }

    if (step === 2 && details.paymentMethod === "GCash" && !details.paymentReference.trim()) {
      setCheckoutError("Please enter your GCash payment reference number.");
      return;
    }

    if (step < 3) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (!cart.length) {
      setCheckoutError("Your cart is empty. Add an item before placing an order.");
      return;
    }
    if (placing) return;

    setPlacing(true);
    try {
      await complete({ ...details, idempotencyKey });
      setIdempotencyKey(
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`
      );
    } catch (error) {
      setCheckoutError(
        error instanceof Error ? error.message : "Unable to place your order."
      );
      setPlacing(false);
    }
  };

  if (step === -1 || !customer) {
    return (
      <main className="checkout-choice section">
        <span className="eyebrow">BEFORE YOU CHECK OUT</span>
        <h1>How would you like to continue?</h1>
        <p>
          Sign in to access your saved details and orders, or create an account
          before continuing to checkout.
        </p>
        <div className="checkout-choice-grid">
          <button onClick={() => goAuth(false)}>
            <Icon name="user" size={28} />
            <span>
              <b>Sign In</b>
              <small>
                Welcome back. Access your saved details and orders.
              </small>
            </span>
            <Icon name="arrow" />
          </button>
          <button onClick={() => goAuth(true)}>
            <span className="choice-plus">+</span>
            <span>
              <b>Create New Account</b>
              <small>
                Save your details and keep track of every handmade order.
              </small>
            </span>
            <Icon name="arrow" />
          </button>
        </div>
        <small className="choice-note">
          An account is required to place, manage, and track your handmade
          order.
        </small>
      </main>
    );
  }

  if (!cart.length) {
    return (
      <main className="empty-state cart-empty">
        <span className="empty-pot">♡</span>
        <h1>Your cart is empty</h1>
        <p>Add handmade pieces to your cart before checking out.</p>
        <button className="btn primary" onClick={onShop}>
          Explore the Shop
        </button>
      </main>
    );
  }

  const totalItems = cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const vatRate = Number(storeSettings?.vatRate ?? 0.12);
  const discount = calculateBulkDiscount(subtotal, totalItems);
  const { fee: shippingFee, option: selectedShippingLabel } = calculateShippingFee({
    shippingOption: details.shippingOption,
  });
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const includedVat = (discountedSubtotal * vatRate) / (1 + vatRate);
  const finalTotal = discountedSubtotal + shippingFee;
  const gcashName = storeSettings?.gcashAccountName || storeSettings?.organizationName || "MiniLikha Clay Figurines";
  const gcashNumber = storeSettings?.gcashNumber || "Provided at GCash transfer";
  const gcashQrUrl = storeSettings?.gcashQrUrl || null;

  return (
    <main className="checkout-page section">
      <div className="checkout-head">
        <span className="eyebrow">SECURE CHECKOUT</span>
        <h1>Almost yours.</h1>
        <p>Cart → Information → Delivery → Payment → Review → Complete</p>
      </div>

      <div className="checkout-progress">
        {labels.map((label, i) => (
          <button
            key={label}
            type="button"
            className={i <= step ? "done" : ""}
            onClick={() => i < step && setStep(i)}
          >
            <span>{i < step ? "✓" : i + 1}</span>
            {label}
          </button>
        ))}
      </div>

      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={next}>
          {step === 0 && (
            <>
              <h2>Customer Information</h2>
              <p>
                Signed in as {customer?.email}. Confirm where we should send
                your order updates.
              </p>
              <label>
                Full Name
                <input
                  required
                  value={details.customerName}
                  onChange={(e) => update("customerName", e.target.value)}
                  placeholder="Your full name"
                />
              </label>
              <div className="form-grid">
                <label>
                  Email
                  <input
                    required
                    type="email"
                    value={details.customerEmail}
                    onChange={(e) => update("customerEmail", e.target.value)}
                    placeholder="you@example.com"
                  />
                </label>
                <label>
                  Mobile Number
                  <input
                    required
                    value={details.customerMobile}
                    onChange={(e) => update("customerMobile", e.target.value)}
                    placeholder="+63 900 000 0000"
                  />
                </label>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2>Philippine Delivery Address</h2>
              <p>Select your province, city/municipality, and barangay from PSGC.</p>
              <PhilippineAddressFields
                value={details}
                onChange={handleAddressChange}
                required
                showInstructions
              />

              <div style={{ marginTop: "20px" }}>
                <h3 style={{ marginBottom: "10px", fontSize: "1rem" }}>Shipping option</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {SHIPPING_OPTIONS.map((opt) => {
                    const selected = details.shippingOption === opt.label;
                    return (
                      <label
                        key={opt.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                          padding: "12px 16px",
                          borderRadius: "14px",
                          border: selected
                            ? "1.5px solid var(--accent, #e02f76)"
                            : "1px solid var(--border, #f4afca)",
                          background: selected ? "#fff0f6" : "#fff",
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="radio"
                          name="shippingOption"
                          value={opt.label}
                          checked={selected}
                          onChange={() => update("shippingOption", opt.label)}
                          style={{ accentColor: "var(--accent, #e02f76)", width: "18px", height: "18px" }}
                        />
                        <div>
                          <b style={{ display: "block", fontSize: "0.95rem" }}>{opt.label}</b>
                          <small style={{ color: "var(--muted)" }}>
                            {opt.eta} · {opt.description}
                          </small>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2>Payment Method</h2>
              <p>Choose between GCash (highlighted) or Cash on Delivery.</p>
              <div className="payment-grid">
                {PAYMENT_METHODS.map((method) => (
                  <button
                    type="button"
                    className={
                      details.paymentMethod === method ? "selected" : ""
                    }
                    style={
                      method === "GCash"
                        ? {
                            borderColor: "var(--accent, #fc6d9f)",
                            background: details.paymentMethod === "GCash" ? "#fff0f6" : "#fff8fb",
                            fontWeight: 700,
                          }
                        : undefined
                    }
                    onClick={() => update("paymentMethod", method)}
                    key={method}
                  >
                    <span />
                    {method === "GCash" ? "GCash (Recommended · Instant Online Pay)" : "Cash on Delivery (COD)"}
                  </button>
                ))}
              </div>

              {details.paymentMethod === "GCash" ? (
                <>
                  <div
                    className="payment-instructions-box"
                    style={{
                      border: "2px solid var(--accent, #fc6d9f)",
                      background: "#fff5f9",
                      borderRadius: "12px",
                      padding: "16px",
                    }}
                  >
                    <b>GCash Account Details</b>
                    <p style={{ margin: "6px 0" }}>
                      Account Name: <b>{gcashName}</b>
                      <br />
                      GCash Number: <b>{gcashNumber}</b>
                      <br />
                      Amount to Send: <b>{pesos(finalTotal)}</b>
                    </p>
                    {gcashQrUrl ? (
                      <div style={{ marginTop: "10px", textAlign: "center" }}>
                        <img
                          src={gcashQrUrl}
                          alt="Official MiniLikha GCash QR"
                          style={{
                            maxWidth: "220px",
                            maxHeight: "220px",
                            borderRadius: "10px",
                            border: "1px solid var(--border, #f5cfdd)",
                            margin: "0 auto",
                          }}
                        />
                        <small style={{ display: "block", marginTop: "6px", color: "var(--muted)" }}>
                          Scan this QR in your GCash app, then enter your Reference Number below.
                        </small>
                      </div>
                    ) : (
                      <small style={{ display: "block", marginTop: "6px", color: "var(--muted)" }}>
                        GCash QR image has not been uploaded yet by the store administrator. Send via GCash Number above and enter your reference number.
                      </small>
                    )}
                  </div>

                  <div className="payment-details">
                    <label>
                      Amount
                      <input value={pesos(finalTotal)} readOnly />
                    </label>
                    <label>
                      Payment Method
                      <input value="GCash" readOnly />
                    </label>
                    <label>
                      GCash Reference Number *
                      <input
                        required
                        value={details.paymentReference}
                        onChange={(e) =>
                          update("paymentReference", e.target.value)
                        }
                        placeholder="Enter GCash reference number"
                      />
                    </label>
                    <label>
                      Proof of Payment Screenshot (PNG/JPG/WebP)
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleProofFileChange}
                      />
                    </label>
                    {proofPreview && (
                      <div className="proof-preview-row">
                        <img src={proofPreview} alt="Proof preview" className="proof-thumb" />
                        <div>
                          <b>{details.proofFile?.name}</b>
                          <small>Status will remain Pending Verification until reviewed by our Manager.</small>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="payment-instructions-box">
                  <b>Cash on Delivery (COD)</b>
                  <p>
                    Payment is collected in cash upon delivery. Please prepare the exact amount (
                    <strong>{pesos(finalTotal)}</strong>) when our courier arrives.
                  </p>
                </div>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <h2>Order Review</h2>
              <p>One last look before we begin making your order.</p>
              <div className="review-list">
                {cart.map((item, index) => (
                  <div key={`${item.id}-${index}`}>
                    <img src={item.image} alt={item.name} />
                    <span>
                      <b>{item.name}</b>
                      <small>
                        Qty {item.quantity}
                        {item.customization && ` · ${item.customization}`}
                      </small>
                    </span>
                    <strong>{pesos(item.price * item.quantity)}</strong>
                  </div>
                ))}
              </div>
              <div className="review-details">
                <p>
                  <b>Customer</b>
                  {details.customerName}
                  <br />
                  {details.customerEmail} · {details.customerMobile}
                </p>
                <p>
                  <b>Delivery</b>
                  {fullDeliveryAddress(details)}
                  <br />
                  Courier: {selectedShippingLabel} ({shippingFee > 0 ? pesos(shippingFee) : "Free"})
                  {details.deliveryInstructions && (
                    <>
                      <br />
                      Note: {details.deliveryInstructions}
                    </>
                  )}
                </p>
                <p>
                  <b>Payment</b>
                  {details.paymentMethod}
                  {details.paymentMethod === "GCash" &&
                    details.paymentReference && (
                      <>
                        <br />
                        Ref: {details.paymentReference}
                      </>
                    )}
                  {details.proofFile && (
                    <>
                      <br />
                      Proof attached: {details.proofFile.name} (Pending Verification)
                    </>
                  )}
                </p>
              </div>
            </>
          )}

          {checkoutError && <p className="inline-notice">{checkoutError}</p>}

          <div className="checkout-nav">
            {step > 0 && (
              <button
                type="button"
                className="btn secondary"
                onClick={() => setStep(step - 1)}
              >
                Back
              </button>
            )}
            <button className="btn primary" disabled={placing}>
              {placing
                ? "Placing Order…"
                : step === 3
                  ? "Place Order"
                  : `Continue to ${labels[step + 1] || "Review"}`}{" "}
              <Icon name="arrow" size={18} />
            </button>
          </div>
        </form>

        <aside className="summary checkout-summary">
          <h2>Your order</h2>
          {cart.map((item, index) => (
            <div key={`${item.id}-${index}`}>
              <span>
                {item.name} × {item.quantity}
              </span>
              <b>{pesos(item.price * item.quantity)}</b>
            </div>
          ))}
          <div>
            <span>Product price</span>
            <b>{pesos(subtotal)}</b>
          </div>
          <div>
            <span>Included VAT ({Math.round(vatRate * 100)}%)</span>
            <b>{pesos(includedVat)}</b>
          </div>
          {discount > 0 && (
            <div>
              <span>20% Bulk Discount (3+ items)</span>
              <b style={{ color: "#15803d" }}>−{pesos(discount)}</b>
            </div>
          )}
          <div>
            <span>Delivery Fee ({selectedShippingLabel})</span>
            <b>{shippingFee > 0 ? pesos(shippingFee) : "Free"}</b>
          </div>
          <div className="grand-total">
            <span>Customer pays</span>
            <b>{pesos(finalTotal)}</b>
          </div>
          <div>
            <span>Sales excluding VAT</span>
            <b>{pesos(Math.max(0, discountedSubtotal - includedVat))}</b>
          </div>
          <small>Secure checkout · Made by hand · Wrapped with care</small>
        </aside>
      </div>
    </main>
  );
}
