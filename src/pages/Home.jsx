import hero from "../assets/hero-pexels.jpg";
import DreamyDecor from "../components/DreamyDecor";
import Icon from "../components/Icon";
import ProductCard from "../components/ProductCard";
import SectionHeading from "../components/SectionHeading";
import { useCatalog } from "../context/CatalogContext";

export default function Home({ onShop, onCategory, onProduct }) {
  const { products } = useCatalog();

  const categoryData = [
    "Trinket Trays",
    "Plant Buddies",
    "Desk Buddies",
    "Personalized Figurines",
    "Charms",
  ]
    .map((category) => [
      category.toUpperCase(),
      category,
      products.find((product) => product.category === category),
    ])
    .filter((entry) => Boolean(entry[2]));

  const favorites = [...products]
    .sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0))
    .slice(0, 4);

  return (
    <main>
      <section className="hero">
        <DreamyDecor variant="hero" />
        <div className="hero-content">
          <span className="eyebrow">HANDMADE POLYMER CLAY</span>
          <h1>
            Little pieces,
            <br />
            <em>lovingly made.</em>
          </h1>
          <p className="hero-tagline">
            Little handmade pieces made to make everyday moments special.
          </p>
          <p>
            Discover handmade clay creations, personalize something meaningful,
            and find a little piece made just for you.
          </p>
          <div className="button-row">
            <button className="btn primary" onClick={onShop}>
              Shop All Products <Icon name="arrow" size={18} />
            </button>
            <button
              className="btn secondary"
              onClick={() =>
                document
                  .getElementById("categories")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Explore Categories
            </button>
          </div>
        </div>
        <div className="hero-photo">
          <img
            src={hero}
            alt="Colorful handmade polymer clay figurines and decor"
          />
          <span>Colorful clay pieces, made one at a time.</span>
        </div>
      </section>

      <section id="categories" className="section">
        <SectionHeading
          kicker="FIND YOUR FAVORITE"
          title="Shop by category"
          copy="Tiny treasures for your space, your plants, your desk, and your special moments."
        />
        <div className="category-grid">
          {categoryData.map(([label, category, product]) => (
            <button
              className="category-card"
              key={label}
              onClick={() => onCategory(category)}
            >
              <img src={product.image} alt={category} />
              <span>{label}</span>
              <small>Shop collection →</small>
            </button>
          ))}
        </div>
      </section>

      <section className="section pink-section">
        <SectionHeading
          kicker="MADE WITH CARE"
          title="Featured products"
          copy="Small-batch pieces shaped, painted, and finished by hand."
        />
        <div className="product-grid">
          {products.slice(0, 4).map((p) => (
            <ProductCard key={p.id} product={p} onOpen={onProduct} />
          ))}
        </div>
      </section>

      <section className="personal-banner section">
        <DreamyDecor variant="banner" />
        <div className="personal-copy">
          <span className="eyebrow">PERSONALIZED JUST FOR YOU</span>
          <h2>
            Your favorite people,
            <br />
            reimagined in clay.
          </h2>
          <p>
            Send us a photo and a few thoughtful details. We’ll handcraft a
            keepsake that feels unmistakably yours.
          </p>
          <button
            className="btn primary"
            onClick={() => onCategory("Personalized Figurines")}
          >
            Create Something Personal
          </button>
        </div>
        <div className="personal-images">
          {products.slice(12, 16).map((p, i) => (
            <button
              style={{ transform: `rotate(${i % 2 ? 2 : -2}deg)` }}
              onClick={() => onProduct(p)}
              key={p.id}
            >
              <img src={p.image} alt={p.name} />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeading
          kicker="LOVED BY YOU"
          title="Customer favorites"
          copy="The little pieces our community keeps coming back for."
        />
        <div className="product-grid">
          {favorites.map((p) => (
            <ProductCard key={p.id} product={p} onOpen={onProduct} />
          ))}
        </div>
      </section>

      <section className="closing">
        <DreamyDecor variant="closing" />
        <span>Made slowly. Kept dearly.</span>
        <h2>Made by hand, made to feel like yours.</h2>
        <button className="btn primary" onClick={onShop}>
          Shop Clay Figurines
        </button>
      </section>
    </main>
  );
}
