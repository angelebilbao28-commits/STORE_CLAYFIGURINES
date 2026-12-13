import { useState } from "react";
import {
  CHARM_COLORS,
  FLOWER_TYPES,
  INITIAL_LETTERS,
  getCharmVariantType,
  isPreOrderProduct,
} from "../utils/charmOptions";
import { pesos } from "../utils/format";

export default function ProductCard({ product, onOpen, addToCart }) {
  const [choiceText, setChoiceText] = useState("");
  const [referenceFile, setReferenceFile] = useState("");
  const [selectedInitial, setSelectedInitial] = useState("A");
  const [selectedFlower, setSelectedFlower] = useState(FLOWER_TYPES[0]);
  const [selectedColor, setSelectedColor] = useState(CHARM_COLORS[0]);
  const charmVariant = getCharmVariantType(product.name);
  const preOrder = isPreOrderProduct(product);
  const custom = product.status === "Custom Order Only";
  const outOfStock = product.status === "Out of Stock";

  const handleAdd = () => {
    if (!addToCart || outOfStock) return;
    if (charmVariant === "initial") {
      addToCart(product, `Initial: ${selectedInitial} · Color: ${selectedColor}`);
      return;
    }
    if (charmVariant === "flower") {
      addToCart(product, `Flower: ${selectedFlower} · Color: ${selectedColor}`);
      return;
    }
    if (!custom) {
      addToCart(product);
      return;
    }

    const parts = [];
    if (choiceText.trim()) parts.push(choiceText.trim());
    if (referenceFile) parts.push(`Reference photo: ${referenceFile}`);
    const customizationNote =
      parts.join(" · ") || product.choice || "Personalized details";

    addToCart(product, customizationNote);
    setChoiceText("");
    setReferenceFile("");
  };

  return (
    <article className="product-card">
      <button className="product-image" onClick={() => onOpen(product)}>
        <img src={product.image} alt={product.name} />
        {product.status === "Low Stock" && (
          <span className="image-badge">Only a few left</span>
        )}
      </button>
      <div className="product-body">
        <span className="category-label">{product.category}</span>
        <button className="product-name" onClick={() => onOpen(product)}>
          {product.name}
        </button>
        <p>{product.description}</p>
        {charmVariant === "initial" && (
          <div className="mini-custom">
            <b>CHOOSE INITIAL &amp; COLOR</b>
            <div className="mini-custom-grid">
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
          <div className="mini-custom">
            <b>CHOOSE FLOWER &amp; COLOR</b>
            <div className="mini-custom-grid">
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
        {custom && (
          <div className="mini-custom">
            <b>{product.choice ? "CUSTOMIZATION" : "CUSTOMIZE YOUR FIGURINE"}</b>
            <label>
              Choice Text
              <input
                value={choiceText}
                onChange={(e) => setChoiceText(e.target.value)}
                placeholder={
                  product.choice || "Names, colors, outfit, pose, or notes"
                }
              />
            </label>
            {!product.choice && (
              <label className="file-label">
                Upload Reference Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setReferenceFile(e.target.files?.[0]?.name || "")
                  }
                />
              </label>
            )}
          </div>
        )}
        <div className="product-meta">
          <strong>{pesos(product.price)}</strong>
          <span
            className={
              product.status === "In Stock"
                ? "stock"
                : outOfStock
                  ? "out-of-stock"
                  : "custom-badge"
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
        </div>
        {addToCart && (
          <button
            className="card-action"
            disabled={outOfStock}
            onClick={handleAdd}
          >
            {outOfStock
              ? preOrder
                ? "No Pre-Order Slots"
                : "Out of Stock"
              : custom
                ? "Customize & Add to Cart"
                : "Add to Cart"}
          </button>
        )}
      </div>
    </article>
  );
}
