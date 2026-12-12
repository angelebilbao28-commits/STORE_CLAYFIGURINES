import SectionHeading from "../components/SectionHeading";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useCatalog } from "../context/CatalogContext";
import { isPreOrderProduct } from "../utils/charmOptions";
import { pesos } from "../utils/format";
import { BULK_DISCOUNT_MIN_ITEMS, calculateBulkDiscount } from "../utils/pricing";

export default function Cart({ onShop, checkout }) {
  const { customer } = useAuth();
  const { cart, cartCount, subtotal, updateQuantity, removeItem } = useCart();
  const { storeSettings } = useCatalog();

  if (!cart.length) {
    return (
      <main className="empty-state cart-empty">
        <span className="empty-pot">♡</span>
        <h1>Your cart is waiting for something handmade ♡</h1>
        <p>Find a little piece that feels made for you.</p>
        <button className="btn primary" onClick={onShop}>
          Start Shopping
        </button>
      </main>
    );
  }

  const totalByProduct = new Map();
  cart.forEach((item) => {
    totalByProduct.set(String(item.id), (totalByProduct.get(String(item.id)) || 0) + Number(item.quantity || 0));
  });

  const stockIssues = cart.filter((item) => {
    const stock = Number(item.stockQuantity ?? 0);
    const totalRequested = totalByProduct.get(String(item.id)) || item.quantity;
    return item.status === "Out of Stock" || stock <= 0 || totalRequested > stock;
  });

  const vatRate = Number(storeSettings?.vatRate ?? 0.12);
  const discount = calculateBulkDiscount(subtotal, cartCount);
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const includedVat = (discountedSubtotal * vatRate) / (1 + vatRate);
  const grandTotal = discountedSubtotal;

  return (
    <main className="cart-page section">
      <SectionHeading
        kicker="YOUR HANDMADE PICKS"
        title="Shopping cart"
        copy={`${cartCount} lovely piece${cartCount === 1 ? "" : "s"} saved for you.`}
      />

      {stockIssues.length > 0 && (
        <p className="inline-notice" style={{ marginBottom: "16px" }}>
          Some items in your cart exceed current stock or are out of stock. Please adjust quantities or remove unavailable items before checkout.
        </p>
      )}

      <div className="cart-layout">
        <div className="cart-list">
          {cart.map((item, index) => {
            const preOrder = isPreOrderProduct(item);
            const availableQty = Math.max(0, Number(item.stockQuantity ?? 0));
            const out = item.status === "Out of Stock" || availableQty <= 0;
            const exceeds = !out && (totalByProduct.get(String(item.id)) || item.quantity) > availableQty;
            return (
              <article className="cart-item" key={`${item.id}-${index}`}>
                <img src={item.image} alt={item.name} />
                <div>
                  <span className="category-label">{item.category}</span>
                  <h3>{item.name}</h3>
                  {item.customization && (
                    <p>
                      <b>Customization:</b> {item.customization}
                    </p>
                  )}
                  <small style={{ display: "block", color: out || exceeds ? "#b42318" : "var(--muted)", marginBottom: "6px" }}>
                    {out
                      ? preOrder
                        ? "0 Pre-Order Slots"
                        : "Out of Stock"
                      : exceeds
                        ? preOrder
                          ? `Only ${availableQty} pre-order slot(s) available`
                          : `Only ${availableQty} unit(s) available`
                        : preOrder
                          ? `${availableQty} pre-order slots`
                          : `${availableQty} available in stock`}
                  </small>
                  <button className="remove" onClick={() => removeItem(index)}>
                    Remove
                  </button>
                </div>
                <div className="cart-qty">
                  <button
                    type="button"
                    onClick={() => updateQuantity(index, -1)}
                  >
                    −
                  </button>
                  <b>{item.quantity}</b>
                  <button
                    type="button"
                    disabled={out || item.quantity >= availableQty}
                    onClick={() => updateQuantity(index, 1)}
                  >
                    +
                  </button>
                </div>
                <strong>{pesos(item.price * item.quantity)}</strong>
              </article>
            );
          })}
        </div>

        <aside className="summary">
          <h2>Order summary</h2>
          <div>
            <span>Subtotal</span>
            <b>{pesos(subtotal)}</b>
          </div>
          <div>
            <span>Included VAT ({Math.round(vatRate * 100)}%)</span>
            <b>{pesos(Math.round(includedVat))}</b>
          </div>
          <div>
            <span>Delivery Fee</span>
            <b>From Free (Select at checkout)</b>
          </div>
          <div>
            <span>20% Bulk Discount (3+ items)</span>
            <b style={discount > 0 ? { color: "#15803d" } : undefined}>
              {discount > 0 ? `−${pesos(discount)}` : "—"}
            </b>
          </div>
          <p>
            {discount > 0
              ? "20% bulk order discount applied!"
              : `Order ${BULK_DISCOUNT_MIN_ITEMS} or more items to get 20% off!`}
          </p>
          <div className="grand-total">
            <span>Grand Total</span>
            <b>{pesos(grandTotal)}</b>
          </div>
          <button
            className="btn primary wide"
            disabled={stockIssues.length > 0}
            onClick={checkout}
          >
            {stockIssues.length > 0 ? "Adjust Cart to Checkout" : "Proceed to Checkout"}
          </button>
          <button className="text-button" onClick={onShop}>
            ← Continue Shopping
          </button>
        </aside>
      </div>
    </main>
  );
}
