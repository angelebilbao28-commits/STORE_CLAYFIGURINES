import { useCallback, useEffect, useMemo, useState } from "react";
import { cancelOrder, createOrder, fetchOrders, uploadOrderPaymentProof } from "./api/orders";
import Footer from "./components/Footer";
import Header from "./components/Header";
import SearchModal from "./components/SearchModal";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider, useCart } from "./context/CartContext";
import { CatalogProvider, useCatalog } from "./context/CatalogContext";
import Auth from "./pages/Auth";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Confirmation from "./pages/Confirmation";
import Home from "./pages/Home";
import Orders from "./pages/Orders";
import ProductDetail from "./pages/ProductDetail";
import Profile from "./pages/Profile";
import Shop from "./pages/Shop";
import Tracking from "./pages/Tracking";
import { resolveProductImageByName } from "./utils/format";

function Storefront() {
  const { products, storeSettings, loading: catalogLoading, error: catalogError, reload: reloadCatalog } = useCatalog();
  const {
    customer,
    signedIn,
    oauthJustSignedIn,
    oauthReturnToCheckout,
    oauthError,
    clearOauthFlags,
  } = useAuth();
  const { cart, cartCount, toast, showToast, addToCart, clearCart } = useCart();

  const [page, setPage] = useState("home");
  const [activeCategory, setActiveCategory] = useState("All Items");
  const [shopSort, setShopSort] = useState("Featured");
  const [newArrivalsOnly, setNewArrivalsOnly] = useState(false);
  const [selected, setSelected] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(0);
  const [authCreate, setAuthCreate] = useState(false);
  const [authReturnToCheckout, setAuthReturnToCheckout] = useState(false);
  const [selectedOrderNumber, setSelectedOrderNumber] = useState("");
  const [rawOrders, setRawOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [latestOrder, setLatestOrder] = useState(null);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!products.length) return;
    if (!selected) {
      setSelected(products[0]);
      return;
    }
    const fresh = products.find((p) => String(p.id) === String(selected.id));
    if (fresh && fresh !== selected) {
      setSelected(fresh);
    }
  }, [products, selected]);

  useEffect(() => {
    if (oauthError) {
      setPage("auth");
    }
  }, [oauthError]);

  // Handle redirect after Google OAuth completes
  useEffect(() => {
    if (!oauthJustSignedIn || !signedIn) return;
    if (oauthReturnToCheckout) {
      setCheckoutStep(0);
      setPage("checkout");
    } else {
      setPage("profile");
    }
    clearOauthFlags();
  }, [oauthJustSignedIn, oauthReturnToCheckout, signedIn, clearOauthFlags]);

  const reloadOrders = useCallback(
    async ({ silent = false } = {}) => {
      if (!customer) {
        setRawOrders([]);
        setOrdersLoading(false);
        return;
      }
      if (!silent) setOrdersLoading(true);
      try {
        const orders = await fetchOrders();
        setRawOrders(orders);
      } catch (error) {
        if (!silent) {
          showToast(error?.message || "Unable to load your orders.");
        }
      } finally {
        if (!silent) setOrdersLoading(false);
      }
    },
    [customer, showToast]
  );

  // Load notifications & orders on login and auto-refresh on focus or background interval
  useEffect(() => {
    if (!customer?.id) {
      setNotifications([]);
      return;
    }
    try {
      const raw = localStorage.getItem(`minilikha_store_notifs_${customer.id}`);
      setNotifications(raw ? JSON.parse(raw) : []);
    } catch {
      setNotifications([]);
    }
  }, [customer?.id]);

  useEffect(() => {
    if (!customer) {
      setRawOrders([]);
      setOrdersLoading(false);
      return;
    }
    void reloadOrders({ silent: false });
  }, [customer, reloadOrders]);

  // Detect new orders, order status updates, and logistics status updates separately
  useEffect(() => {
    if (!customer?.id || !rawOrders.length) return;
    const seenKey = `minilikha_store_seen_orders_${customer.id}`;
    const notifKey = `minilikha_store_notifs_${customer.id}`;
    let seenMap = null;
    try {
      const rawSeen = localStorage.getItem(seenKey);
      seenMap = rawSeen ? JSON.parse(rawSeen) : null;
    } catch {
      seenMap = null;
    }

    const formatOrderLabel = (raw) => {
      const s = String(raw || "Pending").trim().toLowerCase();
      if (s === "shipped" || s === "ready for delivery") return "Ready for Delivery";
      if (s === "delivered" || s === "completed") return "Completed";
      if (!raw) return "Pending";
      return s.replace(/\b\w/g, (ch) => ch.toUpperCase());
    };

    const nextMap = {};
    const newEntries = [];

    for (const order of rawOrders) {
      const orderStatusLabel = formatOrderLabel(order?.status);
      const logisticsLabel =
        String(order?.status || "").trim().toLowerCase() === "cancelled"
          ? "Cancelled"
          : String(order?.logisticsStatus || "Order Placed").trim() || "Order Placed";

      nextMap[order.number] = {
        orderStatus: orderStatusLabel,
        logisticsStatus: logisticsLabel,
      };

      if (seenMap !== null) {
        const prev = seenMap[order.number];
        const prevOrderStatus =
          typeof prev === "object" && prev !== null ? prev.orderStatus : undefined;
        const prevLogisticsStatus =
          typeof prev === "object" && prev !== null ? prev.logisticsStatus : prev;

        if (prev === undefined) {
          newEntries.push({
            id: `order-${order.number}-${Date.now()}`,
            category: "order",
            orderNumber: order.number,
            title: `New Order #${order.number}`,
            message: `Order status: ${orderStatusLabel} · Logistics: ${logisticsLabel}`,
            createdAt: order.createdAt || new Date().toISOString(),
            read: false,
          });
        } else {
          if (prevOrderStatus !== undefined && prevOrderStatus !== orderStatusLabel) {
            newEntries.push({
              id: `order-status-${order.number}-${orderStatusLabel}-${Date.now()}`,
              category: "order",
              orderNumber: order.number,
              title: `Order Status · #${order.number}`,
              message: `Order status updated to "${orderStatusLabel}".`,
              createdAt: new Date().toISOString(),
              read: false,
            });
          }
          if (prevLogisticsStatus !== undefined && prevLogisticsStatus !== logisticsLabel) {
            newEntries.push({
              id: `logistics-${order.number}-${logisticsLabel}-${Date.now()}`,
              category: "logistics",
              orderNumber: order.number,
              title: `Logistics Status · #${order.number}`,
              message: `Logistics status updated to "${logisticsLabel}".`,
              createdAt: new Date().toISOString(),
              read: false,
            });
          }
        }
      }
    }

    try {
      localStorage.setItem(seenKey, JSON.stringify(nextMap));
    } catch {
      // Ignore storage errors
    }

    if (newEntries.length) {
      setNotifications((prev) => {
        const merged = [...newEntries, ...prev].slice(0, 40);
        try {
          localStorage.setItem(notifKey, JSON.stringify(merged));
        } catch {
          // Ignore storage errors
        }
        return merged;
      });
    }
  }, [customer?.id, rawOrders]);

  useEffect(() => {
    if (!customer) return;
    if (!["orders", "order-detail", "tracking", "profile"].includes(page)) return;
    void reloadOrders({ silent: true });
  }, [customer, page, reloadOrders]);

  // Attach resolved product images to order items
  const savedOrders = useMemo(() => {
    const productImageMap = new Map(products.map((p) => [String(p.id), p.image]));
    return rawOrders.map((order) => ({
      ...order,
      items: (order.items || []).map((item) => ({
        ...item,
        image:
          productImageMap.get(String(item.id)) ||
          resolveProductImageByName(item.name) ||
          "",
      })),
    }));
  }, [rawOrders, products]);

  const go = useCallback((next) => {
    setPage(next);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openShop = useCallback(
    (category = "All Items", sort = "Featured", onlyNewArrivals = false) => {
      setActiveCategory(category);
      setShopSort(sort);
      setNewArrivalsOnly(Boolean(onlyNewArrivals));
      go("shop");
    },
    [go]
  );

  const openNewArrivals = useCallback(() => {
    openShop("All Items", "Newest", true);
  }, [openShop]);

  const openCategory = useCallback(
    (category) => {
      openShop(category, "Featured", false);
    },
    [openShop]
  );

  const openCategories = useCallback(() => {
    setMobileOpen(false);
    if (page === "home") {
      document.getElementById("categories")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setPage("home");
    setTimeout(() => {
      document.getElementById("categories")?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }, [page]);

  const openProduct = useCallback(
    (product) => {
      setSelected(product);
      go("detail");
    },
    [go]
  );

  const placeOrder = async (checkout) => {
    if (!customer) {
      throw new Error("Please sign in before placing your order.");
    }
    if (!cart.length) {
      throw new Error("Your cart is empty.");
    }

    const { proofFile, ...orderFields } = checkout;

    let order = await createOrder({
      ...orderFields,
      items: cart.map((item) => ({
        productId: String(item.id),
        quantity: Number(item.quantity),
        customization: item.customization || "",
      })),
    });

    if (proofFile && order?.number && order.paymentMethod !== "Cash on Delivery") {
      try {
        const uploaded = await uploadOrderPaymentProof(order.number, {
          file: proofFile,
          paymentReference: checkout.paymentReference,
        });
        if (uploaded?.order) {
          order = uploaded.order;
        }
      } catch (proofErr) {
        showToast(
          proofErr?.message ||
            "Order placed! You can upload your payment proof inside Order Details."
        );
      }
    }

    const productImageMap = new Map(products.map((p) => [String(p.id), p.image]));
    const enrichedOrder = {
      ...order,
      items: (order.items || []).map((item) => ({
        ...item,
        image:
          productImageMap.get(String(item.id)) ||
          resolveProductImageByName(item.name) ||
          "",
      })),
    };

    clearCart();
    setLatestOrder(enrichedOrder);
    setRawOrders((current) => [
      order,
      ...current.filter((existing) => existing.id !== order.id),
    ]);
    setSelectedOrderNumber(order.number);
    void reloadCatalog();
    go("confirmation");
  };

  const handleOrderUpdated = useCallback((updatedOrder) => {
    if (!updatedOrder?.id) return;
    setRawOrders((current) =>
      current.map((order) => (order.id === updatedOrder.id ? updatedOrder : order))
    );
    setLatestOrder((current) =>
      current?.id === updatedOrder.id ? { ...current, ...updatedOrder } : current
    );
  }, []);

  const handleCancelOrder = useCallback(
    async (orderNumber, reason = "") => {
      const result = await cancelOrder(orderNumber, reason);
      if (result?.order) {
        handleOrderUpdated(result.order);
      }
      void reloadCatalog({ silent: true });
      showToast(result?.message || "Order cancelled.");
      return result;
    },
    [handleOrderUpdated, reloadCatalog, showToast]
  );

  const unreadNotificationCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  const handleMarkAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((item) => ({ ...item, read: true }));
      if (customer?.id) {
        try {
          localStorage.setItem(`minilikha_store_notifs_${customer.id}`, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
      }
      return next;
    });
  }, [customer?.id]);

  const handleSelectNotification = useCallback(
    (notif) => {
      setNotifications((prev) => {
        const next = prev.map((item) =>
          item.id === notif.id ? { ...item, read: true } : item
        );
        if (customer?.id) {
          try {
            localStorage.setItem(`minilikha_store_notifs_${customer.id}`, JSON.stringify(next));
          } catch {
            // Ignore storage errors
          }
        }
        return next;
      });
      if (notif?.orderNumber) {
        setSelectedOrderNumber(notif.orderNumber);
        go(notif.category === "order" ? "order-detail" : "tracking");
      }
    },
    [customer?.id, go]
  );

  const isCatalogPage = ["home", "shop", "detail"].includes(page);

  return (
    <div className="app-shell">
      <Header
        page={page}
        newArrivalsOnly={newArrivalsOnly}
        storeSettings={storeSettings}
        count={cartCount}
        signedIn={signedIn}
        notifications={notifications}
        unreadCount={unreadNotificationCount}
        onSelectNotification={handleSelectNotification}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        onGo={go}
        onOpenShop={(cat, sort) => openShop(cat, sort, false)}
        onOpenNewArrivals={openNewArrivals}
        onCategories={openCategories}
        onAuth={() => {
          setAuthCreate(false);
          setAuthReturnToCheckout(false);
          go(signedIn ? "profile" : "auth");
        }}
        onSearch={() => setSearchOpen(true)}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {catalogLoading && isCatalogPage && (
        <main className="catalog-state">
          <div className="catalog-spinner" />
          <h2>Loading handmade pieces…</h2>
          <p>We’re gathering the Clay Figurines catalog.</p>
        </main>
      )}

      {catalogError && isCatalogPage && (
        <main className="catalog-state error">
          <h2>We couldn’t load the product catalog.</h2>
          <p>{catalogError}</p>
          <button className="btn primary" onClick={reloadCatalog}>
            Try Again
          </button>
        </main>
      )}

      {(!isCatalogPage || (!catalogLoading && !catalogError)) && (
        <>
          {searchOpen && (
            <SearchModal
              query={search}
              setQuery={setSearch}
              close={() => {
                setSearchOpen(false);
                setSearch("");
              }}
              openProduct={(p) => {
                setSearchOpen(false);
                setSearch("");
                openProduct(p);
              }}
            />
          )}

          {toast && <div className="toast no-print">{toast}</div>}

          {page === "home" && (
            <Home
              onShop={() => openCategory("All Items")}
              onCategory={openCategory}
              onProduct={openProduct}
            />
          )}

          {page === "shop" && (
            <Shop
              active={activeCategory}
              setActive={setActiveCategory}
              sort={shopSort}
              setSort={setShopSort}
              newArrivalsOnly={newArrivalsOnly}
              setNewArrivalsOnly={setNewArrivalsOnly}
              onProduct={openProduct}
              addToCart={addToCart}
            />
          )}

          {page === "detail" && selected && (
            <ProductDetail
              product={selected}
              addToCart={addToCart}
              goCart={() => go("cart")}
            />
          )}

          {page === "cart" && (
            <Cart
              onShop={() => go("shop")}
              checkout={() => {
                setCheckoutStep(signedIn ? 0 : -1);
                go("checkout");
              }}
            />
          )}

          {page === "auth" && (
            <Auth
              initialCreate={authCreate}
              returnToCheckout={authReturnToCheckout}
              onSignedIn={() => {
                if (authReturnToCheckout) {
                  setAuthReturnToCheckout(false);
                  setCheckoutStep(0);
                  go("checkout");
                } else {
                  go("profile");
                }
              }}
            />
          )}

          {page === "checkout" && (
            <Checkout
              step={checkoutStep}
              setStep={setCheckoutStep}
              complete={placeOrder}
              onShop={() => openCategory("All Items")}
              goAuth={(create) => {
                setAuthCreate(create);
                setAuthReturnToCheckout(true);
                go("auth");
              }}
            />
          )}

          {page === "confirmation" && (
            <Confirmation
              order={latestOrder}
              go={go}
              onOrderUpdated={handleOrderUpdated}
            />
          )}

          {page === "tracking" && (
            <Tracking
              order={
                savedOrders.find(
                  (order) => order.number === selectedOrderNumber
                ) || latestOrder || savedOrders[0]
              }
              go={go}
              refreshing={ordersLoading}
              onRefresh={() => reloadOrders({ silent: false })}
            />
          )}

          {(page === "orders" || page === "order-detail") && (
            <Orders
              detail={page === "order-detail"}
              go={go}
              orders={savedOrders}
              loading={ordersLoading}
              selectedOrderNumber={selectedOrderNumber}
              selectOrder={setSelectedOrderNumber}
              onOrderUpdated={handleOrderUpdated}
              onCancelOrder={handleCancelOrder}
              onRefresh={() => reloadOrders({ silent: false })}
            />
          )}

          {page === "profile" && <Profile go={go} orders={savedOrders} />}
        </>
      )}

      <Footer onOpenShop={openShop} onCategory={openCategory} />
    </div>
  );
}

export default function App() {
  return (
    <CatalogProvider>
      <AuthProvider>
        <CartProvider>
          <Storefront />
        </CartProvider>
      </AuthProvider>
    </CatalogProvider>
  );
}
