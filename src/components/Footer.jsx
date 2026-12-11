import logo from "../assets/minilikha-logo.png";

export default function Footer({ onOpenShop, onCategory }) {
  const info = (message) => window.alert(message);

  return (
    <footer className="no-print">
      <div className="footer-brand">
        <img src={logo} alt="Minilikha" />
        <h3>CLAY FIGURINES</h3>
        <p>Handmade little pieces for everyday spaces and special moments.</p>
      </div>
      <div>
        <h4>Shop</h4>
        <button onClick={() => onOpenShop("All Items", "Featured")}>
          All Products
        </button>
        <button onClick={() => onCategory("Personalized Figurines")}>
          Personalized
        </button>
        <button onClick={() => onOpenShop("All Items", "Newest")}>
          New Arrivals
        </button>
        <button onClick={() => onOpenShop("All Items", "Best Selling")}>
          Best Sellers
        </button>
      </div>
      <div>
        <h4>Help</h4>
        <button
          onClick={() =>
            info(
              "Frequently asked questions: custom pieces take extra time because every detail is made by hand."
            )
          }
        >
          FAQs
        </button>
        <button
          onClick={() =>
            info(
              "Complimentary standard delivery is available. Contact us within 7 days for return assistance."
            )
          }
        >
          Delivery &amp; Returns
        </button>
        <button
          onClick={() => {
            window.location.href = "mailto:hello@clayfigurines.ph";
          }}
        >
          Contact Us
        </button>
      </div>
      <div>
        <h4>Follow</h4>
        <button onClick={() => window.open("https://facebook.com", "_blank")}>
          Facebook
        </button>
        <button onClick={() => window.open("https://instagram.com", "_blank")}>
          Instagram
        </button>
        <button onClick={() => window.open("https://tiktok.com", "_blank")}>
          TikTok
        </button>
      </div>
      <div className="footer-bottom">
        <span>Copyright © 2026 Clay Figurines</span>
        <span>
          <button
            onClick={() =>
              info(
                "Your privacy matters. Customer details are used only to fulfill and support orders."
              )
            }
          >
            Privacy Policy
          </button>
          &nbsp;&nbsp;&nbsp;
          <button
            onClick={() =>
              info(
                "By ordering, you agree to the handmade production timeline and care instructions."
              )
            }
          >
            Terms &amp; Conditions
          </button>
        </span>
      </div>
    </footer>
  );
}
