import { useEffect } from "react";
import { useCatalog } from "../context/CatalogContext";
import { pesos } from "../utils/format";
import Icon from "./Icon";

export default function SearchModal({ query, setQuery, close, openProduct }) {
  const { products } = useCatalog();

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [close]);

  const results = query
    ? products.filter((p) =>
        `${p.name} ${p.category} ${p.description} ${p.status === "Custom Order Only" ? "custom" : ""}`
          .toLowerCase()
          .includes(query.toLowerCase())
      )
    : [];

  return (
    <div className="modal-backdrop no-print" onMouseDown={close}>
      <div className="search-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-search">
          <Icon name="search" size={24} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search handmade pieces..."
          />
          <button onClick={close} aria-label="Close search">
            <Icon name="close" />
          </button>
        </div>

        {query && (
          <div className="search-results">
            {results.length ? (
              results.slice(0, 8).map((p) => (
                <button onClick={() => openProduct(p)} key={p.id}>
                  <img src={p.image} alt="" />
                  <span>
                    <b>{p.name}</b>
                    <small>
                      {p.category} · {pesos(p.price)}
                    </small>
                  </span>
                </button>
              ))
            ) : (
              <div className="no-results">
                No products found.
                <small>Try “frog”, “tray”, or “custom”.</small>
              </div>
            )}
          </div>
        )}

        {!query && (
          <div className="search-prompt">
            Try searching{" "}
            <button onClick={() => setQuery("frog")}>frog</button>{" "}
            <button onClick={() => setQuery("tray")}>tray</button>{" "}
            <button onClick={() => setQuery("custom")}>custom</button>
          </div>
        )}
      </div>
    </div>
  );
}
