import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  CHARM_COLORS,
  FLOWER_TYPES,
  INITIAL_LETTERS,
  getCharmVariantType,
  isPreOrderProduct,
} from "../utils/charmOptions";
import { pesos } from "../utils/format";

const EMPTY_CUSTOM_FIELDS = {
  choiceText: "",
  name: "",
  hair: "",
  outfit: "",
  colors: "",
  pose: "",
  accessories: "",
  referenceFile: "",
  notes: "",
};

export default function ProductDetail({ product, addToCart, goCart }) {
  const { customer } = useAuth();
  const [qty, setQty] = useState(1);
  const [fields, setFields] = useState(EMPTY_CUSTOM_FIELDS);
  const [selectedInitial, setSelectedInitial] = useState("A");
  const [selectedFlower, setSelectedFlower] = useState(FLOWER_TYPES[0]);
  const [selectedColor, setSelectedColor] = useState(CHARM_COLORS[0]);

  useEffect(() => {
    setQty(1);
    setFields(EMPTY_CUSTOM_FIELDS);
    setSelectedInitial("A");
    setSelectedFlower(FLOWER_TYPES[0]);
    setSelectedColor(CHARM_COLORS[0]);
  }, [product?.id]);

  if (!product) return null;

  const charmVariant = getCharmVariantType(product.name);
  const preOrder = isPreOrderProduct(product);
  const isCustom = product.status === "Custom Order Only";
  const outOfStock = product.status === "Out of Stock";
  const maxQty =
    Number(product.stockQuantity) > 0
      ? Math.min(99, Number(product.stockQuantity))
      : 99;

  const updateField = (key, value) => {
    setFields((current) => ({ ...current, [key]: value }));
  };

  const buildCustomizationSummary = () => {
    if (charmVariant === "initial") {
      return `Initial: ${selectedInitial} · Color: ${selectedColor}`;
    }
    if (charmVariant === "flower") {
      return `Flower: ${selectedFlower} · Color: ${selectedColor}`;
    }
    if (!isCustom) return undefined;
    if (product.choice) {
      return fields.choiceText.trim() || product.choice;
    }

    const details = [];
    if (fields.name.trim()) details.push(`Name: ${fields.name.trim()}`);
    if (fields.hair.trim()) details.push(`Hair: ${fields.hair.trim()}`);
    if (fields.outfit.trim()) details.push(`Outfit: ${fields.outfit.trim()}`);
    if (fields.colors.trim()) details.push(`Colors: ${fields.colors.trim()}`);
    if (fields.pose.trim()) details.push(`Pose: ${fields.pose.trim()}`);
    if (fields.accessories.trim()) {
      details.push(`Accessories: ${fields.accessories.trim()}`);
    }
    if (fields.referenceFile) {
      details.push(`Reference Photo: ${fields.referenceFile}`);
    }
    if (fields.notes.trim()) details.push(`Notes: ${fields.notes.trim()}`);

    return details.join(" · ") || "Personalized details";
  };

  const handleAdd = () => {
    if (outOfStock) return;
    addToCart(product, buildCustomizationSummary(), qty);
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    addToCart(product, buildCustomizationSummary(), qty);
    goCart();
  };

  return (
    <main className="detail-page section">
      <div className="breadcrumbs">
        Home / Shop / {product.category} / <b>{product.name}</b>
      </div>

      <div className="detail-grid">
        <div className="gallery">
          <div className="main-image">
            <img src={product.image} alt={product.name} />
          </div>
          <div className="gallery-note">
            Handmade in small batches · each piece is uniquely yours
          </div>
        </div>

        <div className="detail-info">
          <span className="category-label">{product.category}</span>
          <h1>{product.name}</h1>
          <div className="rating">
            <span>★★★★★</span> 4.9 · 28 handmade homes
          </div>
          <strong className="detail-price">{pesos(product.price)}</strong>
          <span
            className={
              product.status === "In Stock"
                ? "stock status"
                : outOfStock
                  ? "out-of-stock status"
                  : "custom-badge status"
            }
          >
            {preOrder
              ? outOfStock
                ? "0 Pre-Order Slots"
                : `${product.stockQuantity} Pre-Order Slots`
              : outOfStock
                ? "Out of Stock"
                : `${product.stockQuantity} left`}
          </span>
          <p className="detail-description">{product.description}</p>

          {charmVariant === "initial" && (
            <div className="detail-custom">
              <h3>CHOOSE YOUR INITIAL &amp; COLOR</h3>
              <div className="form-grid">
                <label>
                  Initial (A–Z)
                  <select
                    value={selectedInitial}
                    onChange={(e) => setSelectedInitial(e.target.value)}
                  >
                    {INITIAL_LETTERS.map((letter) => (
                      <option key={letter} value={letter}>
                        {letter}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Color
                  <select
                    value={selectedColor}
                    onChange={(e) => setSelectedColor(e.target.value)}
                  >
                    {CHARM_COLORS.map((color) => (
                      <option key={color} value={color}>
                        {color}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          )}

          {charmVariant === "flower" && (
            <div className="detail-custom">
              <h3>CHOOSE YOUR FLOWER &amp; COLOR</h3>
              <div className="form-grid">
                <label>
                  Flower Type
                  <select
                    value={selectedFlower}
                    onChange={(e) => setSelectedFlower(e.target.value)}
                  >
                    {FLOWER_TYPES.map((flower) => (
                      <option key={flower} value={flower}>
                        {flower}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Color
                  <select
                    value={selectedColor}
                    onChange={(e) => setSelectedColor(e.target.value)}
                  >
                    {CHARM_COLORS.map((color) => (
                      <option key={color} value={color}>
                        {color}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          )}

          {isCustom && (
            <div className="detail-custom">
              <h3>CUSTOMIZE YOUR FIGURINE</h3>
              {product.choice ? (
                <label>
                  Choice Text
                  <input
                    value={fields.choiceText}
                    onChange={(e) => updateField("choiceText", e.target.value)}
                    placeholder={product.choice}
                  />
                </label>
              ) : (
                <>
                  <div className="form-grid">
                    <label>
                      Name
                      <input
                        value={fields.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        placeholder="Enter name"
                      />
                    </label>
                    <label>
                      Hair
                      <input
                        value={fields.hair}
                        onChange={(e) => updateField("hair", e.target.value)}
                        placeholder="Choose / describe"
                      />
                    </label>
                    <label>
                      Outfit
                      <input
                        value={fields.outfit}
                        onChange={(e) => updateField("outfit", e.target.value)}
                        placeholder="Describe outfit"
                      />
                    </label>
                    <label>
                      Colors
                      <input
                        value={fields.colors}
                        onChange={(e) => updateField("colors", e.target.value)}
                        placeholder="Preferred colors"
                      />
                    </label>
                    <label>
                      Pose
                      <input
                        value={fields.pose}
                        onChange={(e) => updateField("pose", e.target.value)}
                        placeholder="Preferred pose"
                      />
                    </label>
                    <label>
                      Accessories
                      <input
                        value={fields.accessories}
                        onChange={(e) =>
                          updateField("accessories", e.target.value)
                        }
                        placeholder="Enter accessories"
                      />
                    </label>
                  </div>
                  <label>
                    Reference Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        updateField(
                          "referenceFile",
                          e.target.files?.[0]?.name || ""
                        )
                      }
                    />
                  </label>
                  <label>
                    Additional Instructions
                    <textarea
                      value={fields.notes}
                      onChange={(e) => updateField("notes", e.target.value)}
                      placeholder="Enter special requests"
                    />
                  </label>
                </>
              )}
              <small>
                Personalized items are handmade based on the details and
                reference photos you provide.
              </small>
            </div>
          )}

          <div className="quantity-row">
            <span>Quantity</span>
            <div>
              <button
                type="button"
                onClick={() => setQty(Math.max(1, qty - 1))}
              >
                −
              </button>
              <b>{qty}</b>
              <button
                type="button"
                onClick={() => setQty(Math.min(maxQty, qty + 1))}
              >
                +
              </button>
              {Number(product.stockQuantity) > 0 && (
                <small style={{ marginLeft: "10px", color: "var(--muted)" }}>
                  {preOrder
                    ? `${product.stockQuantity} pre-order slots`
                    : `${product.stockQuantity} left`}
                </small>
              )}
            </div>
          </div>

          <div className="detail-actions" style={{ alignItems: "center", flexWrap: "wrap" }}>
            <button
              className="btn primary"
              disabled={outOfStock}
              onClick={handleAdd}
            >
              {outOfStock
                ? preOrder
                  ? "No Pre-Order Slots"
                  : "Out of Stock"
                : isCustom
                  ? "Customize & Add to Cart"
                  : "Add to Cart"}
            </button>
            <button
              className="btn secondary"
              disabled={outOfStock}
              onClick={handleBuyNow}
            >
              Buy Now
            </button>
            {customer && (
              <div
                className="customer-ordering-pill"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "6px 12px",
                  borderRadius: "999px",
                  border: "1px solid var(--border, #f5cfdd)",
                  background: "#fff8fb",
                }}
              >
                {customer.avatarUrl ? (
                  <img
                    src={customer.avatarUrl}
                    alt={customer.fullName || "Customer"}
                    referrerPolicy="no-referrer"
                    style={{ width: "28px", height: "28px", borderRadius: "50%", objectFit: "cover" }}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    style={{
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      display: "grid",
                      placeItems: "center",
                      background: "#ffd8e6",
                      color: "#a83361",
                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    {(customer.fullName || customer.email || "C").charAt(0).toUpperCase()}
                  </span>
                )}
                <span style={{ fontSize: "12px", fontWeight: 600 }}>
                  {customer.fullName || customer.email}
                </span>
              </div>
            )}
          </div>

          <div className="detail-perks">
            <span>Carefully wrapped</span>
            <span>Made by hand</span>
            <span>Secure checkout</span>
          </div>
        </div>
      </div>

      <div className="info-tabs">
        <details open>
          <summary>Product Details</summary>
          <p>
            Each piece is individually sculpted and finished by hand, so tiny
            variations are part of its charm.
          </p>
        </details>
        <details>
          <summary>Customization</summary>
          <p>
            Custom orders are created from your submitted choices and reference
            photos.
          </p>
        </details>
        <details>
          <summary>Care Instructions</summary>
          <p>
            Keep dry, wipe gently, and avoid prolonged direct sunlight or heat.
          </p>
        </details>
        <details>
          <summary>Customer Reviews</summary>
          <p>
            “Even sweeter in person. You can feel the care in every detail.” —
            Mara S.
          </p>
        </details>
      </div>
    </main>
  );
}
