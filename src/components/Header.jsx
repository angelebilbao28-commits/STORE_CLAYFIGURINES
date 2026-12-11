import { useEffect, useState } from "react";
import logo from "../assets/minilikha-logo.png";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";

export default function Header({
  page,
  newArrivalsOnly = false,
  storeSettings,
  count,
  signedIn,
  onGo,
  onOpenShop,
  onOpenNewArrivals,
  onCategories,
  onAuth,
  onSearch,
  mobileOpen,
  setMobileOpen,
}) {
  const { customer } = useAuth();
  const [avatarBroken, setAvatarBroken] = useState(false);

  useEffect(() => {
    setAvatarBroken(false);
  }, [customer?.avatarUrl]);

  const brandLogo = storeSettings?.logoUrl || logo;
  const orgName = storeSettings?.organizationName || "CLAY FIGURINES";
  const displayName =
    customer?.fullName ||
    [customer?.firstName, customer?.lastName].filter(Boolean).join(" ").trim() ||
    customer?.email?.split("@")[0] ||
    "Account";
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  return (
    <header className="site-header no-print">
      <div className="header-inner">
        <button className="brand" onClick={() => onGo("home")}>
          <img src={brandLogo} alt={orgName} />
          <span>
            <b>{orgName}</b>
            <small>handmade with heart</small>
          </span>
        </button>

        <nav className={mobileOpen ? "nav open" : "nav"}>
          <button
            className={page === "home" ? "active" : ""}
            onClick={() => onGo("home")}
          >
            Home
          </button>
          <button
            className={page === "shop" && !newArrivalsOnly ? "active" : ""}
            onClick={() => onOpenShop("All Items", "Featured")}
          >
            Shop
          </button>
          <button onClick={onCategories}>Categories</button>
          <button
            className={page === "shop" && newArrivalsOnly ? "active" : ""}
            onClick={() =>
              onOpenNewArrivals ? onOpenNewArrivals() : onOpenShop("All Items", "Newest")
            }
          >
            New Arrivals
          </button>
          <button onClick={() => onOpenShop("All Items", "Best Selling")}>
            Best Sellers
          </button>
        </nav>

        <div className="header-actions">
          <button aria-label="Search" onClick={onSearch}>
            <Icon name="search" />
          </button>
          <button
            className="cart-button"
            aria-label="Cart"
            onClick={() => onGo("cart")}
          >
            <Icon name="bag" />
            {count > 0 && <span>{count}</span>}
          </button>
          <button className={signedIn ? "sign-in signed-in" : "sign-in"} onClick={onAuth}>
            {signedIn && customer ? (
              <>
                {customer.avatarUrl && !avatarBroken ? (
                  <img
                    className="header-user-avatar"
                    src={customer.avatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarBroken(true)}
                  />
                ) : (
                  <span className="header-user-avatar-fallback" aria-hidden="true">
                    {initials}
                  </span>
                )}
                <span className="header-user-name">{displayName}</span>
              </>
            ) : (
              <>
                <Icon name="user" size={18} />
                Sign In
              </>
            )}
          </button>
          <button
            className="mobile-menu"
            aria-label="Menu"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <Icon name="menu" />
          </button>
        </div>
      </div>
    </header>
  );
}
