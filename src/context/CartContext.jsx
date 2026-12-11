import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useCatalog } from "./CatalogContext";

const CART_STORAGE_KEY = "minilikha_cart";

function readInitialCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const CartContext = createContext({
  cart: [],
  cartCount: 0,
  subtotal: 0,
  toast: "",
  showToast: () => {},
  addToCart: () => {},
  updateQuantity: () => {},
  removeItem: () => {},
  clearCart: () => {},
  setCart: () => {},
});

export function CartProvider({ children }) {
  const { products } = useCatalog();
  const [rawCart, setRawCart] = useState(readInitialCart);
  const [toast, setToast] = useState("");
  const toastTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(rawCart));
    } catch {
      // Ignore storage errors
    }
  }, [rawCart]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message, duration = 2600) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    if (message) {
      toastTimerRef.current = setTimeout(() => setToast(""), duration);
    }
  }, []);

  const productMap = useMemo(
    () => new Map((products || []).map((p) => [String(p.id), p])),
    [products]
  );

  // Merge live Supabase stock & availability onto stored cart items
  const cart = useMemo(
    () =>
      rawCart.map((item) => {
        const live = productMap.get(String(item.id));
        if (!live) return item;
        return {
          ...item,
          name: live.name,
          price: Number(live.price),
          image: live.image || item.image,
          category: live.category || item.category,
          stockQuantity: Number(live.stockQuantity ?? 0),
          status: live.status,
        };
      }),
    [rawCart, productMap]
  );

  const addToCart = useCallback(
    (product, customization, quantity = 1) => {
      const liveProduct = productMap.get(String(product?.id)) || product;
      const availableQty = Math.max(0, Number(liveProduct?.stockQuantity ?? 0));

      if (!liveProduct || liveProduct.status === "Out of Stock" || availableQty <= 0) {
        showToast("Sorry, this piece is currently out of stock.");
        return;
      }

      const qtyToAdd = Math.max(1, Number(quantity) || 1);
      const stockLimit = Math.min(99, availableQty);
      const normalizedCustom = customization ? String(customization).trim() : undefined;

      let cappedNotice = "";
      setRawCart((current) => {
        const totalOfProductInCart = current
          .filter((item) => String(item.id) === String(liveProduct.id))
          .reduce((sum, item) => sum + Number(item.quantity || 0), 0);

        const foundIndex = current.findIndex(
          (item) =>
            String(item.id) === String(liveProduct.id) &&
            (item.customization || "") === (normalizedCustom || "")
        );

        const remainingAllowed = Math.max(0, stockLimit - totalOfProductInCart);
        if (remainingAllowed <= 0) {
          cappedNotice = `Maximum available stock (${stockLimit}) is already in your cart.`;
          return current;
        }

        const addAmount = Math.min(qtyToAdd, remainingAllowed);
        if (addAmount < qtyToAdd) {
          cappedNotice = `Only ${stockLimit} unit(s) available — adjusted quantity in cart.`;
        }

        if (foundIndex >= 0) {
          return current.map((item, idx) =>
            idx === foundIndex ? { ...item, quantity: item.quantity + addAmount } : item
          );
        }

        return [
          ...current,
          {
            ...liveProduct,
            id: String(liveProduct.id),
            price: Number(liveProduct.price),
            quantity: addAmount,
            customization: normalizedCustom,
          },
        ];
      });

      showToast(cappedNotice || "Added to your cart ♡");
    },
    [productMap, showToast]
  );

  const updateQuantity = useCallback(
    (index, delta) => {
      setRawCart((current) => {
        const target = current[index];
        if (!target) return current;
        const live = productMap.get(String(target.id));
        const liveStock = live ? Math.max(0, Number(live.stockQuantity ?? 0)) : 99;
        const maxAllowed = Math.max(1, Math.min(99, liveStock));
        const nextQty = Math.min(maxAllowed, Math.max(1, target.quantity + delta));
        if (delta > 0 && target.quantity >= maxAllowed) {
          showToast(`Only ${liveStock} unit(s) available in stock.`);
        }
        return current.map((item, i) => (i === index ? { ...item, quantity: nextQty } : item));
      });
    },
    [productMap, showToast]
  );

  const removeItem = useCallback((index) => {
    setRawCart((current) => current.filter((_, i) => i !== index));
  }, []);

  const clearCart = useCallback(() => {
    setRawCart([]);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0),
    [cart]
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        subtotal,
        toast,
        showToast,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        setCart: setRawCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}

export default CartProvider;
