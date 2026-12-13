import { useEffect, useRef, useState } from "react";
import logo from "../assets/minilikha-logo.png";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";

export default function Header({
  page,
  newArrivalsOnly = false,
  storeSettings,
  count,
  signedIn,
  notifications = [],
  unreadCount = 0,
  onSelectNotification,
  onMarkAllNotificationsRead,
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
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifTab, setNotifTab] = useState("all");
  const notifRef = useRef(null);

  useEffect(() => {
    setAvatarBroken(false);
  }, [customer?.avatarUrl]);

  useEffect(() => {
    if (!notifOpen) return undefined;
    const onPointerDown = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [notifOpen]);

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
          {signedIn && (
            <div className="notif-wrap" ref={notifRef}>
              <button
                type="button"
                className="notif-btn"
                aria-label="Notifications"
                onClick={() => setNotifOpen((open) => !open)}
              >
                <Icon name="bell" />
                {unreadCount > 0 && (
                  <span className="notif-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
                )}
              </button>
              {notifOpen && (
                <div className="notif-dropdown" role="dialog" aria-label="Notifications">
                  <div className="notif-head">
                    <strong>Notifications</strong>
                    {unreadCount > 0 && onMarkAllNotificationsRead && (
                      <button type="button" onClick={onMarkAllNotificationsRead}>
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="notif-tabs">
                    {[
                      ["all", "All"],
                      ["order", "Order Status"],
                      ["logistics", "Logistics Status"],
                    ].map(([key, label]) => {
                      const tabCount =
                        key === "all"
                          ? notifications.filter((n) => !n.read).length
                          : notifications.filter(
                              (n) => !n.read && (n.category || "logistics") === key
                            ).length;
                      return (
                        <button
                          type="button"
                          key={key}
                          className={notifTab === key ? "active" : ""}
                          onClick={() => setNotifTab(key)}
                        >
                          {label}
                          {tabCount > 0 && <span>{tabCount}</span>}
                        </button>
                      );
                    })}
                  </div>
                  <div className="notif-list">
                    {(() => {
                      const shownNotifs =
                        notifTab === "all"
                          ? notifications
                          : notifications.filter(
                              (n) => (n.category || "logistics") === notifTab
                            );
                      return shownNotifs.length ? (
                        shownNotifs.map((item) => (
                          <button
                            type="button"
                            key={item.id}
                            className={item.read ? "notif-item" : "notif-item unread"}
                            onClick={() => {
                              setNotifOpen(false);
                              onSelectNotification?.(item);
                            }}
                          >
                            <span className="notif-dot" aria-hidden="true" />
                            <div>
                              <b>{item.title}</b>
                              <p>{item.message}</p>
                              <small>
                                {new Date(item.createdAt).toLocaleString("en-PH", {
                                  month: "short",
                                  day: "numeric",
                                  hour: "numeric",
                                  minute: "2-digit",
                                })}
                              </small>
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className="notif-empty">
                          No {notifTab === "all" ? "" : notifTab === "order" ? "order status " : "logistics status "}notifications yet.
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          )}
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
