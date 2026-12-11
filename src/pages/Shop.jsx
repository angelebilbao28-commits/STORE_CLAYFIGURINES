import { useEffect, useMemo, useState } from "react";
import Icon from "../components/Icon";
import ProductCard from "../components/ProductCard";
import { useCatalog } from "../context/CatalogContext";

export default function Shop({
  active,
  setActive,
  sort,
  setSort,
  newArrivalsOnly = false,
  setNewArrivalsOnly,
  onProduct,
  addToCart,
}) {
  const { products, categories } = useCatalog();
  const [query, setQuery] = useState("");
  const [availability, setAvailability] = useState("All");

  useEffect(() => {
    // Keep category valid if categories change
    if (active !== "All Items" && categories.length && !categories.includes(active)) {
      setActive("All Items");
    }
  }, [active, categories, setActive]);

  const filtered = useMemo(() => {
    let list = products.filter((p) => {
      const matchesNewArrival = !newArrivalsOnly || Boolean(p.isNewArrival);
      const matchesCategory = active === "All Items" || p.category === active;
      const searchable = `${p.name} ${p.category} ${p.description} ${
        p.status === "Custom Order Only" ? "custom" : ""
      }`.toLowerCase();
      const matchesQuery = searchable.includes(query.toLowerCase());
      const matchesAvailability =
        availability === "All" ||
        (availability === "Custom Order"
          ? p.status === "Custom Order Only"
          : p.status === availability);
      return matchesNewArrival && matchesCategory && matchesQuery && matchesAvailability;
    });

    if (sort.includes("Low")) {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sort.includes("High")) {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (sort === "Newest") {
      list = [...list].sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
    } else if (sort === "Best Selling") {
      list = [...list].sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
    }

    return list;
  }, [products, active, query, sort, availability, newArrivalsOnly]);

  return (
    <main className="shop-page section">
      <div className="shop-title">
        <div>
          <span className="eyebrow">{newArrivalsOnly ? "NEW ARRIVALS" : "THE FULL COLLECTION"}</span>
          <h1>{newArrivalsOnly ? "Freshly sculpted New Arrivals" : "Handcrafted for little moments"}</h1>
          <p>
            {newArrivalsOnly
              ? "Showing products marked as New Arrival from our Clay Figurines catalog."
              : "Explore handmade clay creations for your space, your plants, your desk, and your special moments."}
          </p>
          {newArrivalsOnly && setNewArrivalsOnly && (
            <button
              type="button"
              className="text-button"
              style={{ marginTop: "6px" }}
              onClick={() => setNewArrivalsOnly(false)}
            >
              View All Products →
            </button>
          )}
        </div>
        <div className="result-count">
          {filtered.length}
          <small>pieces</small>
        </div>
      </div>

      <div className="catalog-tools">
        <label className="search-field">
          <Icon name="search" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products..."
          />
        </label>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort products"
        >
          <option>Featured</option>
          <option>Newest</option>
          <option>Price: Low to High</option>
          <option>Price: High to Low</option>
          <option>Best Selling</option>
        </select>
        <select
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          aria-label="Availability"
        >
          <option>All</option>
          <option>In Stock</option>
          <option>Low Stock</option>
          <option value="Custom Order">Pre-Order Slots</option>
          <option>Out of Stock</option>
        </select>
      </div>

      <div className="filter-row">
        {["All Items", ...categories].map((c) => (
          <button
            className={active === c ? "active" : ""}
            onClick={() => setActive(c)}
            key={c}
          >
            {c}
          </button>
        ))}
      </div>

      {filtered.length ? (
        <div className="product-grid catalog-grid">
          {filtered.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onOpen={onProduct}
              addToCart={addToCart}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No products found.</h2>
          <p>Try another search or explore the full handmade collection.</p>
          <button
            className="btn primary"
            onClick={() => {
              setQuery("");
              setActive("All Items");
              setAvailability("All");
              setSort("Featured");
            }}
          >
            Continue Shopping
          </button>
        </div>
      )}
    </main>
  );
}
